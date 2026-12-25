import { Router, Response } from 'express'
import { z } from 'zod'
import { db } from '../db'
import { AuthRequest, requireAuth } from '../middleware/auth'

const router = Router()

const TEMPLATES = [
  'blank',
  'architecture',
  'brainstorm',
  'wireframe',
  'database',
  'planning',
] as const

const createBoardSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Board name is required.')
    .max(160, 'Board name must be 160 characters or less.'),
  workspace_id: z.coerce.number().int().positive('Please select a workspace.'),
  description: z
    .string()
    .trim()
    .max(500, 'Description must be 500 characters or less.')
    .optional()
    .default(''),
  template: z.enum(TEMPLATES).optional().default('blank'),
})

const updateBoardSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Board name cannot be empty.')
      .max(160, 'Board name must be 160 characters or less.')
      .optional(),
    description: z
      .string()
      .trim()
      .max(500, 'Description must be 500 characters or less.')
      .optional(),
    workspace_id: z.coerce.number().int().positive().optional(),
    is_starred: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  })

function parseId(raw: string): number | null {
  const num = Number(raw)
  if (!Number.isInteger(num) || num <= 0) return null
  return num
}

async function getWorkspaceRole(
  workspaceId: number,
  userId: number
): Promise<string | null> {
  const res = await db.query(
    `SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2`,
    [workspaceId, userId]
  )
  return res.rowCount && res.rowCount > 0 ? res.rows[0].role : null
}

// All board routes require JWT authentication
router.use(requireAuth)

// POST /api/boards — create board (Owner or Editor of target workspace)
router.post('/', async (req: AuthRequest, res: Response) => {
  const parsed = createBoardSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message || 'Invalid board details.',
    })
    return
  }

  const userId = req.user!.userId
  const { title, workspace_id, description, template } = parsed.data

  try {
    const wsCheck = await db.query(
      `SELECT id, name, color FROM workspaces WHERE id = $1`,
      [workspace_id]
    )
    if (!wsCheck.rowCount || wsCheck.rowCount === 0) {
      res.status(404).json({ message: 'Workspace not found.' })
      return
    }

    const role = await getWorkspaceRole(workspace_id, userId)
    if (!role || (role !== 'owner' && role !== 'editor')) {
      res.status(403).json({
        message: 'Only workspace owners and editors can create boards.',
      })
      return
    }

    const inserted = await db.query(
      `INSERT INTO boards (workspace_id, title, description, template, owner_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, workspace_id, title, description, template, owner_id, created_at, updated_at`,
      [workspace_id, title, description, template, userId]
    )

    const userRes = await db.query(
      `SELECT id, first_name, last_name, email FROM users WHERE id = $1`,
      [userId]
    )
    const memberCountRes = await db.query(
      `SELECT COUNT(*)::int AS total FROM workspace_members WHERE workspace_id = $1`,
      [workspace_id]
    )

    res.status(201).json({
      message: 'Board created successfully.',
      board: {
        ...inserted.rows[0],
        workspace_name: wsCheck.rows[0].name,
        workspace_color: wsCheck.rows[0].color,
        my_role: role,
        is_owner: true,
        is_starred: false,
        collaborator_count: memberCountRes.rows[0].total,
        owner: userRes.rows[0],
      },
    })
  } catch (err) {
    console.error('Create board error:', err)
    res.status(500).json({ message: 'Unable to create board right now.' })
  }
})

// GET /api/boards — list authorized boards with optional filters
router.get('/', async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId
  const search = String(req.query.search || '').trim()
  const workspaceIdRaw = String(req.query.workspaceId || '').trim()
  const templateRaw = String(req.query.template || '').trim()

  const params: (number | string)[] = [userId]
  const clauses: string[] = []
  let idx = 2

  if (workspaceIdRaw) {
    const wsId = parseId(workspaceIdRaw)
    if (!wsId) {
      res.status(400).json({ message: 'Invalid workspaceId filter.' })
      return
    }
    params.push(wsId)
    clauses.push(`b.workspace_id = $${idx++}`)
  }

  if (templateRaw && (TEMPLATES as readonly string[]).includes(templateRaw)) {
    params.push(templateRaw)
    clauses.push(`b.template = $${idx++}`)
  }

  if (search) {
    params.push(`%${search}%`)
    clauses.push(`(b.title ILIKE $${idx} OR b.description ILIKE $${idx} OR w.name ILIKE $${idx})`)
    idx++
  }

  const whereExtra = clauses.length > 0 ? `AND ${clauses.join(' AND ')}` : ''

  try {
    const result = await db.query(
      `SELECT
         b.id,
         b.workspace_id,
         b.title,
         b.description,
         b.template,
         b.owner_id,
         b.created_at,
         b.updated_at,
         w.name AS workspace_name,
         w.color AS workspace_color,
         wm.role AS my_role,
         (b.owner_id = $1) AS is_owner,
         (bs.user_id IS NOT NULL) AS is_starred,
         (SELECT COUNT(*)::int FROM workspace_members m2 WHERE m2.workspace_id = b.workspace_id) AS collaborator_count,
         json_build_object(
           'id', u.id,
           'first_name', u.first_name,
           'last_name', u.last_name,
           'email', u.email
         ) AS owner
       FROM boards b
       INNER JOIN workspaces w ON w.id = b.workspace_id
       INNER JOIN workspace_members wm ON wm.workspace_id = b.workspace_id AND wm.user_id = $1
       INNER JOIN users u ON u.id = b.owner_id
       LEFT JOIN board_stars bs ON bs.board_id = b.id AND bs.user_id = $1
       WHERE 1=1 ${whereExtra}
       ORDER BY b.updated_at DESC, b.created_at DESC`,
      params
    )

    res.json({ boards: result.rows })
  } catch (err) {
    console.error('List boards error:', err)
    res.status(500).json({ message: 'Unable to load boards right now.' })
  }
})

// GET /api/boards/:boardId — single board details (workspace member only)
router.get('/:boardId', async (req: AuthRequest, res: Response) => {
  const boardId = parseId(String(req.params.boardId))
  if (!boardId) {
    res.status(400).json({ message: 'Invalid board ID.' })
    return
  }

  const userId = req.user!.userId

  try {
    const existsRes = await db.query(
      `SELECT id, workspace_id FROM boards WHERE id = $1`,
      [boardId]
    )
    if (!existsRes.rowCount || existsRes.rowCount === 0) {
      res.status(404).json({ message: 'Board not found.' })
      return
    }

    const role = await getWorkspaceRole(existsRes.rows[0].workspace_id, userId)
    if (!role) {
      res.status(403).json({
        message: 'You do not have permission to view this board.',
      })
      return
    }

    const result = await db.query(
      `SELECT
         b.id,
         b.workspace_id,
         b.title,
         b.description,
         b.template,
         b.owner_id,
         b.created_at,
         b.updated_at,
         w.name AS workspace_name,
         w.color AS workspace_color,
         (b.owner_id = $1) AS is_owner,
         (bs.user_id IS NOT NULL) AS is_starred,
         (SELECT COUNT(*)::int FROM workspace_members m2 WHERE m2.workspace_id = b.workspace_id) AS collaborator_count,
         json_build_object(
           'id', u.id,
           'first_name', u.first_name,
           'last_name', u.last_name,
           'email', u.email
         ) AS owner
       FROM boards b
       INNER JOIN workspaces w ON w.id = b.workspace_id
       INNER JOIN users u ON u.id = b.owner_id
       LEFT JOIN board_stars bs ON bs.board_id = b.id AND bs.user_id = $1
       WHERE b.id = $2`,
      [userId, boardId]
    )

    res.json({
      board: {
        ...result.rows[0],
        my_role: role,
      },
    })
  } catch (err) {
    console.error('Get board error:', err)
    res.status(500).json({ message: 'Unable to load board details.' })
  }
})

// PATCH /api/boards/:boardId — star/unstar (any member) or edit/move (Owner/Editor)
router.patch('/:boardId', async (req: AuthRequest, res: Response) => {
  const boardId = parseId(String(req.params.boardId))
  if (!boardId) {
    res.status(400).json({ message: 'Invalid board ID.' })
    return
  }

  const parsed = updateBoardSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message || 'Invalid update data.',
    })
    return
  }

  const userId = req.user!.userId

  try {
    const existingRes = await db.query(
      `SELECT id, workspace_id, owner_id FROM boards WHERE id = $1`,
      [boardId]
    )
    if (!existingRes.rowCount || existingRes.rowCount === 0) {
      res.status(404).json({ message: 'Board not found.' })
      return
    }

    const board = existingRes.rows[0]
    const role = await getWorkspaceRole(board.workspace_id, userId)
    if (!role) {
      res.status(403).json({
        message: 'You do not have permission to access this board.',
      })
      return
    }

    const wantsMetadataChange =
      parsed.data.title !== undefined ||
      parsed.data.description !== undefined ||
      parsed.data.workspace_id !== undefined

    if (wantsMetadataChange && role !== 'owner' && role !== 'editor') {
      res.status(403).json({
        message: 'Only workspace owners and editors can edit or move boards.',
      })
      return
    }

    if (parsed.data.workspace_id !== undefined) {
      const targetRole = await getWorkspaceRole(
        parsed.data.workspace_id,
        userId
      )
      if (!targetRole || (targetRole !== 'owner' && targetRole !== 'editor')) {
        res.status(403).json({
          message:
            'You must be an owner or editor in the destination workspace.',
        })
        return
      }
    }

    if (wantsMetadataChange) {
      const fields: string[] = []
      const values: (string | number)[] = []
      let idx = 1

      if (parsed.data.title !== undefined) {
        fields.push(`title = $${idx++}`)
        values.push(parsed.data.title)
      }
      if (parsed.data.description !== undefined) {
        fields.push(`description = $${idx++}`)
        values.push(parsed.data.description)
      }
      if (parsed.data.workspace_id !== undefined) {
        fields.push(`workspace_id = $${idx++}`)
        values.push(parsed.data.workspace_id)
      }
      fields.push(`updated_at = NOW()`)
      values.push(boardId)

      await db.query(
        `UPDATE boards SET ${fields.join(', ')} WHERE id = $${idx}`,
        values
      )
    }

    if (parsed.data.is_starred !== undefined) {
      if (parsed.data.is_starred) {
        await db.query(
          `INSERT INTO board_stars (board_id, user_id)
           VALUES ($1, $2)
           ON CONFLICT (board_id, user_id) DO NOTHING`,
          [boardId, userId]
        )
      } else {
        await db.query(
          `DELETE FROM board_stars WHERE board_id = $1 AND user_id = $2`,
          [boardId, userId]
        )
      }
    }

    const updatedRes = await db.query(
      `SELECT
         b.id,
         b.workspace_id,
         b.title,
         b.description,
         b.template,
         b.owner_id,
         b.created_at,
         b.updated_at,
         w.name AS workspace_name,
         w.color AS workspace_color,
         (b.owner_id = $1) AS is_owner,
         (bs.user_id IS NOT NULL) AS is_starred,
         (SELECT COUNT(*)::int FROM workspace_members m2 WHERE m2.workspace_id = b.workspace_id) AS collaborator_count,
         json_build_object(
           'id', u.id,
           'first_name', u.first_name,
           'last_name', u.last_name,
           'email', u.email
         ) AS owner
       FROM boards b
       INNER JOIN workspaces w ON w.id = b.workspace_id
       INNER JOIN users u ON u.id = b.owner_id
       LEFT JOIN board_stars bs ON bs.board_id = b.id AND bs.user_id = $1
       WHERE b.id = $2`,
      [userId, boardId]
    )

    res.json({
      message: 'Board updated successfully.',
      board: {
        ...updatedRes.rows[0],
        my_role: role,
      },
    })
  } catch (err) {
    console.error('Update board error:', err)
    res.status(500).json({ message: 'Unable to update board right now.' })
  }
})

// POST /api/boards/:boardId/duplicate — duplicate board (Owner or Editor)
router.post('/:boardId/duplicate', async (req: AuthRequest, res: Response) => {
  const boardId = parseId(String(req.params.boardId))
  if (!boardId) {
    res.status(400).json({ message: 'Invalid board ID.' })
    return
  }

  const userId = req.user!.userId

  try {
    const existingRes = await db.query(
      `SELECT id, workspace_id, title, description, template FROM boards WHERE id = $1`,
      [boardId]
    )
    if (!existingRes.rowCount || existingRes.rowCount === 0) {
      res.status(404).json({ message: 'Board not found.' })
      return
    }

    const orig = existingRes.rows[0]
    const role = await getWorkspaceRole(orig.workspace_id, userId)
    if (!role || (role !== 'owner' && role !== 'editor')) {
      res.status(403).json({
        message: 'Only workspace owners and editors can duplicate boards.',
      })
      return
    }

    const copyTitle = `${orig.title} (Copy)`.slice(0, 160)
    const inserted = await db.query(
      `INSERT INTO boards (workspace_id, title, description, template, owner_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, workspace_id, title, description, template, owner_id, created_at, updated_at`,
      [orig.workspace_id, copyTitle, orig.description, orig.template, userId]
    )

    const wsRes = await db.query(
      `SELECT name, color FROM workspaces WHERE id = $1`,
      [orig.workspace_id]
    )
    const userRes = await db.query(
      `SELECT id, first_name, last_name, email FROM users WHERE id = $1`,
      [userId]
    )
    const memberCountRes = await db.query(
      `SELECT COUNT(*)::int AS total FROM workspace_members WHERE workspace_id = $1`,
      [orig.workspace_id]
    )

    res.status(201).json({
      message: 'Board duplicated successfully.',
      board: {
        ...inserted.rows[0],
        workspace_name: wsRes.rows[0].name,
        workspace_color: wsRes.rows[0].color,
        my_role: role,
        is_owner: true,
        is_starred: false,
        collaborator_count: memberCountRes.rows[0].total,
        owner: userRes.rows[0],
      },
    })
  } catch (err) {
    console.error('Duplicate board error:', err)
    res.status(500).json({ message: 'Unable to duplicate board right now.' })
  }
})

// DELETE /api/boards/:boardId — Owner only
router.delete('/:boardId', async (req: AuthRequest, res: Response) => {
  const boardId = parseId(String(req.params.boardId))
  if (!boardId) {
    res.status(400).json({ message: 'Invalid board ID.' })
    return
  }

  const userId = req.user!.userId

  try {
    const existingRes = await db.query(
      `SELECT id, workspace_id, owner_id FROM boards WHERE id = $1`,
      [boardId]
    )
    if (!existingRes.rowCount || existingRes.rowCount === 0) {
      res.status(404).json({ message: 'Board not found.' })
      return
    }

    const board = existingRes.rows[0]
    const role = await getWorkspaceRole(board.workspace_id, userId)
    if (role !== 'owner' && board.owner_id !== userId) {
      res.status(403).json({
        message: 'Only the workspace or board owner can delete this board.',
      })
      return
    }

    await db.query(`DELETE FROM boards WHERE id = $1`, [boardId])
    res.json({ message: 'Board deleted successfully.' })
  } catch (err) {
    console.error('Delete board error:', err)
    res.status(500).json({ message: 'Unable to delete board right now.' })
  }
})

export default router
