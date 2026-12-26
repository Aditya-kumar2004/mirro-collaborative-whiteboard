import { Router, Response } from 'express'
import { z } from 'zod'
import { db } from '../db'
import { AuthRequest, requireAuth } from '../middleware/auth'

export type NotificationType =
  | 'invite'
  | 'mention'
  | 'comment'
  | 'reply'
  | 'update'
  | 'system'

export interface NotificationPreferences {
  user_id: number
  email_enabled: boolean
  in_app_enabled: boolean
  mentions_enabled: boolean
  workspace_invites_enabled: boolean
  board_updates_enabled: boolean
  created_at?: string | null
  updated_at?: string | null
}

const DEFAULT_PREFS = {
  email_enabled: true,
  in_app_enabled: true,
  mentions_enabled: true,
  workspace_invites_enabled: true,
  board_updates_enabled: true,
}

const updatePreferencesSchema = z
  .object({
    email_enabled: z.boolean().optional(),
    in_app_enabled: z.boolean().optional(),
    mentions_enabled: z.boolean().optional(),
    workspace_invites_enabled: z.boolean().optional(),
    board_updates_enabled: z.boolean().optional(),
  })
  .strict()

export async function getUserNotificationPreferences(
  userId: number
): Promise<NotificationPreferences> {
  const res = await db.query(
    `SELECT user_id, email_enabled, in_app_enabled, mentions_enabled, workspace_invites_enabled, board_updates_enabled, created_at, updated_at
     FROM notification_preferences
     WHERE user_id = $1`,
    [userId]
  )
  if (!res.rowCount || res.rowCount === 0) {
    return {
      user_id: userId,
      ...DEFAULT_PREFS,
      created_at: null,
      updated_at: null,
    }
  }
  return res.rows[0] as NotificationPreferences
}

export async function shouldSendNotificationEmail(
  userId: number,
  category: 'invite' | 'mention' | 'update'
): Promise<boolean> {
  try {
    const prefs = await getUserNotificationPreferences(userId)
    if (!prefs.email_enabled) return false
    if (category === 'invite') return prefs.workspace_invites_enabled
    if (category === 'mention') return prefs.mentions_enabled
    if (category === 'update') return prefs.board_updates_enabled
    return true
  } catch {
    return true
  }
}

export async function createNotification(params: {
  userId: number
  type: NotificationType
  title: string
  message: string
  link?: string
}): Promise<{ created: boolean; reason?: string }> {
  try {
    // Enforce user's PostgreSQL notification preferences before creating in-app notifications
    const prefs = await getUserNotificationPreferences(params.userId)
    if (!prefs.in_app_enabled && params.type !== 'system') {
      return { created: false, reason: 'in_app_disabled' }
    }
    if (
      (params.type === 'mention' ||
        params.type === 'comment' ||
        params.type === 'reply') &&
      !prefs.mentions_enabled
    ) {
      return { created: false, reason: 'mentions_disabled' }
    }
    if (params.type === 'invite' && !prefs.workspace_invites_enabled) {
      return { created: false, reason: 'workspace_invites_disabled' }
    }
    if (params.type === 'update' && !prefs.board_updates_enabled) {
      return { created: false, reason: 'board_updates_disabled' }
    }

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
    return { created: true }
  } catch (err) {
    console.warn('Create notification failed:', (err as Error).message)
    return { created: false, reason: 'db_error' }
  }
}

const router = Router()
router.use(requireAuth)

// GET /api/notifications/preferences — fetch authenticated user's preferences
router.get('/preferences', async (req: AuthRequest, res: Response) => {
  try {
    const preferences = await getUserNotificationPreferences(req.user!.userId)
    res.json({ preferences })
  } catch (err) {
    console.error('Get notification preferences error:', err)
    res.status(500).json({ message: 'Unable to load notification preferences.' })
  }
})

// PATCH /api/notifications/preferences — partially update authenticated user's preferences
router.patch('/preferences', async (req: AuthRequest, res: Response) => {
  const parsed = updatePreferencesSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message:
        parsed.error.issues[0]?.message || 'Invalid notification preferences.',
    })
    return
  }

  const userId = req.user!.userId
  try {
    const current = await getUserNotificationPreferences(userId)
    const next = {
      email_enabled: parsed.data.email_enabled ?? current.email_enabled,
      in_app_enabled: parsed.data.in_app_enabled ?? current.in_app_enabled,
      mentions_enabled:
        parsed.data.mentions_enabled ?? current.mentions_enabled,
      workspace_invites_enabled:
        parsed.data.workspace_invites_enabled ??
        current.workspace_invites_enabled,
      board_updates_enabled:
        parsed.data.board_updates_enabled ?? current.board_updates_enabled,
    }

    const result = await db.query(
      `INSERT INTO notification_preferences
         (user_id, email_enabled, in_app_enabled, mentions_enabled, workspace_invites_enabled, board_updates_enabled, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT (user_id)
       DO UPDATE SET
         email_enabled = EXCLUDED.email_enabled,
         in_app_enabled = EXCLUDED.in_app_enabled,
         mentions_enabled = EXCLUDED.mentions_enabled,
         workspace_invites_enabled = EXCLUDED.workspace_invites_enabled,
         board_updates_enabled = EXCLUDED.board_updates_enabled,
         updated_at = NOW()
       RETURNING user_id, email_enabled, in_app_enabled, mentions_enabled, workspace_invites_enabled, board_updates_enabled, created_at, updated_at`,
      [
        userId,
        next.email_enabled,
        next.in_app_enabled,
        next.mentions_enabled,
        next.workspace_invites_enabled,
        next.board_updates_enabled,
      ]
    )

    res.json({
      message: 'Notification preferences saved.',
      preferences: result.rows[0],
    })
  } catch (err) {
    console.error('Update notification preferences error:', err)
    res.status(500).json({ message: 'Unable to save notification preferences.' })
  }
})

// GET /api/notifications — fetch paginated notifications for authenticated user
router.get('/', async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId
  const rawPage = Number(req.query.page)
  const rawLimit = Number(req.query.limit)
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1
  const limit =
    Number.isInteger(rawLimit) && rawLimit > 0 && rawLimit <= 100
      ? rawLimit
      : 50
  const offset = (page - 1) * limit

  try {
    const [countRes, unreadRes, result] = await Promise.all([
      db.query(
        `SELECT COUNT(*)::int AS total FROM notifications WHERE user_id = $1`,
        [userId]
      ),
      db.query(
        `SELECT COUNT(*)::int AS unread FROM notifications WHERE user_id = $1 AND is_read = FALSE`,
        [userId]
      ),
      db.query(
        `SELECT id, type, title, message, link, is_read, created_at
         FROM notifications
         WHERE user_id = $1
         ORDER BY created_at DESC
         LIMIT $2 OFFSET $3`,
        [userId, limit, offset]
      ),
    ])

    const total = Number(countRes.rows[0]?.total || 0)
    const totalPages = Math.max(1, Math.ceil(total / limit))
    const unreadCount = Number(unreadRes.rows[0]?.unread || 0)

    res.json({
      notifications: result.rows,
      unread_count: unreadCount,
      pagination: { page, limit, total, totalPages },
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
