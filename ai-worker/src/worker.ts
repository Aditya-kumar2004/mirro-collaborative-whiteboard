import { Job, Worker } from 'bullmq'
import Redis from 'ioredis'
import { config } from './config'
import {
  pool,
  processClusterJob,
  processDiagramJob,
  processSummarizeJob,
} from './processors'

interface AiJobPayload {
  aiJobId: number
  boardId: number
  userId: number
  jobType: 'cluster' | 'diagram' | 'summarize'
  inputMeta: {
    prompt?: string
    note_ids?: string[]
  }
}

const connection = new Redis(config.redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: true,
})

connection.on('ready', () => {
  console.log(`🟥 [ai-worker] Redis connected (${config.llmProvider} / ${config.llmModel})`)
})

async function updateJobRow(
  aiJobId: number,
  fields: {
    status?: string
    progress?: number
    result_meta?: unknown
    error_message?: string | null
    started?: boolean
    completed?: boolean
  }
) {
  const sets: string[] = []
  const vals: unknown[] = []
  let idx = 1

  if (fields.status !== undefined) {
    sets.push(`status = $${idx++}`)
    vals.push(fields.status)
  }
  if (fields.progress !== undefined) {
    sets.push(`progress = $${idx++}`)
    vals.push(fields.progress)
  }
  if (fields.result_meta !== undefined) {
    sets.push(`result_meta = $${idx++}::jsonb`)
    vals.push(JSON.stringify(fields.result_meta))
  }
  if (fields.error_message !== undefined) {
    sets.push(`error_message = $${idx++}`)
    vals.push(fields.error_message)
  }
  if (fields.started) sets.push(`started_at = NOW()`)
  if (fields.completed) sets.push(`completed_at = NOW()`)

  if (sets.length === 0) return
  vals.push(aiJobId)
  await pool.query(
    `UPDATE ai_jobs SET ${sets.join(', ')} WHERE id = $${idx}`,
    vals
  )
}

async function isCancelled(aiJobId: number): Promise<boolean> {
  const res = await pool.query(`SELECT status FROM ai_jobs WHERE id = $1`, [
    aiJobId,
  ])
  return res.rows[0]?.status === 'cancelled'
}

const worker = new Worker<AiJobPayload>(
  config.queueName,
  async (job: Job<AiJobPayload>) => {
    const { aiJobId, boardId, jobType, inputMeta } = job.data

    if (await isCancelled(aiJobId)) {
      console.log(`⏭️  [ai-job:${aiJobId}] skipped (cancelled)`)
      return { cancelled: true }
    }

    // Re-verify board still exists before executing
    const bCheck = await pool.query(`SELECT id FROM boards WHERE id = $1`, [
      boardId,
    ])
    if (!bCheck.rowCount || bCheck.rowCount === 0) {
      await updateJobRow(aiJobId, {
        status: 'failed',
        error_message: 'Board no longer exists.',
        completed: true,
      })
      return { failed: true }
    }

    await updateJobRow(aiJobId, {
      status: 'processing',
      progress: 15,
      started: true,
      error_message: null,
    })
    await job.updateProgress(15)

    try {
      let result: unknown
      if (jobType === 'cluster') {
        await updateJobRow(aiJobId, { progress: 45 })
        result = await processClusterJob(boardId, inputMeta)
      } else if (jobType === 'diagram') {
        await updateJobRow(aiJobId, { progress: 45 })
        result = await processDiagramJob(inputMeta)
      } else {
        await updateJobRow(aiJobId, { progress: 45 })
        result = await processSummarizeJob(boardId)
      }

      if (await isCancelled(aiJobId)) {
        return { cancelled: true }
      }

      await updateJobRow(aiJobId, {
        status: 'completed',
        progress: 100,
        result_meta: result,
        completed: true,
      })
      await job.updateProgress(100)
      console.log(`✨ [ai-job:${aiJobId}] completed (${jobType} • board ${boardId})`)
      return result
    } catch (err) {
      const msg = (err as Error).message || 'AI job failed.'
      const isFinalAttempt = job.attemptsMade + 1 >= (job.opts.attempts || 1)
      await updateJobRow(aiJobId, {
        status: isFinalAttempt ? 'failed' : 'pending',
        error_message: msg,
        completed: isFinalAttempt,
      })
      throw err
    }
  },
  {
    connection,
    concurrency: 3,
  }
)

worker.on('failed', (job, err) => {
  console.warn(`⚠️ [ai-job:${job?.data?.aiJobId}] failed: ${err.message}`)
})

console.log(`🤖 Mirro AI Worker listening on queue "${config.queueName}"`)

async function shutdown() {
  console.log('Shutting down Mirro AI Worker...')
  await worker.close()
  await connection.quit()
  await pool.end()
  process.exit(0)
}

process.on('SIGINT', () => void shutdown())
process.on('SIGTERM', () => void shutdown())
