import crypto from 'crypto'
import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { db } from '../db'
import { sendAccountWelcomeEmail, sendOtpEmail } from '../utils/email'
import { createCaptcha, verifyCaptcha } from '../utils/captcha'
import { AuthRequest, requireAuth } from '../middleware/auth'

const router = Router()

const OTP_MAX_ATTEMPTS = 3
const OTP_EXPIRY_MINUTES = 10

const registerSchema = z.object({
  first_name: z.string().trim().min(1, 'First name is required.'),
  last_name: z.string().trim().min(1, 'Last name is required.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .regex(/[a-zA-Z]/, 'Password must include a letter.')
    .regex(/\d/, 'Password must include a number.'),
})

const otpSchema = z.object({
  email: z.string().trim().email('Valid email is required.'),
  otp: z.string().trim().length(6, 'OTP must be 6 digits.'),
})

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
  remember: z.boolean().optional(),
  captchaId: z.string().min(1, 'Captcha is required.'),
  captchaText: z.string().min(1, 'Please enter the captcha code.'),
})

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  captchaId: z.string().min(1, 'Captcha is required.'),
  captchaText: z.string().min(1, 'Please enter the captcha code.'),
})

const resetPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required.'),
  otp: z.string().trim().length(6, 'OTP must be 6 digits.'),
  new_password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .regex(/[a-zA-Z]/, 'Password must include a letter.')
    .regex(/\d/, 'Password must include a number.'),
})

function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000))
}

async function createAndSendOtp(
  userId: number,
  email: string,
  purpose: 'verify_email' | 'reset_password'
) {
  // Invalidate any previous unused OTPs for this email & purpose
  await db.query(
    `UPDATE otp_codes SET used_at = NOW()
     WHERE email = $1 AND purpose = $2 AND used_at IS NULL`,
    [email, purpose]
  )

  const otp = generateSixDigitOtp()
  const codeHash = await bcrypt.hash(otp, 10)
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000)

  await db.query(
    `INSERT INTO otp_codes (user_id, email, code_hash, purpose, expires_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, email, codeHash, purpose, expiresAt]
  )

  // Fire email in the background so API responds instantly
  sendOtpEmail(email, otp, purpose).catch((err) => {
    console.error(`Failed to send ${purpose} OTP email to ${email}:`, err)
  })
}

async function validateOtpAttempt(
  email: string,
  otp: string,
  purpose: 'verify_email' | 'reset_password',
  markUsed: boolean
): Promise<{ ok: boolean; status?: number; message?: string; userId?: number }> {
  const result = await db.query(
    `SELECT id, user_id, code_hash, attempts, expires_at
     FROM otp_codes
     WHERE email = $1 AND purpose = $2 AND used_at IS NULL
     ORDER BY created_at DESC
     LIMIT 1`,
    [email, purpose]
  )

  if (!result.rowCount || result.rowCount === 0) {
    return {
      ok: false,
      status: 400,
      message: 'No active OTP found. Please request a new code.',
    }
  }

  const record = result.rows[0]

  if (new Date(record.expires_at).getTime() <= Date.now()) {
    await db.query('UPDATE otp_codes SET used_at = NOW() WHERE id = $1', [
      record.id,
    ])
    return {
      ok: false,
      status: 400,
      message: 'OTP has expired. Please request a new code.',
    }
  }

  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await db.query('UPDATE otp_codes SET used_at = NOW() WHERE id = $1', [
      record.id,
    ])
    return {
      ok: false,
      status: 429,
      message: 'Maximum 3 OTP attempts reached. Please request a new code.',
    }
  }

  const isMatch = await bcrypt.compare(otp, record.code_hash)

  if (!isMatch) {
    const nextAttempts = record.attempts + 1
    if (nextAttempts >= OTP_MAX_ATTEMPTS) {
      await db.query(
        'UPDATE otp_codes SET attempts = $1, used_at = NOW() WHERE id = $2',
        [nextAttempts, record.id]
      )
      return {
        ok: false,
        status: 429,
        message: 'Too many wrong attempts (3/3). Please request a new OTP.',
      }
    }

    await db.query('UPDATE otp_codes SET attempts = $1 WHERE id = $2', [
      nextAttempts,
      record.id,
    ])
    const remaining = OTP_MAX_ATTEMPTS - nextAttempts
    return {
      ok: false,
      status: 400,
      message: `Invalid OTP. You have ${remaining} attempt${remaining === 1 ? '' : 's'} left.`,
    }
  }

  if (markUsed) {
    await db.query('UPDATE otp_codes SET used_at = NOW() WHERE id = $1', [
      record.id,
    ])
  }

  return { ok: true, userId: record.user_id }
}

// GET /api/auth/captcha — returns a fresh 6-char captcha (0-9, a-z, A-Z)
router.get('/captcha', (_req: Request, res: Response) => {
  res.json(createCaptcha())
})

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message || 'Invalid registration data.',
    })
    return
  }

  const email = parsed.data.email.toLowerCase()

  try {
    const existing = await db.query(
      'SELECT id, is_verified FROM users WHERE email = $1',
      [email]
    )

    if (existing.rowCount && existing.rowCount > 0) {
      if (existing.rows[0].is_verified) {
        res.status(409).json({ message: 'This email is already registered.' })
        return
      }
      // Update unverified user and resend a fresh OTP
      const passwordHash = await bcrypt.hash(parsed.data.password, 10)
      await db.query(
        `UPDATE users SET first_name = $1, last_name = $2, password_hash = $3, updated_at = NOW()
         WHERE id = $4`,
        [
          parsed.data.first_name,
          parsed.data.last_name,
          passwordHash,
          existing.rows[0].id,
        ]
      )
      await createAndSendOtp(existing.rows[0].id, email, 'verify_email')
      res.status(200).json({
        message: 'Verification OTP sent to your email.',
      })
      return
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10)
    const inserted = await db.query(
      `INSERT INTO users (first_name, last_name, email, password_hash, is_verified)
       VALUES ($1, $2, $3, $4, FALSE)
       RETURNING id`,
      [parsed.data.first_name, parsed.data.last_name, email, passwordHash]
    )

    await createAndSendOtp(inserted.rows[0].id, email, 'verify_email')

    res.status(201).json({
      message: 'Account created! Please verify the 6-digit OTP sent to your email.',
    })
  } catch (err) {
    console.error('Register error:', err)
    res.status(500).json({ message: 'Unable to register right now.' })
  }
})

// POST /api/auth/verify-otp
router.post('/verify-otp', async (req: Request, res: Response) => {
  const parsed = otpSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message || 'Invalid OTP input.',
    })
    return
  }

  const email = parsed.data.email.toLowerCase()

  try {
    const check = await validateOtpAttempt(
      email,
      parsed.data.otp,
      'verify_email',
      true
    )

    if (!check.ok) {
      res.status(check.status || 400).json({ message: check.message })
      return
    }

    const updatedUser = await db.query(
      'UPDATE users SET is_verified = TRUE, updated_at = NOW() WHERE email = $1 RETURNING first_name',
      [email]
    )

    const firstName = updatedUser.rows[0]?.first_name || 'there'
    sendAccountWelcomeEmail(email, firstName).catch((emailErr) => {
      console.error('Account welcome email error:', emailErr)
    })

    res.json({ message: 'Email verified successfully! You can now log in.' })
  } catch (err) {
    console.error('Verify OTP error:', err)
    res.status(500).json({ message: 'Unable to verify OTP right now.' })
  }
})

// POST /api/auth/resend-otp
router.post('/resend-otp', async (req: Request, res: Response) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  const purpose =
    req.body?.purpose === 'reset_password' ? 'reset_password' : 'verify_email'

  if (!email) {
    res.status(400).json({ message: 'Email is required.' })
    return
  }

  try {
    const userRes = await db.query('SELECT id FROM users WHERE email = $1', [
      email,
    ])
    if (!userRes.rowCount || userRes.rowCount === 0) {
      res.status(404).json({ message: 'No account found with this email.' })
      return
    }

    await createAndSendOtp(userRes.rows[0].id, email, purpose)
    res.json({ message: 'A new 6-digit OTP has been sent to your email.' })
  } catch (err) {
    console.error('Resend OTP error:', err)
    res.status(500).json({ message: 'Unable to resend OTP right now.' })
  }
})

// POST /api/auth/login (requires captcha + verified email)
router.post('/login', async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message || 'Invalid login details.',
    })
    return
  }

  const captchaCheck = verifyCaptcha(
    parsed.data.captchaId,
    parsed.data.captchaText
  )
  if (!captchaCheck.ok) {
    res.status(400).json({
      message: captchaCheck.message,
      captchaError: true,
    })
    return
  }

  const email = parsed.data.email.toLowerCase()
  const secret = process.env.JWT_SECRET

  if (!secret) {
    res.status(500).json({ message: 'JWT_SECRET is not configured on server.' })
    return
  }

  try {
    const userRes = await db.query(
      `SELECT id, first_name, last_name, email, password_hash, is_verified
       FROM users WHERE email = $1`,
      [email]
    )

    if (!userRes.rowCount || userRes.rowCount === 0) {
      res.status(401).json({ message: 'Invalid email or password.' })
      return
    }

    const user = userRes.rows[0]

    const isPasswordValid = await bcrypt.compare(
      parsed.data.password,
      user.password_hash
    )
    if (!isPasswordValid) {
      res.status(401).json({ message: 'Invalid email or password.' })
      return
    }

    if (!user.is_verified) {
      res.status(403).json({
        message: 'Please verify your email address before logging in.',
      })
      return
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      secret,
      { expiresIn: parsed.data.remember ? '7d' : '1d' }
    )

    res.json({
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
      },
    })
  } catch (err) {
    console.error('Login error:', err)
    res.status(500).json({ message: 'Unable to log in right now.' })
  }
})

// POST /api/auth/forgot-password (requires captcha)
router.post('/forgot-password', async (req: Request, res: Response) => {
  const parsed = forgotPasswordSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message || 'Invalid request.',
    })
    return
  }

  const captchaCheck = verifyCaptcha(
    parsed.data.captchaId,
    parsed.data.captchaText
  )
  if (!captchaCheck.ok) {
    res.status(400).json({
      message: captchaCheck.message,
      captchaError: true,
    })
    return
  }

  const email = parsed.data.email.toLowerCase()

  try {
    const userRes = await db.query('SELECT id FROM users WHERE email = $1', [
      email,
    ])
    if (!userRes.rowCount || userRes.rowCount === 0) {
      res.status(404).json({ message: 'No account found with this email.' })
      return
    }

    await createAndSendOtp(userRes.rows[0].id, email, 'reset_password')
    res.json({ message: 'Verification code sent to your email.' })
  } catch (err) {
    console.error('Forgot password error:', err)
    res.status(500).json({ message: 'Unable to send verification code.' })
  }
})

// POST /api/auth/verify-reset-otp (keeps OTP active for step 3, max 3 attempts)
router.post('/verify-reset-otp', async (req: Request, res: Response) => {
  const parsed = otpSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message || 'Invalid OTP input.',
    })
    return
  }

  const email = parsed.data.email.toLowerCase()

  try {
    const check = await validateOtpAttempt(
      email,
      parsed.data.otp,
      'reset_password',
      false
    )

    if (!check.ok) {
      res.status(check.status || 400).json({ message: check.message })
      return
    }

    res.json({ message: 'OTP verified. You can now set a new password.' })
  } catch (err) {
    console.error('Verify reset OTP error:', err)
    res.status(500).json({ message: 'Unable to verify OTP right now.' })
  }
})

// POST /api/auth/reset-password
router.post('/reset-password', async (req: Request, res: Response) => {
  const parsed = resetPasswordSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message || 'Invalid password input.',
    })
    return
  }

  const email = parsed.data.email.toLowerCase()

  try {
    const check = await validateOtpAttempt(
      email,
      parsed.data.otp,
      'reset_password',
      true
    )

    if (!check.ok) {
      res.status(check.status || 400).json({ message: check.message })
      return
    }

    const passwordHash = await bcrypt.hash(parsed.data.new_password, 10)
    await db.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE email = $2',
      [passwordHash, email]
    )

    res.json({ message: 'Password updated successfully.' })
  } catch (err) {
    console.error('Reset password error:', err)
    res.status(500).json({ message: 'Unable to reset password right now.' })
  }
})

// GET /api/auth/me (protected JWT route)
router.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userRes = await db.query(
      `SELECT id, first_name, last_name, email, is_verified, created_at
       FROM users WHERE id = $1`,
      [req.user?.userId]
    )
    if (!userRes.rowCount || userRes.rowCount === 0) {
      res.status(404).json({ message: 'User not found.' })
      return
    }
    res.json({ user: userRes.rows[0] })
  } catch (err) {
    console.error('Fetch me error:', err)
    res.status(500).json({ message: 'Unable to fetch user profile.' })
  }
})

export default router
