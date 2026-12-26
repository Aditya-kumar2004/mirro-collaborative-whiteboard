import { Router, Response } from 'express'
import { z } from 'zod'
import { db } from '../db'
import { AuthRequest, requireAuth } from '../middleware/auth'

const router = Router()
router.use(requireAuth)

const tutorialIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9_-]+$/i, 'Invalid tutorial ID.')

const updateOnboardingSchema = z.object({
  current_step: z.number().int().min(0).max(50).default(0),
  completed: z.boolean().default(false),
  skipped: z.boolean().default(false),
})

// GET /api/onboarding — fetch all tutorial progress for the authenticated user
router.get('/', async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId
  try {
    const result = await db.query(
      `SELECT user_id, tutorial_id, current_step, completed, skipped, updated_at
       FROM user_onboarding
       WHERE user_id = $1
       ORDER BY tutorial_id ASC`,
      [userId]
    )
    res.json({ tutorials: result.rows })
  } catch (err) {
    console.error('Get onboarding error:', err)
    res.status(500).json({ message: 'Unable to load onboarding progress.' })
  }
})

// POST /api/onboarding/reset-all — reset all tutorials for the authenticated user
router.post('/reset-all', async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId
  try {
    await db.query(`DELETE FROM user_onboarding WHERE user_id = $1`, [userId])
    res.json({ message: 'All tutorials have been reset.' })
  } catch (err) {
    console.error('Reset all onboarding error:', err)
    res.status(500).json({ message: 'Unable to reset tutorials.' })
  }
})

// GET /api/onboarding/:tutorialId — fetch single tutorial progress
router.get('/:tutorialId', async (req: AuthRequest, res: Response) => {
  const idParsed = tutorialIdSchema.safeParse(req.params.tutorialId)
  if (!idParsed.success) {
    res.status(400).json({ message: 'Invalid tutorial ID.' })
    return
  }

  const userId = req.user!.userId
  const tutorialId = idParsed.data.toLowerCase()
  try {
    const result = await db.query(
      `SELECT user_id, tutorial_id, current_step, completed, skipped, updated_at
       FROM user_onboarding
       WHERE user_id = $1 AND tutorial_id = $2`,
      [userId, tutorialId]
    )
    if (!result.rowCount || result.rowCount === 0) {
      res.json({
        tutorial: {
          user_id: userId,
          tutorial_id: tutorialId,
          current_step: 0,
          completed: false,
          skipped: false,
          updated_at: null,
        },
      })
      return
    }
    res.json({ tutorial: result.rows[0] })
  } catch (err) {
    console.error('Get tutorial progress error:', err)
    res.status(500).json({ message: 'Unable to load tutorial progress.' })
  }
})

// PUT /api/onboarding/:tutorialId — save/update tutorial progress
router.put('/:tutorialId', async (req: AuthRequest, res: Response) => {
  const idParsed = tutorialIdSchema.safeParse(req.params.tutorialId)
  if (!idParsed.success) {
    res.status(400).json({ message: 'Invalid tutorial ID.' })
    return
  }

  const bodyParsed = updateOnboardingSchema.safeParse(req.body)
  if (!bodyParsed.success) {
    res.status(400).json({
      message: bodyParsed.error.issues[0]?.message || 'Invalid tutorial state.',
    })
    return
  }

  const userId = req.user!.userId
  const tutorialId = idParsed.data.toLowerCase()
  const { current_step, completed, skipped } = bodyParsed.data

  try {
    const result = await db.query(
      `INSERT INTO user_onboarding (user_id, tutorial_id, current_step, completed, skipped, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (user_id, tutorial_id)
       DO UPDATE SET
         current_step = EXCLUDED.current_step,
         completed = EXCLUDED.completed,
         skipped = EXCLUDED.skipped,
         updated_at = NOW()
       RETURNING user_id, tutorial_id, current_step, completed, skipped, updated_at`,
      [userId, tutorialId, current_step, completed, skipped]
    )
    res.json({ tutorial: result.rows[0] })
  } catch (err) {
    console.error('Update onboarding error:', err)
    res.status(500).json({ message: 'Unable to save tutorial progress.' })
  }
})

// POST /api/onboarding/:tutorialId/reset — restart a single tutorial
router.post('/:tutorialId/reset', async (req: AuthRequest, res: Response) => {
  const idParsed = tutorialIdSchema.safeParse(req.params.tutorialId)
  if (!idParsed.success) {
    res.status(400).json({ message: 'Invalid tutorial ID.' })
    return
  }

  const userId = req.user!.userId
  const tutorialId = idParsed.data.toLowerCase()

  try {
    const result = await db.query(
      `INSERT INTO user_onboarding (user_id, tutorial_id, current_step, completed, skipped, updated_at)
       VALUES ($1, $2, 0, FALSE, FALSE, NOW())
       ON CONFLICT (user_id, tutorial_id)
       DO UPDATE SET
         current_step = 0,
         completed = FALSE,
         skipped = FALSE,
         updated_at = NOW()
       RETURNING user_id, tutorial_id, current_step, completed, skipped, updated_at`,
      [userId, tutorialId]
    )
    res.json({
      message: 'Tutorial restarted.',
      tutorial: result.rows[0],
    })
  } catch (err) {
    console.error('Reset onboarding error:', err)
    res.status(500).json({ message: 'Unable to restart tutorial.' })
  }
})

export default router
