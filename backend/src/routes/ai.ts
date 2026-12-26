import { Router, Response } from 'express'
import { Queue } from 'bullmq'
import Redis from 'ioredis'
import { z } from 'zod'
import { db } from '../db'
import { AuthRequest, requireAuth } from '../middleware/auth'

const router = Router()
router.use(requireAuth)

const QUEUE_NAME = 'mirro-ai-jobs'

let aiQueue: Queue | null = null
let queueRedis: Redis | null = null

function getAiQueue(): Queue {
  if (aiQueue) return aiQueue
  const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379'
  queueRedis = new Redis(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    retryStrategy: (times) => Math.min(times * 500, 5000),
  })
  queueRedis.on('error', () => {
    // Gracefully tolerate Redis disconnects during API startup
  })
  aiQueue = new Queue(QUEUE_NAME, { connection: queueRedis })
  return aiQueue
}

const createAiJobSchema = z.object({
  type: z.enum(['cluster', 'diagram', 'summarize']),
  prompt: z.string().trim().max(1200).optional(),
  note_ids: z.array(z.string().trim().min(1)).max(150).optional(),
})

function parseId(raw: string): number | null {
  const num = Number(raw)
  if (!Number.isInteger(num) || num <= 0) return null
  return num
}

async function getBoardAccess(boardId: number, userId: number) {
  const res = await db.query(
    `SELECT b.id, b.workspace_id, wm.role
     FROM boards b
     LEFT JOIN workspace_members wm
       ON wm.workspace_id = b.workspace_id AND wm.user_id = $2
     WHERE b.id = $1`,
    [boardId, userId]
  )
  if (!res.rowCount || res.rowCount === 0) return null
  return {
    id: Number(res.rows[0].id),
    workspaceId: Number(res.rows[0].workspace_id),
    role: (res.rows[0].role as string | null) || null,
  }
}

// GET /api/boards/ai/summary-stats — real AI action count across user's accessible boards
router.get('/ai/summary-stats', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId
    const result = await db.query(
      `SELECT COUNT(*)::int AS total
       FROM ai_jobs j
       INNER JOIN boards b ON b.id = j.board_id
       INNER JOIN workspace_members wm
         ON wm.workspace_id = b.workspace_id AND wm.user_id = $1`,
      [userId]
    )
    res.json({ total_ai_actions: Number(result.rows[0]?.total || 0) })
  } catch (err) {
    console.error('AI summary stats error:', err)
    res.status(500).json({ message: 'Unable to load AI stats.' })
  }
})

// POST /api/boards/:boardId/ai/jobs — Owner or Editor ONLY
router.post('/:boardId/ai/jobs', async (req: AuthRequest, res: Response) => {
  const boardId = parseId(String(req.params.boardId))
  if (!boardId) {
    res.status(400).json({ message: 'Invalid board ID.' })
    return
  }

  const parsed = createAiJobSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message || 'Invalid AI job payload.',
    })
    return
  }

  const userId = req.user!.userId
  const { type, prompt, note_ids } = parsed.data

  if (type === 'diagram' && (!prompt || prompt.trim().length < 5)) {
    res.status(400).json({
      message: 'Please enter a prompt describing the diagram to generate.',
    })
    return
  }

  try {
    const access = await getBoardAccess(boardId, userId)
    if (!access) {
      res.status(404).json({ message: 'Board not found.' })
      return
    }
    // Strict server-side RBAC: only Owner & Editor may run AI board jobs
    if (access.role !== 'owner' && access.role !== 'editor') {
      res.status(403).json({
        message: 'Only workspace owners and editors can run AI jobs.',
      })
      return
    }

    // Prevent duplicate active job of same type on the same board by the same user
    const activeCheck = await db.query(
      `SELECT id FROM ai_jobs
       WHERE board_id = $1 AND user_id = $2 AND job_type = $3
         AND status IN ('pending', 'processing')
       LIMIT 1`,
      [boardId, userId, type]
    )
    if (activeCheck.rowCount && activeCheck.rowCount > 0) {
      res.status(409).json({
        message: `An active ${type} job is already running for this board.`,
        job_id: activeCheck.rows[0].id,
      })
      return
    }

    const inputMeta = {
      prompt: prompt || undefined,
      note_ids: note_ids || undefined,
    }

    const inserted = await db.query(
      `INSERT INTO ai_jobs (board_id, user_id, job_type, status, progress, input_meta)
       VALUES ($1, $2, $3, 'pending', 0, $4::jsonb)
       RETURNING id, board_id, user_id, job_type, status, progress, input_meta, created_at`,
      [boardId, userId, type, JSON.stringify(inputMeta)]
    )

    const aiJob = inserted.rows[0]
    const bullJobId = `mirro-ai-${aiJob.id}`

    const queue = getAiQueue()
    await queue.add(
      type,
      {
        aiJobId: aiJob.id,
        boardId,
        userId,
        jobType: type,
        inputMeta,
      },
      {
        jobId: bullJobId,
        attempts: 2,
        backoff: { type: 'exponential', delay: 1500 },
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 100 },
      }
    )

    await db.query(`UPDATE ai_jobs SET bull_job_id = $1 WHERE id = $2`, [
      bullJobId,
      aiJob.id,
    ])

    res.status(202).json({
      message: 'AI job queued successfully.',
      job: { ...aiJob, bull_job_id: bullJobId },
    })
  } catch (err) {
    console.error('Enqueue AI job error:', err)
    res.status(500).json({ message: 'Unable to queue AI job right now.' })
  }
})

// GET /api/boards/:boardId/ai/jobs — paginated list of recent jobs (workspace members)
router.get('/:boardId/ai/jobs', async (req: AuthRequest, res: Response) => {
  const boardId = parseId(String(req.params.boardId))
  if (!boardId) {
    res.status(400).json({ message: 'Invalid board ID.' })
    return
  }

  const rawPage = Number(req.query.page)
  const rawLimit = Number(req.query.limit)
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1
  const limit =
    Number.isInteger(rawLimit) && rawLimit > 0 && rawLimit <= 50 ? rawLimit : 20
  const offset = (page - 1) * limit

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

    const [countRes, result] = await Promise.all([
      db.query(`SELECT COUNT(*)::int AS total FROM ai_jobs WHERE board_id = $1`, [
        boardId,
      ]),
      db.query(
        `SELECT id, board_id, user_id, job_type, status, progress, input_meta, result_meta, error_message, created_at, started_at, completed_at
         FROM ai_jobs
         WHERE board_id = $1
         ORDER BY created_at DESC
         LIMIT $2 OFFSET $3`,
        [boardId, limit, offset]
      ),
    ])

    const total = Number(countRes.rows[0]?.total || 0)
    const totalPages = Math.max(1, Math.ceil(total / limit))

    res.json({
      jobs: result.rows,
      pagination: { page, limit, total, totalPages },
    })
  } catch (err) {
    console.error('List AI jobs error:', err)
    res.status(500).json({ message: 'Unable to load AI jobs.' })
  }
})

// GET /api/boards/:boardId/ai/jobs/:jobId — poll single job status/result
router.get(
  '/:boardId/ai/jobs/:jobId',
  async (req: AuthRequest, res: Response) => {
    const boardId = parseId(String(req.params.boardId))
    const jobId = parseId(String(req.params.jobId))
    if (!boardId || !jobId) {
      res.status(400).json({ message: 'Invalid board or job ID.' })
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

      const result = await db.query(
        `SELECT id, board_id, user_id, job_type, status, progress, input_meta, result_meta, error_message, created_at, started_at, completed_at
         FROM ai_jobs
         WHERE id = $1 AND board_id = $2`,
        [jobId, boardId]
      )
      if (!result.rowCount || result.rowCount === 0) {
        res.status(404).json({ message: 'AI job not found.' })
        return
      }

      res.json({ job: result.rows[0] })
    } catch (err) {
      console.error('Get AI job error:', err)
      res.status(500).json({ message: 'Unable to load AI job.' })
    }
  }
)

// POST /api/boards/:boardId/ai/jobs/:jobId/cancel — job creator or workspace Owner
router.post(
  '/:boardId/ai/jobs/:jobId/cancel',
  async (req: AuthRequest, res: Response) => {
    const boardId = parseId(String(req.params.boardId))
    const jobId = parseId(String(req.params.jobId))
    if (!boardId || !jobId) {
      res.status(400).json({ message: 'Invalid board or job ID.' })
      return
    }

    const userId = req.user!.userId
    try {
      const access = await getBoardAccess(boardId, userId)
      if (!access || !access.role) {
        res.status(403).json({ message: 'Access denied.' })
        return
      }

      const jRes = await db.query(
        `SELECT id, user_id, status FROM ai_jobs WHERE id = $1 AND board_id = $2`,
        [jobId, boardId]
      )
      if (!jRes.rowCount || jRes.rowCount === 0) {
        res.status(404).json({ message: 'AI job not found.' })
        return
      }

      const jobRow = jRes.rows[0]
      if (Number(jobRow.user_id) !== userId && access.role !== 'owner') {
        res.status(403).json({
          message: 'Only the job owner or workspace owner can cancel it.',
        })
        return
      }

      if (jobRow.status === 'completed' || jobRow.status === 'failed') {
        res.status(409).json({
          message: `Cannot cancel a job that is already ${jobRow.status}.`,
        })
        return
      }

      await db.query(
        `UPDATE ai_jobs SET status = 'cancelled', completed_at = NOW() WHERE id = $1`,
        [jobId]
      )
      res.json({ message: 'AI job cancelled.' })
    } catch (err) {
      console.error('Cancel AI job error:', err)
      res.status(500).json({ message: 'Unable to cancel AI job.' })
    }
  }
)

// POST /api/boards/:boardId/ai/jobs/:jobId/apply — re-verify Owner/Editor before applying preview
router.post(
  '/:boardId/ai/jobs/:jobId/apply',
  async (req: AuthRequest, res: Response) => {
    const boardId = parseId(String(req.params.boardId))
    const jobId = parseId(String(req.params.jobId))
    if (!boardId || !jobId) {
      res.status(400).json({ message: 'Invalid board or job ID.' })
      return
    }

    const userId = req.user!.userId
    try {
      const access = await getBoardAccess(boardId, userId)
      if (!access) {
        res.status(404).json({ message: 'Board not found.' })
        return
      }
      if (access.role !== 'owner' && access.role !== 'editor') {
        res.status(403).json({
          message: 'Only workspace owners and editors can apply AI changes.',
        })
        return
      }

      const jRes = await db.query(
        `SELECT id, job_type, status, result_meta
         FROM ai_jobs
         WHERE id = $1 AND board_id = $2`,
        [jobId, boardId]
      )
      if (!jRes.rowCount || jRes.rowCount === 0) {
        res.status(404).json({ message: 'AI job not found.' })
        return
      }
      const jobRow = jRes.rows[0]
      if (jobRow.status !== 'completed' || !jobRow.result_meta) {
        res.status(409).json({
          message: 'This AI job has no completed result to apply yet.',
        })
        return
      }

      res.json({
        approved: true,
        job_type: jobRow.job_type,
        result: jobRow.result_meta,
      })
    } catch (err) {
      console.error('Apply AI job error:', err)
      res.status(500).json({ message: 'Unable to apply AI result.' })
    }
  }
)

export default router
