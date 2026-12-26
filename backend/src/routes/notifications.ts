import { Router, Response } from 'express'
import { db } from '../db'
import { AuthRequest, requireAuth } from '../middleware/auth'

export type NotificationType =
  | 'invite'
  | 'mention'
  | 'comment'
  | 'reply'
  | 'update'
  | 'system'

export async function createNotification(params: {
  userId: number
  type: NotificationType
  title: string
  message: string
  link?: string
}) {
  try {
    await db.query(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        params.userId,
        params.type,
        params.title.slice(0, 160),
        params.message,
        params.link || null,
      ]
    )
  } catch (err) {
    console.warn('Create notification failed:', (err as Error).message)
  }
}

const router = Router()
router.use(requireAuth)

// GET /api/notifications — fetch authenticated user's notifications
router.get('/', async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId
  try {
    const result = await db.query(
      `SELECT id, type, title, message, link, is_read, created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 100`,
      [userId]
    )
    const unreadCount = result.rows.filter((r) => !r.is_read).length
    res.json({
      notifications: result.rows,
      unread_count: unreadCount,
    })
  } catch (err) {
    console.error('List notifications error:', err)
    res.status(500).json({ message: 'Unable to load notifications.' })
  }
})

// PATCH /api/notifications/:id/read — mark single notification as read
router.patch('/:id/read', async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ message: 'Invalid notification ID.' })
    return
  }

  try {
    const result = await db.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE id = $1 AND user_id = $2
       RETURNING id, is_read`,
      [id, req.user!.userId]
    )
    if (!result.rowCount || result.rowCount === 0) {
      res.status(404).json({ message: 'Notification not found.' })
      return
    }
    res.json({ notification: result.rows[0] })
  } catch (err) {
    console.error('Mark notification read error:', err)
    res.status(500).json({ message: 'Unable to update notification.' })
  }
})

// POST /api/notifications/read-all — mark all notifications as read for current user
router.post('/read-all', async (req: AuthRequest, res: Response) => {
  try {
    await db.query(
      `UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE`,
      [req.user!.userId]
    )
    res.json({ message: 'All notifications marked as read.' })
  } catch (err) {
    console.error('Mark all notifications read error:', err)
    res.status(500).json({ message: 'Unable to mark notifications read.' })
  }
})

export default router
