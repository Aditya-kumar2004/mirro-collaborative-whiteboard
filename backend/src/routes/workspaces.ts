import { Router, Response } from 'express'
import { z } from 'zod'
import { db } from '../db'
import { AuthRequest, requireAuth } from '../middleware/auth'

const router = Router()

const COLOR_OPTIONS = ['sage', 'sand', 'terracotta', 'sky'] as const

const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Workspace name is required.')
    .max(120, 'Workspace name must be 120 characters or less.'),
  description: z
    .string()
    .trim()
    .max(500, 'Description must be 500 characters or less.')
    .optional()
    .default(''),
  color: z.enum(COLOR_OPTIONS).optional().default('sage'),
})

const updateWorkspaceSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Workspace name cannot be empty.')
      .max(120, 'Workspace name must be 120 characters or less.')
      .optional(),
    description: z
      .string()
      .trim()
      .max(500, 'Description must be 500 characters or less.')
      .optional(),
    color: z.enum(COLOR_OPTIONS).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  })

function parseWorkspaceId(raw: string): number | null {
  const num = Number(raw)
  if (!Number.isInteger(num) || num <= 0) return null
  return num
}

// All workspace routes require a valid JWT
router.use(requireAuth)

// POST /api/workspaces — create workspace and assign creator as Owner
router.post('/', async (req: AuthRequest, res: Response) => {
  const parsed = createWorkspaceSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message || 'Invalid workspace details.',
    })
    return
  }

  const userId = req.user!.userId
  const { name, description, color } = parsed.data

  const client = await db.connect()
  try {
    await client.query('BEGIN')

    const wsResult = await client.query(
      `INSERT INTO workspaces (name, description, color, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, description, color, owner_id, created_at, updated_at`,
      [name, description, color, userId]
    )
    const workspace = wsResult.rows[0]

    await client.query(
      `INSERT INTO workspace_members (workspace_id, user_id, role, invited_by)
       VALUES ($1, $2, 'owner', $2)`,
      [workspace.id, userId]
    )

    const ownerResult = await client.query(
      `SELECT id, first_name, last_name, email FROM users WHERE id = $1`,
      [userId]
    )

    await client.query('COMMIT')

    res.status(201).json({
      message: 'Workspace created successfully.',
      workspace: {
        ...workspace,
        my_role: 'owner',
        is_owner: true,
        member_count: 1,
        board_count: 0,
        owner: ownerResult.rows[0],
      },
    })
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('Create workspace error:', err)
    res.status(500).json({ message: 'Unable to create workspace right now.' })
  } finally {
    client.release()
  }
})

// GET /api/workspaces — list all workspaces accessible by the logged-in user
router.get('/', async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId
  const search = String(req.query.search || '').trim()

  try {
    const params: (number | string)[] = [userId]
    let searchClause = ''

    if (search) {
      params.push(`%${search}%`)
      searchClause = `AND (w.name ILIKE $2 OR w.description ILIKE $2)`
    }

    const result = await db.query(
      `SELECT
         w.id,
         w.name,
         w.description,
         w.color,
         w.owner_id,
         w.created_at,
         w.updated_at,
         wm.role AS my_role,
         (w.owner_id = $1) AS is_owner,
         json_build_object(
           'id', u.id,
           'first_name', u.first_name,
           'last_name', u.last_name,
           'email', u.email
         ) AS owner,
         (SELECT COUNT(*)::int FROM workspace_members m2 WHERE m2.workspace_id = w.id) AS member_count,
         (SELECT COUNT(*)::int FROM boards b2 WHERE b2.workspace_id = w.id) AS board_count
       FROM workspaces w
       INNER JOIN workspace_members wm
         ON wm.workspace_id = w.id AND wm.user_id = $1
       INNER JOIN users u
         ON u.id = w.owner_id
       WHERE 1=1 ${searchClause}
       ORDER BY w.updated_at DESC, w.created_at DESC`,
      params
    )

    res.json({ workspaces: result.rows })
  } catch (err) {
    console.error('List workspaces error:', err)
    res.status(500).json({ message: 'Unable to load workspaces right now.' })
  }
})

// GET /api/workspaces/:workspaceId — full workspace details + members list
router.get('/:workspaceId', async (req: AuthRequest, res: Response) => {
  const workspaceId = parseWorkspaceId(String(req.params.workspaceId))
  if (!workspaceId) {
    res.status(400).json({ message: 'Invalid workspace ID.' })
    return
  }

  const userId = req.user!.userId

  try {
    const wsRes = await db.query(
      `SELECT
         w.id,
         w.name,
         w.description,
         w.color,
         w.owner_id,
         w.created_at,
         w.updated_at,
         json_build_object(
           'id', u.id,
           'first_name', u.first_name,
           'last_name', u.last_name,
           'email', u.email
         ) AS owner
       FROM workspaces w
       INNER JOIN users u ON u.id = w.owner_id
       WHERE w.id = $1`,
      [workspaceId]
    )

    if (!wsRes.rowCount || wsRes.rowCount === 0) {
      res.status(404).json({ message: 'Workspace not found.' })
      return
    }

    const memberCheck = await db.query(
      `SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2`,
      [workspaceId, userId]
    )

    if (!memberCheck.rowCount || memberCheck.rowCount === 0) {
      res.status(403).json({
        message: 'You do not have permission to view this workspace.',
      })
      return
    }

    const membersRes = await db.query(
      `SELECT
         u.id,
         u.first_name,
         u.last_name,
         u.email,
         wm.role,
         wm.created_at AS joined_at
       FROM workspace_members wm
       INNER JOIN users u ON u.id = wm.user_id
       WHERE wm.workspace_id = $1
       ORDER BY
         CASE wm.role
           WHEN 'owner' THEN 1
           WHEN 'editor' THEN 2
           WHEN 'commenter' THEN 3
           ELSE 4
         END,
         wm.created_at ASC`,
      [workspaceId]
    )

    const boardsRes = await db.query(
      `SELECT
         b.id,
         b.workspace_id,
         b.title,
         b.description,
         b.template,
         b.owner_id,
         b.created_at,
         b.updated_at,
         (bs.user_id IS NOT NULL) AS is_starred
       FROM boards b
       LEFT JOIN board_stars bs ON bs.board_id = b.id AND bs.user_id = $2
       WHERE b.workspace_id = $1
       ORDER BY b.updated_at DESC, b.created_at DESC`,
      [workspaceId, userId]
    )

    const workspace = wsRes.rows[0]
    const myRole = memberCheck.rows[0].role

    res.json({
      workspace: {
        ...workspace,
        my_role: myRole,
        is_owner: workspace.owner_id === userId,
        member_count: membersRes.rows.length,
        board_count: boardsRes.rows.length,
        members: membersRes.rows,
        boards: boardsRes.rows,
      },
    })
  } catch (err) {
    console.error('Get workspace details error:', err)
    res.status(500).json({ message: 'Unable to load workspace details.' })
  }
})

// PATCH /api/workspaces/:workspaceId — update workspace (Owner only)
router.patch('/:workspaceId', async (req: AuthRequest, res: Response) => {
  const workspaceId = parseWorkspaceId(String(req.params.workspaceId))
  if (!workspaceId) {
    res.status(400).json({ message: 'Invalid workspace ID.' })
    return
  }

  const parsed = updateWorkspaceSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message || 'Invalid update data.',
    })
    return
  }

  const userId = req.user!.userId

  try {
    const existing = await db.query(
      `SELECT id, owner_id FROM workspaces WHERE id = $1`,
      [workspaceId]
    )
    if (!existing.rowCount || existing.rowCount === 0) {
      res.status(404).json({ message: 'Workspace not found.' })
      return
    }

    const memberRes = await db.query(
      `SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2`,
      [workspaceId, userId]
    )
    if (
      !memberRes.rowCount ||
      memberRes.rowCount === 0 ||
      memberRes.rows[0].role !== 'owner'
    ) {
      res.status(403).json({
        message: 'Only the workspace owner can edit this workspace.',
      })
      return
    }

    const fields: string[] = []
    const values: (string | number)[] = []
    let idx = 1

    if (parsed.data.name !== undefined) {
      fields.push(`name = $${idx++}`)
      values.push(parsed.data.name)
    }
    if (parsed.data.description !== undefined) {
      fields.push(`description = $${idx++}`)
      values.push(parsed.data.description)
    }
    if (parsed.data.color !== undefined) {
      fields.push(`color = $${idx++}`)
      values.push(parsed.data.color)
    }
    fields.push(`updated_at = NOW()`)
    values.push(workspaceId)

    const updated = await db.query(
      `UPDATE workspaces
       SET ${fields.join(', ')}
       WHERE id = $${idx}
       RETURNING id, name, description, color, owner_id, created_at, updated_at`,
      values
    )

    res.json({
      message: 'Workspace updated successfully.',
      workspace: updated.rows[0],
    })
  } catch (err) {
    console.error('Update workspace error:', err)
    res.status(500).json({ message: 'Unable to update workspace right now.' })
  }
})

// DELETE /api/workspaces/:workspaceId — delete workspace (Owner only)
router.delete('/:workspaceId', async (req: AuthRequest, res: Response) => {
  const workspaceId = parseWorkspaceId(String(req.params.workspaceId))
  if (!workspaceId) {
    res.status(400).json({ message: 'Invalid workspace ID.' })
    return
  }

  const userId = req.user!.userId

  try {
    const existing = await db.query(
      `SELECT id FROM workspaces WHERE id = $1`,
      [workspaceId]
    )
    if (!existing.rowCount || existing.rowCount === 0) {
      res.status(404).json({ message: 'Workspace not found.' })
      return
    }

    const memberRes = await db.query(
      `SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2`,
      [workspaceId, userId]
    )
    if (
      !memberRes.rowCount ||
      memberRes.rowCount === 0 ||
      memberRes.rows[0].role !== 'owner'
    ) {
      res.status(403).json({
        message: 'Only the workspace owner can delete this workspace.',
      })
      return
    }

    await db.query(`DELETE FROM workspaces WHERE id = $1`, [workspaceId])

    res.json({ message: 'Workspace deleted successfully.' })
  } catch (err) {
    console.error('Delete workspace error:', err)
    res.status(500).json({ message: 'Unable to delete workspace right now.' })
  }
})

export default router
