import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { db } from '../db'
import { sendSubscribeWelcomeEmail } from '../utils/email'

const router = Router()

const subscribeSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
})

// POST /api/subscribe — save a newsletter subscriber
router.post('/', async (req: Request, res: Response) => {
  const parsed = subscribeSchema.safeParse(req.body)

  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message || 'Invalid email address.',
    })
    return
  }

  const email = parsed.data.email.toLowerCase()

  try {
    const existing = await db.query(
      'SELECT id FROM subscribers WHERE email = $1',
      [email]
    )

    if (existing.rowCount && existing.rowCount > 0) {
      res.status(409).json({
        message: 'This email is already subscribed.',
      })
      return
    }

    const result = await db.query(
      'INSERT INTO subscribers (email) VALUES ($1) RETURNING id, email, created_at',
      [email]
    )

    // Send greeting welcome email (non-blocking if SMTP has a hiccup)
    sendSubscribeWelcomeEmail(email).catch((emailErr) => {
      console.error('Subscribe welcome email error:', emailErr)
    })

    res.status(201).json({
      message: 'Thanks! You are subscribed to Mirro updates.',
      subscriber: result.rows[0],
    })
  } catch (err) {
    console.error('Subscribe error:', err)
    res.status(500).json({
      message: 'Something went wrong while saving your subscription.',
    })
  }
})

// GET /api/subscribe — quick check to see saved count (useful while testing)
router.get('/', async (_req: Request, res: Response) => {
  try {
    const result = await db.query(
      'SELECT COUNT(*)::int AS total FROM subscribers'
    )
    res.json({ total: result.rows[0].total })
  } catch (err) {
    console.error('Fetch subscribers error:', err)
    res.status(500).json({ message: 'Unable to fetch subscriber count.' })
  }
})

export default router
