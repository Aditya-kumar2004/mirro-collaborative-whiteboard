import { NextFunction, Request, Response } from 'express'
import { AuthRequest } from './auth'

interface Bucket {
  timestamps: number[]
}

export function createRateLimiter(options: {
  windowMs: number
  max: number
  message?: string
  keyFn?: (req: Request) => string
}) {
  const {
    windowMs,
    max,
    message = 'Too many requests. Please try again later.',
    keyFn = (req) => {
      const authReq = req as AuthRequest
      return authReq.user?.userId
        ? `user:${authReq.user.userId}`
        : `ip:${req.ip || req.socket.remoteAddress || 'unknown'}`
    },
  } = options

  const buckets = new Map<string, Bucket>()

  // Periodically prune stale entries so memory stays bounded
  const cleanup = setInterval(() => {
    const cutoff = Date.now() - windowMs
    for (const [key, bucket] of buckets.entries()) {
      bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff)
      if (bucket.timestamps.length === 0) buckets.delete(key)
    }
  }, Math.max(windowMs, 60_000))
  cleanup.unref()

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now()
    const cutoff = now - windowMs
    const key = keyFn(req)

    const existing = buckets.get(key) || { timestamps: [] }
    existing.timestamps = existing.timestamps.filter((t) => t > cutoff)

    if (existing.timestamps.length >= max) {
      const oldest = existing.timestamps[0]
      const retryAfterSec = Math.max(
        1,
        Math.ceil((oldest + windowMs - now) / 1000)
      )
      res.setHeader('Retry-After', String(retryAfterSec))
      res.status(429).json({ message })
      return
    }

    existing.timestamps.push(now)
    buckets.set(key, existing)
    next()
  }
}
