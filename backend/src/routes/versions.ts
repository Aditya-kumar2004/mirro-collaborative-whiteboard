import { Router, Response } from 'express'
import { z } from 'zod'
import * as Y from 'yjs'
import Redis from 'ioredis'
import { db } from '../db'
import { AuthRequest, requireAuth } from '../middleware/auth'

const router = Router()
router.use(requireAuth)

// Optional Redis publisher so restored versions sync immediately to live clients
let redisPub: Redis | null = null
function getRedisPublisher(): Redis | null {
  if (redisPub) return redisPub
  const url = process.env.REDIS_URL || 'redis://127.0.0.1:6379'
  try {
    redisPub = new Redis(url, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      retryStrategy: (times) => Math.min(times * 500, 5000),
    })
    redisPub.on('error', () => {
      // Gracefully tolerate Redis offline during API calls
    })
    return redisPub
  } catch {
    return null
  }
}

const createVersionSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, 'Snapshot label is required.')
    .max(120, 'Snapshot label must be 120 characters or less.')
    .optional(),
})

function parseId(raw: string): number | null {
  const num = Number(raw)
  if (!Number.isInteger(num) || num <= 0) return null
  return num
}

async function getBoardAccess(
  boardId: number,
  userId: number
): Promise<{ workspaceId: number; role: string | null } | null> {
  const res = await db.query(
    `SELECT b.workspace_id, wm.role
     FROM boards b
     LEFT JOIN workspace_members wm
       ON wm.workspace_id = b.workspace_id AND wm.user_id = $2
     WHERE b.id = $1`,
    [boardId, userId]
  )
  if (!res.rowCount || res.rowCount === 0) return null
  return {
    workspaceId: Number(res.rows[0].workspace_id),
    role: res.rows[0].role || null,
  }
}

// Helper: reconstruct current authoritative Y.Doc inside a DB client transaction
async function reconstructBoardDoc(
  client: import('pg').PoolClient,
  boardId: number
): Promise<{ doc: Y.Doc; latestSeq: number; nextVersion: number }> {
  const doc = new Y.Doc()

  const snapRes = await client.query(
    `SELECT snapshot_data, last_seq, version_number
     FROM board_snapshots
     WHERE board_id = $1
     ORDER BY version_number DESC
     LIMIT 1`,
    [boardId]
  )

  let lastSeq = 0
  let nextVersion = 1
  if (snapRes.rowCount && snapRes.rowCount > 0) {
    const row = snapRes.rows[0]
    const bytes = new Uint8Array(row.snapshot_data as Buffer)
    if (bytes.byteLength > 0) Y.applyUpdate(doc, bytes)
    lastSeq = Number(row.last_seq)
    nextVersion = Number(row.version_number) + 1
  }

  const updRes = await client.query(
    `SELECT seq, update_data
     FROM board_updates
     WHERE board_id = $1 AND seq > $2
     ORDER BY seq ASC`,
    [boardId, lastSeq]
  )

  for (const row of updRes.rows) {
    const bytes = new Uint8Array(row.update_data as Buffer)
    if (bytes.byteLength > 0) Y.applyUpdate(doc, bytes)
    lastSeq = Number(row.seq)
  }

  return { doc, latestSeq: lastSeq, nextVersion }
}

// GET /api/boards/:boardId/versions — paginated version history (any workspace member)
router.get('/:boardId/versions', async (req: AuthRequest, res: Response) => {
  const boardId = parseId(String(req.params.boardId))
  if (!boardId) {
    res.status(400).json({ message: 'Invalid board ID.' })
    return
  }

  const rawPage = Number(req.query.page)
  const rawLimit = Number(req.query.limit)
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1
  const limit =
    Number.isInteger(rawLimit) && rawLimit > 0 && rawLimit <= 100
      ? rawLimit
      : 25
  const offset = (page - 1) * limit

  try {
    const access = await getBoardAccess(boardId, req.user!.userId)
    if (!access) {
      res.status(404).json({ message: 'Board not found.' })
      return
    }
    if (!access.role) {
      res.status(403).json({
        message: 'You do not have permission to view this board.',
      })
      return
    }

    const [countRes, result] = await Promise.all([
      db.query(
        `SELECT COUNT(*)::int AS total FROM board_snapshots WHERE board_id = $1`,
        [boardId]
      ),
      db.query(
        `SELECT
           s.id,
           s.board_id,
           s.version_number,
           s.label,
           s.last_seq,
           s.object_count,
           s.restored_from_id,
           s.created_at,
           u.id AS created_by_id,
           u.first_name AS created_by_first_name,
           u.last_name AS created_by_last_name,
           u.email AS created_by_email
         FROM board_snapshots s
         LEFT JOIN users u ON u.id = s.created_by
         WHERE s.board_id = $1
         ORDER BY s.version_number DESC
         LIMIT $2 OFFSET $3`,
        [boardId, limit, offset]
      ),
    ])

    const total = Number(countRes.rows[0]?.total || 0)
    const totalPages = Math.max(1, Math.ceil(total / limit))

    res.json({
      versions: result.rows.map((r) => ({
        id: r.id,
        board_id: r.board_id,
        version_number: r.version_number,
        label: r.label,
        last_seq: Number(r.last_seq),
        object_count: r.object_count,
        restored_from_id: r.restored_from_id,
        created_at: r.created_at,
        created_by: r.created_by_id
          ? {
              id: r.created_by_id,
              name:
                `${r.created_by_first_name || ''} ${r.created_by_last_name || ''}`.trim() ||
                r.created_by_email,
              email: r.created_by_email,
            }
          : null,
      })),
      pagination: { page, limit, total, totalPages },
    })
  } catch (err) {
    console.error('List versions error:', err)
    res.status(500).json({ message: 'Unable to load version history.' })
  }
})

// GET /api/boards/:boardId/versions/:versionId — view single version metadata
router.get(
  '/:boardId/versions/:versionId',
  async (req: AuthRequest, res: Response) => {
    const boardId = parseId(String(req.params.boardId))
    const versionId = parseId(String(req.params.versionId))
    if (!boardId || !versionId) {
      res.status(400).json({ message: 'Invalid board or version ID.' })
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
        `SELECT
           s.id,
           s.board_id,
           s.version_number,
           s.label,
           s.last_seq,
           s.object_count,
           s.restored_from_id,
           s.created_at,
           u.first_name AS created_by_first_name,
           u.last_name AS created_by_last_name,
           u.email AS created_by_email
         FROM board_snapshots s
         LEFT JOIN users u ON u.id = s.created_by
         WHERE s.id = $1 AND s.board_id = $2`,
        [versionId, boardId]
      )
      if (!result.rowCount || result.rowCount === 0) {
        res.status(404).json({ message: 'Version not found.' })
        return
      }

      res.json({ version: result.rows[0] })
    } catch (err) {
      console.error('Get version error:', err)
      res.status(500).json({ message: 'Unable to load version metadata.' })
    }
  }
)

// POST /api/boards/:boardId/versions — save manual snapshot checkpoint (Owner or Editor)
router.post('/:boardId/versions', async (req: AuthRequest, res: Response) => {
  const boardId = parseId(String(req.params.boardId))
  if (!boardId) {
    res.status(400).json({ message: 'Invalid board ID.' })
    return
  }

  const parsed = createVersionSchema.safeParse(req.body || {})
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message || 'Invalid snapshot label.',
    })
    return
  }

  const userId = req.user!.userId
  const client = await db.connect()
  try {
    const access = await getBoardAccess(boardId, userId)
    if (!access) {
      res.status(404).json({ message: 'Board not found.' })
      return
    }
    if (access.role !== 'owner' && access.role !== 'editor') {
      res.status(403).json({
        message: 'Only owners and editors can save snapshots.',
      })
      return
    }

    await client.query('BEGIN')
    await client.query(`SELECT pg_advisory_xact_lock($1)`, [boardId])
    await client.query(
      `INSERT INTO board_sync_state (board_id, latest_seq, last_compacted_seq)
       VALUES ($1, 0, 0)
       ON CONFLICT (board_id) DO NOTHING`,
      [boardId]
    )

    const { doc, latestSeq, nextVersion } = await reconstructBoardDoc(
      client,
      boardId
    )
    const fullState = Y.encodeStateAsUpdate(doc)
    const objectCount = doc.getMap('objects').size
    doc.destroy()

    const label = parsed.data.label || `Manual checkpoint (v${nextVersion})`
    const inserted = await client.query(
      `INSERT INTO board_snapshots
         (board_id, snapshot_data, last_seq, version_number, label, created_by, object_count)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, board_id, version_number, label, last_seq, object_count, created_at`,
      [
        boardId,
        Buffer.from(fullState),
        latestSeq,
        nextVersion,
        label,
        userId,
        objectCount,
      ]
    )

    await client.query(
      `UPDATE board_sync_state SET last_compacted_seq = $2, updated_at = NOW() WHERE board_id = $1`,
      [boardId, latestSeq]
    )

    await client.query('COMMIT')
    res.status(201).json({
      message: 'Snapshot saved.',
      version: inserted.rows[0],
    })
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    console.error('Create snapshot error:', err)
    res.status(500).json({ message: 'Unable to save snapshot.' })
  } finally {
    client.release()
  }
})

// POST /api/boards/:boardId/versions/:versionId/restore — Owner ONLY, non-destructive
router.post(
  '/:boardId/versions/:versionId/restore',
  async (req: AuthRequest, res: Response) => {
    const boardId = parseId(String(req.params.boardId))
    const versionId = parseId(String(req.params.versionId))
    if (!boardId || !versionId) {
      res.status(400).json({ message: 'Invalid board or version ID.' })
      return
    }

    const userId = req.user!.userId
    const client = await db.connect()
    try {
      const access = await getBoardAccess(boardId, userId)
      if (!access) {
        res.status(404).json({ message: 'Board not found.' })
        return
      }
      // Strict RBAC: ONLY Owner can restore versions
      if (access.role !== 'owner') {
        res.status(403).json({
          message: 'Only the workspace owner can restore previous versions.',
        })
        return
      }

      await client.query('BEGIN')
      // Serialize concurrent restores/compactions on this board
      await client.query(`SELECT pg_advisory_xact_lock($1)`, [boardId])
      await client.query(
        `INSERT INTO board_sync_state (board_id, latest_seq, last_compacted_seq)
         VALUES ($1, 0, 0)
         ON CONFLICT (board_id) DO NOTHING`,
        [boardId]
      )
      await client.query(
        `SELECT latest_seq FROM board_sync_state WHERE board_id = $1 FOR UPDATE`,
        [boardId]
      )

      const targetRes = await client.query(
        `SELECT id, version_number, snapshot_data, label
         FROM board_snapshots
         WHERE id = $1 AND board_id = $2`,
        [versionId, boardId]
      )
      if (!targetRes.rowCount || targetRes.rowCount === 0) {
        await client.query('ROLLBACK')
        res.status(404).json({ message: 'Version not found.' })
        return
      }
      const targetRow = targetRes.rows[0]

      const { doc: currentDoc, latestSeq, nextVersion } =
        await reconstructBoardDoc(client, boardId)
      const targetDoc = new Y.Doc()
      const targetBytes = new Uint8Array(targetRow.snapshot_data as Buffer)
      if (targetBytes.byteLength > 0) Y.applyUpdate(targetDoc, targetBytes)

      // Compute exact diff update so connected Yjs peers converge cleanly without deleting history
      const beforeVec = Y.encodeStateVector(currentDoc)
      const curMap = currentDoc.getMap('objects')
      const tgtMap = targetDoc.getMap('objects')

      currentDoc.transact(() => {
        for (const key of Array.from(curMap.keys())) {
          if (!tgtMap.has(key)) curMap.delete(key)
        }
        tgtMap.forEach((value, key) => {
          curMap.set(key, value)
        })
      })

      const restoreDiff = Y.encodeStateAsUpdate(currentDoc, beforeVec)
      const fullRestoredState = Y.encodeStateAsUpdate(currentDoc)
      const restoredObjectCount = curMap.size
      const nextSeq = latestSeq + 1

      currentDoc.destroy()
      targetDoc.destroy()

      // Append restore diff as next incremental update
      await client.query(
        `INSERT INTO board_updates (board_id, seq, update_data, created_by)
         VALUES ($1, $2, $3, $4)`,
        [boardId, nextSeq, Buffer.from(restoreDiff), userId]
      )

      // Save NEW snapshot preserving all prior history
      const newSnap = await client.query(
        `INSERT INTO board_snapshots
           (board_id, snapshot_data, last_seq, version_number, label, created_by, restored_from_id, object_count)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id, board_id, version_number, label, last_seq, object_count, restored_from_id, created_at`,
        [
          boardId,
          Buffer.from(fullRestoredState),
          nextSeq,
          nextVersion,
          `Restored from v${targetRow.version_number}`,
          userId,
          targetRow.id,
          restoredObjectCount,
        ]
      )

      await client.query(
        `UPDATE board_sync_state
         SET latest_seq = $2, last_compacted_seq = $2, updated_at = NOW()
         WHERE board_id = $1`,
        [boardId, nextSeq]
      )

      await client.query('COMMIT')

      // Broadcast restore diff live to connected realtime peers via Redis Pub/Sub
      const pub = getRedisPublisher()
      if (pub) {
        const msg = JSON.stringify({
          origin: 'backend-restore',
          kind: 'update',
          data: Buffer.from(restoreDiff).toString('base64'),
        })
        pub.publish(`mirro:board:${boardId}`, msg).catch(() => {})
      }

      res.json({
        message: `Restored to v${targetRow.version_number} as new version v${nextVersion}.`,
        version: newSnap.rows[0],
      })
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {})
      console.error('Restore version error:', err)
      res.status(500).json({ message: 'Unable to restore version.' })
    } finally {
      client.release()
    }
  }
)

export default router
