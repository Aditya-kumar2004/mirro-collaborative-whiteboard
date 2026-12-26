import { Router, Response } from 'express'
import { z } from 'zod'
import { db } from '../db'
import { AuthRequest, requireAuth } from '../middleware/auth'
import { createNotification } from './notifications'

const router = Router()
router.use(requireAuth)

const createCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty.')
    .max(2000, 'Comment must be 2000 characters or less.'),
  object_id: z.string().trim().max(120).nullable().optional(),
})

const createReplySchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Reply cannot be empty.')
    .max(1500, 'Reply must be 1500 characters or less.'),
})

function parseId(raw: string): number | null {
  const num = Number(raw)
  if (!Number.isInteger(num) || num <= 0) return null
  return num
}

async function getBoardAccess(boardId: number, userId: number) {
  const res = await db.query(
    `SELECT b.id, b.title, b.owner_id, b.workspace_id, wm.role
     FROM boards b
     LEFT JOIN workspace_members wm
       ON wm.workspace_id = b.workspace_id AND wm.user_id = $2
     WHERE b.id = $1`,
    [boardId, userId]
  )
  if (!res.rowCount || res.rowCount === 0) return null
  return {
    id: Number(res.rows[0].id),
    title: String(res.rows[0].title),
    ownerId: Number(res.rows[0].owner_id),
    workspaceId: Number(res.rows[0].workspace_id),
    role: (res.rows[0].role as string | null) || null,
  }
}

async function notifyMentions(params: {
  workspaceId: number
  boardId: number
  boardTitle: string
  authorId: number
  authorName: string
  content: string
  alreadyNotified: Set<number>
}) {
  const lower = params.content.toLowerCase()
  if (!lower.includes('@')) return

  const membersRes = await db.query(
    `SELECT u.id, u.first_name, u.last_name, u.email
     FROM workspace_members wm
     INNER JOIN users u ON u.id = wm.user_id
     WHERE wm.workspace_id = $1`,
    [params.workspaceId]
  )

  for (const m of membersRes.rows) {
    const uid = Number(m.id)
    if (uid === params.authorId || params.alreadyNotified.has(uid)) continue
    const first = String(m.first_name || '').toLowerCase()
    const full = `${m.first_name || ''} ${m.last_name || ''}`.trim().toLowerCase()
    const emailPrefix = String(m.email || '').split('@')[0].toLowerCase()

    const mentioned =
      (first && lower.includes(`@${first}`)) ||
      (full && lower.includes(`@${full}`)) ||
      (emailPrefix && lower.includes(`@${emailPrefix}`))

    if (mentioned) {
      params.alreadyNotified.add(uid)
      void createNotification({
        userId: uid,
        type: 'mention',
        title: 'You were mentioned',
        message: `${params.authorName} mentioned you in "${params.boardTitle}": "${params.content.slice(0, 120)}"`,
        link: `/boards/${params.boardId}`,
      })
    }
  }
}

// GET /api/boards/:boardId/comments — list comments + nested replies (any workspace member)
router.get('/:boardId/comments', async (req: AuthRequest, res: Response) => {
  const boardId = parseId(String(req.params.boardId))
  if (!boardId) {
    res.status(400).json({ message: 'Invalid board ID.' })
    return
  }

  try {
    const access = await getBoardAccess(boardId, req.user!.userId)
    if (!access) {
      res.status(404).json({ message: 'Board not found.' })
      return
    }
    if (!access.role) {
      res.status(403).json({ message: 'Access denied.' })
      return
    }

    const commentsRes = await db.query(
      `SELECT
         c.id,
         c.board_id,
         c.object_id,
         c.content,
         c.created_at,
         c.updated_at,
         u.id AS author_id,
         u.first_name AS author_first_name,
         u.last_name AS author_last_name,
         u.email AS author_email
       FROM comments c
       INNER JOIN users u ON u.id = c.author_id
       WHERE c.board_id = $1
       ORDER BY c.created_at DESC`,
      [boardId]
    )

    const commentIds = commentsRes.rows.map((r) => r.id)
    const repliesMap = new Map<number, unknown[]>()

    if (commentIds.length > 0) {
      const repliesRes = await db.query(
        `SELECT
           r.id,
           r.comment_id,
           r.content,
           r.created_at,
           u.id AS author_id,
           u.first_name AS author_first_name,
           u.last_name AS author_last_name,
           u.email AS author_email
         FROM comment_replies r
         INNER JOIN users u ON u.id = r.author_id
         WHERE r.comment_id = ANY($1::int[])
         ORDER BY r.created_at ASC`,
        [commentIds]
      )
      for (const row of repliesRes.rows) {
        const list = repliesMap.get(row.comment_id) || []
        list.push({
          id: row.id,
          comment_id: row.comment_id,
          content: row.content,
          created_at: row.created_at,
          author: {
            id: row.author_id,
            name:
              `${row.author_first_name || ''} ${row.author_last_name || ''}`.trim() ||
              row.author_email,
            email: row.author_email,
          },
        })
        repliesMap.set(row.comment_id, list)
      }
    }

    res.json({
      comments: commentsRes.rows.map((c) => ({
        id: c.id,
        board_id: c.board_id,
        object_id: c.object_id,
        content: c.content,
        created_at: c.created_at,
        author: {
          id: c.author_id,
          name:
            `${c.author_first_name || ''} ${c.author_last_name || ''}`.trim() ||
            c.author_email,
          email: c.author_email,
        },
        replies: repliesMap.get(c.id) || [],
      })),
    })
  } catch (err) {
    console.error('List comments error:', err)
    res.status(500).json({ message: 'Unable to load comments.' })
  }
})

// POST /api/boards/:boardId/comments — Owner, Editor, or Commenter
router.post('/:boardId/comments', async (req: AuthRequest, res: Response) => {
  const boardId = parseId(String(req.params.boardId))
  if (!boardId) {
    res.status(400).json({ message: 'Invalid board ID.' })
    return
  }

  const parsed = createCommentSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message || 'Invalid comment.',
    })
    return
  }

  const userId = req.user!.userId
  try {
    const access = await getBoardAccess(boardId, userId)
    if (!access) {
      res.status(404).json({ message: 'Board not found.' })
      return
    }
    if (!access.role || access.role === 'viewer') {
      res.status(403).json({
        message: 'Viewers have read-only access and cannot post comments.',
      })
      return
    }

    const inserted = await db.query(
      `INSERT INTO comments (board_id, object_id, author_id, content)
       VALUES ($1, $2, $3, $4)
       RETURNING id, board_id, object_id, content, created_at`,
      [boardId, parsed.data.object_id || null, userId, parsed.data.content]
    )

    const userRes = await db.query(
      `SELECT id, first_name, last_name, email FROM users WHERE id = $1`,
      [userId]
    )
    const u = userRes.rows[0]
    const authorName =
      `${u?.first_name || ''} ${u?.last_name || ''}`.trim() || u?.email || 'User'

    const notified = new Set<number>()
    await notifyMentions({
      workspaceId: access.workspaceId,
      boardId,
      boardTitle: access.title,
      authorId: userId,
      authorName,
      content: parsed.data.content,
      alreadyNotified: notified,
    })

    if (access.ownerId !== userId && !notified.has(access.ownerId)) {
      void createNotification({
        userId: access.ownerId,
        type: 'comment',
        title: 'New comment',
        message: `${authorName} commented on "${access.title}": "${parsed.data.content.slice(0, 120)}"`,
        link: `/boards/${boardId}`,
      })
    }

    res.status(201).json({
      comment: {
        ...inserted.rows[0],
        author: {
          id: userId,
          name: authorName,
          email: u?.email || '',
        },
        replies: [],
      },
    })
  } catch (err) {
    console.error('Create comment error:', err)
    res.status(500).json({ message: 'Unable to post comment.' })
  }
})

// POST /api/boards/:boardId/comments/:commentId/replies — Owner, Editor, or Commenter
router.post(
  '/:boardId/comments/:commentId/replies',
  async (req: AuthRequest, res: Response) => {
    const boardId = parseId(String(req.params.boardId))
    const commentId = parseId(String(req.params.commentId))
    if (!boardId || !commentId) {
      res.status(400).json({ message: 'Invalid board or comment ID.' })
      return
    }

    const parsed = createReplySchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid reply.',
      })
      return
    }

    const userId = req.user!.userId
    try {
      const access = await getBoardAccess(boardId, userId)
      if (!access) {
        res.status(404).json({ message: 'Board not found.' })
        return
      }
      if (!access.role || access.role === 'viewer') {
        res.status(403).json({
          message: 'Viewers cannot reply to comments.',
        })
        return
      }

      const parentRes = await db.query(
        `SELECT id, author_id FROM comments WHERE id = $1 AND board_id = $2`,
        [commentId, boardId]
      )
      if (!parentRes.rowCount || parentRes.rowCount === 0) {
        res.status(404).json({ message: 'Comment not found.' })
        return
      }

      const inserted = await db.query(
        `INSERT INTO comment_replies (comment_id, author_id, content)
         VALUES ($1, $2, $3)
         RETURNING id, comment_id, content, created_at`,
        [commentId, userId, parsed.data.content]
      )

      const userRes = await db.query(
        `SELECT first_name, last_name, email FROM users WHERE id = $1`,
        [userId]
      )
      const u = userRes.rows[0]
      const authorName =
        `${u?.first_name || ''} ${u?.last_name || ''}`.trim() ||
        u?.email ||
        'User'

      const notified = new Set<number>()
      const parentAuthorId = Number(parentRes.rows[0].author_id)
      if (parentAuthorId !== userId) {
        notified.add(parentAuthorId)
        void createNotification({
          userId: parentAuthorId,
          type: 'reply',
          title: 'New reply to your comment',
          message: `${authorName} replied on "${access.title}": "${parsed.data.content.slice(0, 120)}"`,
          link: `/boards/${boardId}`,
        })
      }

      await notifyMentions({
        workspaceId: access.workspaceId,
        boardId,
        boardTitle: access.title,
        authorId: userId,
        authorName,
        content: parsed.data.content,
        alreadyNotified: notified,
      })

      res.status(201).json({
        reply: {
          ...inserted.rows[0],
          author: {
            id: userId,
            name: authorName,
            email: u?.email || '',
          },
        },
      })
    } catch (err) {
      console.error('Create reply error:', err)
      res.status(500).json({ message: 'Unable to post reply.' })
    }
  }
)

// DELETE /api/boards/:boardId/comments/:commentId — Author or Workspace Owner
router.delete(
  '/:boardId/comments/:commentId',
  async (req: AuthRequest, res: Response) => {
    const boardId = parseId(String(req.params.boardId))
    const commentId = parseId(String(req.params.commentId))
    if (!boardId || !commentId) {
      res.status(400).json({ message: 'Invalid board or comment ID.' })
      return
    }

    const userId = req.user!.userId
    try {
      const access = await getBoardAccess(boardId, userId)
      if (!access || !access.role) {
        res.status(403).json({ message: 'Access denied.' })
        return
      }

      const cRes = await db.query(
        `SELECT id, author_id FROM comments WHERE id = $1 AND board_id = $2`,
        [commentId, boardId]
      )
      if (!cRes.rowCount || cRes.rowCount === 0) {
        res.status(404).json({ message: 'Comment not found.' })
        return
      }

      if (
        Number(cRes.rows[0].author_id) !== userId &&
        access.role !== 'owner'
      ) {
        res.status(403).json({
          message: 'Only the comment author or workspace owner can delete it.',
        })
        return
      }

      await db.query(`DELETE FROM comments WHERE id = $1`, [commentId])
      res.json({ message: 'Comment deleted.' })
    } catch (err) {
      console.error('Delete comment error:', err)
      res.status(500).json({ message: 'Unable to delete comment.' })
    }
  }
)

export default router
