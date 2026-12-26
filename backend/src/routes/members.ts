import crypto from 'crypto'
import { Router, Response } from 'express'
import { z } from 'zod'
import { db } from '../db'
import { AuthRequest, requireAuth } from '../middleware/auth'
import { createRateLimiter } from '../middleware/rateLimit'
import { sendWorkspaceInvitationEmail } from '../utils/email'
import { createNotification } from './notifications'

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}

const inviteCreateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many invitations sent. Please try again later.',
})

const inviteLookupLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 25,
  message: 'Too many invitation lookup attempts. Please try again later.',
  keyFn: (req) => `inv-lookup:${req.ip || req.socket.remoteAddress || 'unknown'}`,
})

const inviteActionLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 15,
  message: 'Too many invitation attempts. Please try again later.',
  keyFn: (req) => {
    const authReq = req as AuthRequest
    const ip = req.ip || req.socket.remoteAddress || 'unknown'
    return authReq.user?.userId
      ? `inv-action:${authReq.user.userId}:${ip}`
      : `inv-action:${ip}`
  },
})

const transferOwnershipSchema = z.object({
  new_owner_id: z.coerce.number().int().positive('Please select a valid member.'),
})

const ROLES = ['owner', 'editor', 'commenter', 'viewer'] as const

const inviteSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  role: z.enum(ROLES).default('editor'),
})

const updateRoleSchema = z.object({
  role: z.enum(ROLES),
})

function parseId(raw: string): number | null {
  const num = Number(raw)
  if (!Number.isInteger(num) || num <= 0) return null
  return num
}

async function getMemberRole(
  workspaceId: number,
  userId: number
): Promise<string | null> {
  const res = await db.query(
    `SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2`,
    [workspaceId, userId]
  )
  return res.rowCount && res.rowCount > 0 ? res.rows[0].role : null
}

// Routes mounted at /api/workspaces
export const workspaceMembersRouter = Router()
workspaceMembersRouter.use(requireAuth)

// GET /api/workspaces/:id/invitations — list workspace invitations (Owner only)
workspaceMembersRouter.get(
  '/:id/invitations',
  async (req: AuthRequest, res: Response) => {
    const workspaceId = parseId(String(req.params.id))
    if (!workspaceId) {
      res.status(400).json({ message: 'Invalid workspace ID.' })
      return
    }

    const userId = req.user!.userId
    try {
      const wsCheck = await db.query(
        `SELECT id FROM workspaces WHERE id = $1`,
        [workspaceId]
      )
      if (!wsCheck.rowCount || wsCheck.rowCount === 0) {
        res.status(404).json({ message: 'Workspace not found.' })
        return
      }

      const role = await getMemberRole(workspaceId, userId)
      if (role !== 'owner') {
        res.status(403).json({
          message: 'Only workspace owners can view invitations.',
        })
        return
      }

      // Mark expired pending invitations accurately before returning
      await db.query(
        `UPDATE workspace_invitations
         SET status = 'expired'
         WHERE workspace_id = $1 AND status = 'pending' AND expires_at <= NOW()`,
        [workspaceId]
      )

      const invites = await db.query(
        `SELECT id, workspace_id, email, role, status, expires_at, responded_at, created_at
         FROM workspace_invitations
         WHERE workspace_id = $1
         ORDER BY created_at DESC`,
        [workspaceId]
      )

      res.json({ invitations: invites.rows })
    } catch (err) {
      console.error('List invitations error:', err)
      res.status(500).json({ message: 'Unable to load invitations.' })
    }
  }
)

// POST /api/workspaces/:id/members — invite member by email (Owner only, rate-limited)
workspaceMembersRouter.post(
  '/:id/members',
  inviteCreateLimiter,
  async (req: AuthRequest, res: Response) => {
    const workspaceId = parseId(String(req.params.id))
    if (!workspaceId) {
      res.status(400).json({ message: 'Invalid workspace ID.' })
      return
    }

    const parsed = inviteSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        message:
          parsed.error.issues[0]?.message || 'Invalid invitation details.',
      })
      return
    }

    const userId = req.user!.userId
    const email = parsed.data.email.toLowerCase()
    const inviteRole = parsed.data.role

    const client = await db.connect()
    try {
      await client.query('BEGIN')

      const wsCheck = await client.query(
        `SELECT id, name FROM workspaces WHERE id = $1`,
        [workspaceId]
      )
      if (!wsCheck.rowCount || wsCheck.rowCount === 0) {
        await client.query('ROLLBACK')
        res.status(404).json({ message: 'Workspace not found.' })
        return
      }

      const actorRoleRes = await client.query(
        `SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2`,
        [workspaceId, userId]
      )
      if (
        !actorRoleRes.rowCount ||
        actorRoleRes.rowCount === 0 ||
        actorRoleRes.rows[0].role !== 'owner'
      ) {
        await client.query('ROLLBACK')
        res.status(403).json({
          message: 'Only workspace owners can invite members.',
        })
        return
      }

      // Prevent duplicate active membership
      const existingMember = await client.query(
        `SELECT wm.id
         FROM workspace_members wm
         INNER JOIN users u ON u.id = wm.user_id
         WHERE wm.workspace_id = $1 AND LOWER(u.email) = $2`,
        [workspaceId, email]
      )
      if (existingMember.rowCount && existingMember.rowCount > 0) {
        await client.query('ROLLBACK')
        res.status(409).json({
          message: 'This user is already a member of this workspace.',
        })
        return
      }

      // Expire stale pending invites first
      await client.query(
        `UPDATE workspace_invitations
         SET status = 'expired'
         WHERE workspace_id = $1 AND LOWER(email) = $2
           AND status = 'pending' AND expires_at <= NOW()`,
        [workspaceId, email]
      )

      // Prevent duplicate active pending invitation
      const existingInvite = await client.query(
        `SELECT id FROM workspace_invitations
         WHERE workspace_id = $1 AND LOWER(email) = $2 AND status = 'pending'`,
        [workspaceId, email]
      )
      if (existingInvite.rowCount && existingInvite.rowCount > 0) {
        await client.query('ROLLBACK')
        res.status(409).json({
          message: 'A pending invitation already exists for this email.',
        })
        return
      }

      const rawToken = crypto.randomBytes(32).toString('hex')
      const tokenHash = hashToken(rawToken)
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

      const inserted = await client.query(
        `INSERT INTO workspace_invitations (workspace_id, email, role, token_hash, invited_by, status, expires_at)
         VALUES ($1, $2, $3, $4, $5, 'pending', $6)
         RETURNING id, workspace_id, email, role, status, expires_at, created_at`,
        [workspaceId, email, inviteRole, tokenHash, userId, expiresAt]
      )

      await client.query('COMMIT')

      // Send branded workspace invitation email asynchronously (raw token goes ONLY via email)
      db.query(`SELECT first_name, last_name, email FROM users WHERE id = $1`, [
        userId,
      ])
        .then((uRes) => {
          const inviter = uRes.rows[0]
          const inviterName = inviter
            ? `${inviter.first_name || ''} ${inviter.last_name || ''}`.trim() ||
              inviter.email
            : 'A teammate'
          const inviterEmail = inviter?.email || ''
          return sendWorkspaceInvitationEmail({
            to: email,
            inviterName,
            inviterEmail,
            workspaceName: wsCheck.rows[0].name,
            role: inviteRole,
            token: rawToken,
          })
        })
        .catch((mailErr) => {
          console.error('Invitation email send error:', mailErr)
        })

      res.status(201).json({
        message: 'Invitation created and emailed successfully.',
        invitation: inserted.rows[0],
      })
    } catch (err) {
      await client.query('ROLLBACK')
      console.error('Invite member error:', err)
      res.status(500).json({ message: 'Unable to send invitation.' })
    } finally {
      client.release()
    }
  }
)

// PATCH /api/workspaces/:id/members/:userId — change member role (Owner only)
workspaceMembersRouter.patch(
  '/:id/members/:userId',
  async (req: AuthRequest, res: Response) => {
    const workspaceId = parseId(String(req.params.id))
    const targetUserId = parseId(String(req.params.userId))
    if (!workspaceId || !targetUserId) {
      res.status(400).json({ message: 'Invalid workspace or user ID.' })
      return
    }

    const parsed = updateRoleSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid role.',
      })
      return
    }

    const actorId = req.user!.userId
    const nextRole = parsed.data.role

    const client = await db.connect()
    try {
      await client.query('BEGIN')

      const actorRes = await client.query(
        `SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2`,
        [workspaceId, actorId]
      )
      if (
        !actorRes.rowCount ||
        actorRes.rowCount === 0 ||
        actorRes.rows[0].role !== 'owner'
      ) {
        await client.query('ROLLBACK')
        res.status(403).json({
          message: 'Only workspace owners can change member roles.',
        })
        return
      }

      const targetRes = await client.query(
        `SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2 FOR UPDATE`,
        [workspaceId, targetUserId]
      )
      if (!targetRes.rowCount || targetRes.rowCount === 0) {
        await client.query('ROLLBACK')
        res.status(404).json({ message: 'Member not found in workspace.' })
        return
      }

      const currentRole = targetRes.rows[0].role

      // Prevent owner from demoting themselves without transferring ownership
      if (actorId === targetUserId && nextRole !== 'owner') {
        await client.query('ROLLBACK')
        res.status(400).json({
          message:
            'Owners cannot remove their own ownership. Transfer ownership first.',
        })
        return
      }

      // Prevent demoting the last workspace owner
      if (currentRole === 'owner' && nextRole !== 'owner') {
        const ownerCountRes = await client.query(
          `SELECT COUNT(*)::int AS total FROM workspace_members WHERE workspace_id = $1 AND role = 'owner'`,
          [workspaceId]
        )
        if (ownerCountRes.rows[0].total <= 1) {
          await client.query('ROLLBACK')
          res.status(400).json({
            message: 'Cannot demote the last workspace owner.',
          })
          return
        }
      }

      const updated = await client.query(
        `UPDATE workspace_members
         SET role = $1
         WHERE workspace_id = $2 AND user_id = $3
         RETURNING workspace_id, user_id, role`,
        [nextRole, workspaceId, targetUserId]
      )

      await client.query('COMMIT')

      res.json({
        message: 'Member role updated successfully.',
        member: updated.rows[0],
      })
    } catch (err) {
      await client.query('ROLLBACK')
      console.error('Update member role error:', err)
      res.status(500).json({ message: 'Unable to update member role.' })
    } finally {
      client.release()
    }
  }
)

// DELETE /api/workspaces/:id/members/:userId — remove member (Owner only)
workspaceMembersRouter.delete(
  '/:id/members/:userId',
  async (req: AuthRequest, res: Response) => {
    const workspaceId = parseId(String(req.params.id))
    const targetUserId = parseId(String(req.params.userId))
    if (!workspaceId || !targetUserId) {
      res.status(400).json({ message: 'Invalid workspace or user ID.' })
      return
    }

    const actorId = req.user!.userId

    const client = await db.connect()
    try {
      await client.query('BEGIN')

      const actorRes = await client.query(
        `SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2`,
        [workspaceId, actorId]
      )
      if (
        !actorRes.rowCount ||
        actorRes.rowCount === 0 ||
        actorRes.rows[0].role !== 'owner'
      ) {
        await client.query('ROLLBACK')
        res.status(403).json({
          message: 'Only workspace owners can remove members.',
        })
        return
      }

      const targetRes = await client.query(
        `SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2 FOR UPDATE`,
        [workspaceId, targetUserId]
      )
      if (!targetRes.rowCount || targetRes.rowCount === 0) {
        await client.query('ROLLBACK')
        res.status(404).json({ message: 'Member not found in workspace.' })
        return
      }

      const currentRole = targetRes.rows[0].role

      // Prevent owner from removing themselves without ownership transfer
      if (actorId === targetUserId) {
        await client.query('ROLLBACK')
        res.status(400).json({
          message:
            'Owners cannot remove themselves. Transfer ownership first.',
        })
        return
      }

      // Prevent removing the last workspace owner
      if (currentRole === 'owner') {
        const ownerCountRes = await client.query(
          `SELECT COUNT(*)::int AS total FROM workspace_members WHERE workspace_id = $1 AND role = 'owner'`,
          [workspaceId]
        )
        if (ownerCountRes.rows[0].total <= 1) {
          await client.query('ROLLBACK')
          res.status(400).json({
            message: 'Cannot remove the last workspace owner.',
          })
          return
        }
      }

      await client.query(
        `DELETE FROM workspace_members WHERE workspace_id = $1 AND user_id = $2`,
        [workspaceId, targetUserId]
      )

      await client.query('COMMIT')

      res.json({ message: 'Member removed from workspace.' })
    } catch (err) {
      await client.query('ROLLBACK')
      console.error('Remove member error:', err)
      res.status(500).json({ message: 'Unable to remove member.' })
    } finally {
      client.release()
    }
  }
)

// POST /api/workspaces/:id/transfer-ownership — atomic ownership transfer (Owner only)
workspaceMembersRouter.post(
  '/:id/transfer-ownership',
  async (req: AuthRequest, res: Response) => {
    const workspaceId = parseId(String(req.params.id))
    if (!workspaceId) {
      res.status(400).json({ message: 'Invalid workspace ID.' })
      return
    }

    const parsed = transferOwnershipSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        message:
          parsed.error.issues[0]?.message || 'Invalid new owner user ID.',
      })
      return
    }

    const actorId = req.user!.userId
    const newOwnerId = parsed.data.new_owner_id

    const client = await db.connect()
    try {
      await client.query('BEGIN')

      // Lock workspace row to serialize concurrent ownership transfers
      const wsRes = await client.query(
        `SELECT id, owner_id FROM workspaces WHERE id = $1 FOR UPDATE`,
        [workspaceId]
      )
      if (!wsRes.rowCount || wsRes.rowCount === 0) {
        await client.query('ROLLBACK')
        res.status(404).json({ message: 'Workspace not found.' })
        return
      }

      // Lock both membership rows in deterministic order to avoid deadlocks
      const lockedMembers = await client.query(
        `SELECT user_id, role
         FROM workspace_members
         WHERE workspace_id = $1 AND user_id = ANY($2::int[])
         ORDER BY user_id ASC
         FOR UPDATE`,
        [workspaceId, [actorId, newOwnerId]]
      )

      const actorRow = lockedMembers.rows.find((r) => r.user_id === actorId)
      const targetRow = lockedMembers.rows.find((r) => r.user_id === newOwnerId)

      if (!actorRow || actorRow.role !== 'owner') {
        await client.query('ROLLBACK')
        res.status(403).json({
          message: 'Only the current workspace owner can transfer ownership.',
        })
        return
      }

      if (actorId === newOwnerId) {
        await client.query('ROLLBACK')
        res.status(400).json({
          message: 'You are already the owner of this workspace.',
        })
        return
      }

      if (!targetRow) {
        await client.query('ROLLBACK')
        res.status(404).json({
          message: 'New owner must already be an active workspace member.',
        })
        return
      }

      // Atomic swap: promote new owner, demote previous owner to editor, update workspace owner_id
      await client.query(
        `UPDATE workspace_members SET role = 'owner' WHERE workspace_id = $1 AND user_id = $2`,
        [workspaceId, newOwnerId]
      )
      await client.query(
        `UPDATE workspace_members SET role = 'editor' WHERE workspace_id = $1 AND user_id = $2`,
        [workspaceId, actorId]
      )
      await client.query(
        `UPDATE workspaces SET owner_id = $1, updated_at = NOW() WHERE id = $2`,
        [newOwnerId, workspaceId]
      )

      await client.query('COMMIT')

      res.json({
        message: 'Workspace ownership transferred successfully.',
        workspace_id: workspaceId,
        previous_owner_id: actorId,
        new_owner_id: newOwnerId,
      })
    } catch (err) {
      await client.query('ROLLBACK')
      console.error('Transfer ownership error:', err)
      res.status(500).json({ message: 'Unable to transfer ownership.' })
    } finally {
      client.release()
    }
  }
)

// Routes mounted at /api/invitations
export const invitationsRouter = Router()
invitationsRouter.use(requireAuth)

// GET /api/invitations/mine — list pending invitations for the signed-in user's email
invitationsRouter.get('/mine', async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId
  try {
    const userRes = await db.query(
      `SELECT email FROM users WHERE id = $1`,
      [userId]
    )
    if (!userRes.rowCount || userRes.rowCount === 0) {
      res.status(401).json({ message: 'User account not found.' })
      return
    }
    const email = String(userRes.rows[0].email).toLowerCase()

    await db.query(
      `UPDATE workspace_invitations
       SET status = 'expired'
       WHERE LOWER(email) = $1 AND status = 'pending' AND expires_at <= NOW()`,
      [email]
    )

    const result = await db.query(
      `SELECT
         i.id,
         i.workspace_id,
         i.email,
         i.role,
         i.status,
         i.expires_at,
         i.created_at,
         w.name AS workspace_name,
         u.first_name AS inviter_first_name,
         u.last_name AS inviter_last_name,
         u.email AS inviter_email
       FROM workspace_invitations i
       INNER JOIN workspaces w ON w.id = i.workspace_id
       LEFT JOIN users u ON u.id = i.invited_by
       WHERE LOWER(i.email) = $1 AND i.status = 'pending'
       ORDER BY i.created_at DESC`,
      [email]
    )

    res.json({
      invitations: result.rows.map((row) => ({
        ...row,
        inviter_name:
          `${row.inviter_first_name || ''} ${row.inviter_last_name || ''}`.trim() ||
          row.inviter_email ||
          'A teammate',
      })),
    })
  } catch (err) {
    console.error('List my invitations error:', err)
    res.status(500).json({ message: 'Unable to load invitations.' })
  }
})

// POST /api/invitations/by-id/:id/accept — in-app accept (strictly checks invited email)
invitationsRouter.post(
  '/by-id/:id/accept',
  inviteActionLimiter,
  async (req: AuthRequest, res: Response) => {
    const inviteId = parseId(String(req.params.id))
    if (!inviteId) {
      res.status(400).json({ message: 'Invalid invitation ID.' })
      return
    }
    const userId = req.user!.userId
    const client = await db.connect()
    try {
      await client.query('BEGIN')
      const userRes = await client.query(
        `SELECT email, first_name, last_name FROM users WHERE id = $1`,
        [userId]
      )
      if (!userRes.rowCount || userRes.rowCount === 0) {
        await client.query('ROLLBACK')
        res.status(401).json({ message: 'User account not found.' })
        return
      }
      const userEmail = String(userRes.rows[0].email).toLowerCase()
      const acceptorName =
        `${userRes.rows[0].first_name || ''} ${userRes.rows[0].last_name || ''}`.trim() ||
        userEmail

      const invRes = await client.query(
        `SELECT id, workspace_id, email, role, status, expires_at, invited_by
         FROM workspace_invitations
         WHERE id = $1
         FOR UPDATE`,
        [inviteId]
      )
      if (!invRes.rowCount || invRes.rowCount === 0) {
        await client.query('ROLLBACK')
        res.status(404).json({ message: 'Invitation not found.' })
        return
      }
      const inv = invRes.rows[0]
      if (String(inv.email).toLowerCase() !== userEmail) {
        await client.query('ROLLBACK')
        res.status(403).json({
          message: 'This invitation belongs to a different email address.',
        })
        return
      }
      if (inv.status !== 'pending') {
        await client.query('ROLLBACK')
        res.status(409).json({
          message: `This invitation has already been ${inv.status}.`,
        })
        return
      }
      if (new Date(inv.expires_at).getTime() <= Date.now()) {
        await client.query(
          `UPDATE workspace_invitations SET status = 'expired' WHERE id = $1`,
          [inv.id]
        )
        await client.query('COMMIT')
        res.status(410).json({ message: 'This invitation has expired.' })
        return
      }

      await client.query(
        `INSERT INTO workspace_members (workspace_id, user_id, role)
         VALUES ($1, $2, $3)
         ON CONFLICT (workspace_id, user_id) DO NOTHING`,
        [inv.workspace_id, userId, inv.role]
      )
      await client.query(
        `UPDATE workspace_invitations
         SET status = 'accepted', responded_at = NOW()
         WHERE id = $1`,
        [inv.id]
      )
      const wsNameRes = await client.query(
        `SELECT name FROM workspaces WHERE id = $1`,
        [inv.workspace_id]
      )
      await client.query('COMMIT')

      if (inv.invited_by && Number(inv.invited_by) !== userId) {
        const wsName = wsNameRes.rows[0]?.name || 'your workspace'
        const roleLabel =
          String(inv.role).charAt(0).toUpperCase() + String(inv.role).slice(1)
        void createNotification({
          userId: Number(inv.invited_by),
          type: 'invite',
          title: 'Invitation accepted',
          message: `${acceptorName} (${userEmail}) accepted your invitation to join "${wsName}" as ${roleLabel}.`,
          link: `/workspaces/${inv.workspace_id}`,
        })
      }

      res.json({
        message: 'Invitation accepted.',
        workspace_id: inv.workspace_id,
        role: inv.role,
      })
    } catch (err) {
      await client.query('ROLLBACK')
      console.error('Accept invitation by id error:', err)
      res.status(500).json({ message: 'Unable to accept invitation.' })
    } finally {
      client.release()
    }
  }
)

// POST /api/invitations/by-id/:id/reject — in-app decline (strictly checks invited email)
invitationsRouter.post(
  '/by-id/:id/reject',
  inviteActionLimiter,
  async (req: AuthRequest, res: Response) => {
    const inviteId = parseId(String(req.params.id))
    if (!inviteId) {
      res.status(400).json({ message: 'Invalid invitation ID.' })
      return
    }
    const userId = req.user!.userId
    try {
      const userRes = await db.query(`SELECT email FROM users WHERE id = $1`, [
        userId,
      ])
      if (!userRes.rowCount || userRes.rowCount === 0) {
        res.status(401).json({ message: 'User account not found.' })
        return
      }
      const userEmail = String(userRes.rows[0].email).toLowerCase()
      const invRes = await db.query(
        `SELECT id, email, status FROM workspace_invitations WHERE id = $1`,
        [inviteId]
      )
      if (!invRes.rowCount || invRes.rowCount === 0) {
        res.status(404).json({ message: 'Invitation not found.' })
        return
      }
      const inv = invRes.rows[0]
      if (String(inv.email).toLowerCase() !== userEmail) {
        res.status(403).json({
          message: 'This invitation belongs to a different email address.',
        })
        return
      }
      if (inv.status !== 'pending') {
        res.status(409).json({
          message: `This invitation has already been ${inv.status}.`,
        })
        return
      }
      await db.query(
        `UPDATE workspace_invitations
         SET status = 'rejected', responded_at = NOW()
         WHERE id = $1`,
        [inv.id]
      )
      res.json({ message: 'Invitation declined.' })
    } catch (err) {
      console.error('Reject invitation by id error:', err)
      res.status(500).json({ message: 'Unable to decline invitation.' })
    }
  }
)

// GET /api/invitations/:token — preview invitation details before accept/reject (rate-limited)
invitationsRouter.get(
  '/:token',
  inviteLookupLimiter,
  async (req: AuthRequest, res: Response) => {
    const rawToken = String(req.params.token).trim()
    if (!rawToken || rawToken.length < 16) {
      res.status(400).json({ message: 'Invalid invitation token.' })
      return
    }

    try {
      const tokenHash = hashToken(rawToken)
      const invRes = await db.query(
        `SELECT
           i.id,
           i.workspace_id,
           i.email,
           i.role,
           i.status,
           i.expires_at,
           w.name AS workspace_name,
           u.first_name AS inviter_first_name,
           u.last_name AS inviter_last_name,
           u.email AS inviter_email
         FROM workspace_invitations i
         INNER JOIN workspaces w ON w.id = i.workspace_id
         LEFT JOIN users u ON u.id = i.invited_by
         WHERE i.token_hash = $1`,
        [tokenHash]
      )

      if (!invRes.rowCount || invRes.rowCount === 0) {
        res.status(404).json({ message: 'Invitation not found.' })
        return
      }

      const row = invRes.rows[0]
      const isExpired =
        row.status === 'pending' &&
        new Date(row.expires_at).getTime() <= Date.now()

      res.json({
        invitation: {
          ...row,
          status: isExpired ? 'expired' : row.status,
          inviter_name:
            `${row.inviter_first_name || ''} ${row.inviter_last_name || ''}`.trim() ||
            row.inviter_email ||
            'A teammate',
        },
      })
    } catch (err) {
      console.error('Get invitation error:', err)
      res.status(500).json({ message: 'Unable to load invitation.' })
    }
  }
)

// POST /api/invitations/:token/accept — invited user accepts invitation (rate-limited)
invitationsRouter.post(
  '/:token/accept',
  inviteActionLimiter,
  async (req: AuthRequest, res: Response) => {
    const rawToken = String(req.params.token).trim()
    if (!rawToken || rawToken.length < 16) {
      res.status(400).json({ message: 'Invalid invitation token.' })
      return
    }

    const tokenHash = hashToken(rawToken)
    const userId = req.user!.userId
    const client = await db.connect()
    try {
      await client.query('BEGIN')

      const userRes = await client.query(
        `SELECT id, email, first_name, last_name FROM users WHERE id = $1`,
        [userId]
      )
      if (!userRes.rowCount || userRes.rowCount === 0) {
        await client.query('ROLLBACK')
        res.status(401).json({ message: 'User account not found.' })
        return
      }
      const userEmail = String(userRes.rows[0].email).toLowerCase()
      const acceptorName =
        `${userRes.rows[0].first_name || ''} ${userRes.rows[0].last_name || ''}`.trim() ||
        userEmail

      const invRes = await client.query(
        `SELECT id, workspace_id, email, role, status, expires_at, invited_by
         FROM workspace_invitations
         WHERE token_hash = $1
         FOR UPDATE`,
        [tokenHash]
      )
      if (!invRes.rowCount || invRes.rowCount === 0) {
        await client.query('ROLLBACK')
        res.status(404).json({ message: 'Invitation not found.' })
        return
      }

      const inv = invRes.rows[0]
      if (String(inv.email).toLowerCase() !== userEmail) {
        await client.query('ROLLBACK')
        res.status(403).json({
          message: 'This invitation belongs to a different email address.',
        })
        return
      }

      if (inv.status !== 'pending') {
        await client.query('ROLLBACK')
        res.status(409).json({
          message: `This invitation has already been ${inv.status}.`,
        })
        return
      }

      if (new Date(inv.expires_at).getTime() <= Date.now()) {
        await client.query(
          `UPDATE workspace_invitations SET status = 'expired' WHERE id = $1`,
          [inv.id]
        )
        await client.query('COMMIT')
        res.status(410).json({ message: 'This invitation has expired.' })
        return
      }

      await client.query(
        `INSERT INTO workspace_members (workspace_id, user_id, role)
         VALUES ($1, $2, $3)
         ON CONFLICT (workspace_id, user_id) DO NOTHING`,
        [inv.workspace_id, userId, inv.role]
      )

      await client.query(
        `UPDATE workspace_invitations
         SET status = 'accepted', responded_at = NOW()
         WHERE id = $1`,
        [inv.id]
      )

      const wsNameRes = await client.query(
        `SELECT name FROM workspaces WHERE id = $1`,
        [inv.workspace_id]
      )
      await client.query('COMMIT')

      if (inv.invited_by && Number(inv.invited_by) !== userId) {
        const wsName = wsNameRes.rows[0]?.name || 'your workspace'
        const roleLabel =
          String(inv.role).charAt(0).toUpperCase() + String(inv.role).slice(1)
        void createNotification({
          userId: Number(inv.invited_by),
          type: 'invite',
          title: 'Invitation accepted',
          message: `${acceptorName} (${userEmail}) accepted your invitation to join "${wsName}" as ${roleLabel}.`,
          link: `/workspaces/${inv.workspace_id}`,
        })
      }

      res.json({
        message: 'Invitation accepted! You now have access to the workspace.',
        workspace_id: inv.workspace_id,
        role: inv.role,
      })
    } catch (err) {
      await client.query('ROLLBACK')
      console.error('Accept invitation error:', err)
      res.status(500).json({ message: 'Unable to accept invitation.' })
    } finally {
      client.release()
    }
  }
)

// POST /api/invitations/:token/reject — invited user rejects invitation (rate-limited)
invitationsRouter.post(
  '/:token/reject',
  inviteActionLimiter,
  async (req: AuthRequest, res: Response) => {
    const rawToken = String(req.params.token).trim()
    if (!rawToken || rawToken.length < 16) {
      res.status(400).json({ message: 'Invalid invitation token.' })
      return
    }

    const tokenHash = hashToken(rawToken)
    const userId = req.user!.userId
    try {
      const userRes = await db.query(
        `SELECT email FROM users WHERE id = $1`,
        [userId]
      )
      if (!userRes.rowCount || userRes.rowCount === 0) {
        res.status(401).json({ message: 'User account not found.' })
        return
      }
      const userEmail = String(userRes.rows[0].email).toLowerCase()

      const invRes = await db.query(
        `SELECT id, email, status FROM workspace_invitations WHERE token_hash = $1`,
        [tokenHash]
      )
      if (!invRes.rowCount || invRes.rowCount === 0) {
        res.status(404).json({ message: 'Invitation not found.' })
        return
      }

      const inv = invRes.rows[0]
      if (String(inv.email).toLowerCase() !== userEmail) {
        res.status(403).json({
          message: 'This invitation belongs to a different email address.',
        })
        return
      }

      if (inv.status !== 'pending') {
        res.status(409).json({
          message: `This invitation has already been ${inv.status}.`,
        })
        return
      }

      await db.query(
        `UPDATE workspace_invitations
         SET status = 'rejected', responded_at = NOW()
         WHERE id = $1`,
        [inv.id]
      )

      res.json({ message: 'Invitation rejected.' })
    } catch (err) {
      console.error('Reject invitation error:', err)
      res.status(500).json({ message: 'Unable to reject invitation.' })
    }
  }
)
