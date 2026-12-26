import * as Y from 'yjs'
import { pool } from './auth'

export const COMPACT_THRESHOLD = 50
export const PERSISTENCE_ORIGIN = 'mirro-persistence'

export interface LoadResult {
  snapshotVersion: number
  lastSeq: number
  replayedUpdates: number
  objectCount: number
}

const compactingBoards = new Set<number>()

export async function ensurePersistenceTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS board_sync_state (
      board_id INTEGER PRIMARY KEY REFERENCES boards(id) ON DELETE CASCADE,
      latest_seq BIGINT NOT NULL DEFAULT 0,
      last_compacted_seq BIGINT NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS board_snapshots (
      id SERIAL PRIMARY KEY,
      board_id INTEGER NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      snapshot_data BYTEA NOT NULL,
      last_seq BIGINT NOT NULL DEFAULT 0,
      version_number INTEGER NOT NULL DEFAULT 1,
      label VARCHAR(160) NOT NULL DEFAULT 'Auto-snapshot',
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      restored_from_id INTEGER REFERENCES board_snapshots(id) ON DELETE SET NULL,
      object_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (board_id, version_number)
    );

    CREATE INDEX IF NOT EXISTS idx_board_snapshots_board_ver
      ON board_snapshots (board_id, version_number DESC);

    CREATE TABLE IF NOT EXISTS board_updates (
      id BIGSERIAL PRIMARY KEY,
      board_id INTEGER NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      seq BIGINT NOT NULL,
      update_data BYTEA NOT NULL,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (board_id, seq)
    );

    CREATE INDEX IF NOT EXISTS idx_board_updates_board_seq
      ON board_updates (board_id, seq ASC);
  `)
}

/**
 * Reconstructs a board's Y.Doc from the latest binary snapshot in PostgreSQL
 * plus all incremental Yjs updates with seq > snapshot.last_seq.
 */
export async function loadBoardDoc(
  boardId: number,
  doc: Y.Doc
): Promise<LoadResult> {
  const snapRes = await pool.query(
    `SELECT id, snapshot_data, last_seq, version_number
     FROM board_snapshots
     WHERE board_id = $1
     ORDER BY version_number DESC
     LIMIT 1`,
    [boardId]
  )

  let snapshotVersion = 0
  let lastSeq = 0

  if (snapRes.rowCount && snapRes.rowCount > 0) {
    const row = snapRes.rows[0]
    const bytes = new Uint8Array(row.snapshot_data as Buffer)
    if (bytes.byteLength > 0) {
      Y.applyUpdate(doc, bytes, PERSISTENCE_ORIGIN)
    }
    snapshotVersion = Number(row.version_number)
    lastSeq = Number(row.last_seq)
  }

  const updRes = await pool.query(
    `SELECT seq, update_data
     FROM board_updates
     WHERE board_id = $1 AND seq > $2
     ORDER BY seq ASC`,
    [boardId, lastSeq]
  )

  let replayedUpdates = 0
  for (const row of updRes.rows) {
    const bytes = new Uint8Array(row.update_data as Buffer)
    if (bytes.byteLength > 0) {
      Y.applyUpdate(doc, bytes, PERSISTENCE_ORIGIN)
      lastSeq = Number(row.seq)
      replayedUpdates++
    }
  }

  return {
    snapshotVersion,
    lastSeq,
    replayedUpdates,
    objectCount: doc.getMap('objects').size,
  }
}

/**
 * Appends a single incremental binary Yjs update with a monotonic per-board seq
 * inside a PostgreSQL transaction. Retries transient DB failures with backoff.
 */
export async function persistIncrementalUpdate(
  boardId: number,
  update: Uint8Array,
  userId: number | null
): Promise<{ seq: number; shouldCompact: boolean }> {
  const maxAttempts = 3
  let lastErr: unknown

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(
        `INSERT INTO board_sync_state (board_id, latest_seq, last_compacted_seq)
         VALUES ($1, 0, 0)
         ON CONFLICT (board_id) DO NOTHING`,
        [boardId]
      )
      const stateRes = await client.query(
        `SELECT latest_seq, last_compacted_seq
         FROM board_sync_state
         WHERE board_id = $1
         FOR UPDATE`,
        [boardId]
      )
      const latestSeq = Number(stateRes.rows[0].latest_seq)
      const lastCompactedSeq = Number(stateRes.rows[0].last_compacted_seq)
      const nextSeq = latestSeq + 1

      await client.query(
        `INSERT INTO board_updates (board_id, seq, update_data, created_by)
         VALUES ($1, $2, $3, $4)`,
        [boardId, nextSeq, Buffer.from(update), userId]
      )
      await client.query(
        `UPDATE board_sync_state
         SET latest_seq = $2, updated_at = NOW()
         WHERE board_id = $1`,
        [boardId, nextSeq]
      )
      await client.query('COMMIT')

      return {
        seq: nextSeq,
        shouldCompact: nextSeq - lastCompactedSeq >= COMPACT_THRESHOLD,
      }
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {})
      lastErr = err
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 80 * attempt))
      }
    } finally {
      client.release()
    }
  }

  throw lastErr
}

/**
 * Crash-safe snapshot compaction guarded by:
 * 1. In-process per-board Set lock
 * 2. PostgreSQL transactional advisory lock (pg_try_advisory_xact_lock)
 * Retains incremental updates cleanly so recovery & history stay durable.
 */
export async function compactBoardSnapshot(
  boardId: number,
  userId: number | null,
  options: { label?: string; force?: boolean } = {}
): Promise<{ versionNumber: number; lastSeq: number } | null> {
  if (compactingBoards.has(boardId)) return null
  compactingBoards.add(boardId)

  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    // Prevent simultaneous compaction across multiple realtime instances
    const lockRes = await client.query(
      `SELECT pg_try_advisory_xact_lock($1) AS locked`,
      [boardId]
    )
    if (!lockRes.rows[0]?.locked) {
      await client.query('ROLLBACK')
      return null
    }

    const stateRes = await client.query(
      `SELECT latest_seq, last_compacted_seq
       FROM board_sync_state
       WHERE board_id = $1
       FOR UPDATE`,
      [boardId]
    )
    if (!stateRes.rowCount || stateRes.rowCount === 0) {
      await client.query('ROLLBACK')
      return null
    }

    const latestSeq = Number(stateRes.rows[0].latest_seq)
    const lastCompactedSeq = Number(stateRes.rows[0].last_compacted_seq)
    if (!options.force && latestSeq - lastCompactedSeq < COMPACT_THRESHOLD) {
      await client.query('ROLLBACK')
      return null
    }

    // Reconstruct exact authoritative state from DB inside the transaction
    const rebuildDoc = new Y.Doc()
    try {
      const prevSnap = await client.query(
        `SELECT snapshot_data, last_seq, version_number
         FROM board_snapshots
         WHERE board_id = $1
         ORDER BY version_number DESC
         LIMIT 1`,
        [boardId]
      )

      let prevSeq = 0
      let nextVersion = 1
      if (prevSnap.rowCount && prevSnap.rowCount > 0) {
        const snapBytes = new Uint8Array(prevSnap.rows[0].snapshot_data as Buffer)
        if (snapBytes.byteLength > 0) {
          Y.applyUpdate(rebuildDoc, snapBytes, PERSISTENCE_ORIGIN)
        }
        prevSeq = Number(prevSnap.rows[0].last_seq)
        nextVersion = Number(prevSnap.rows[0].version_number) + 1
      }

      const updRes = await client.query(
        `SELECT seq, update_data
         FROM board_updates
         WHERE board_id = $1 AND seq > $2 AND seq <= $3
         ORDER BY seq ASC`,
        [boardId, prevSeq, latestSeq]
      )

      for (const row of updRes.rows) {
        const u = new Uint8Array(row.update_data as Buffer)
        if (u.byteLength > 0) {
          Y.applyUpdate(rebuildDoc, u, PERSISTENCE_ORIGIN)
        }
      }

      const fullState = Y.encodeStateAsUpdate(rebuildDoc)
      const objectCount = rebuildDoc.getMap('objects').size
      const label =
        options.label || `Auto-snapshot (v${nextVersion} • seq ${latestSeq})`

      await client.query(
        `INSERT INTO board_snapshots
           (board_id, snapshot_data, last_seq, version_number, label, created_by, object_count)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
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
        `UPDATE board_sync_state
         SET last_compacted_seq = $2, updated_at = NOW()
         WHERE board_id = $1`,
        [boardId, latestSeq]
      )

      await client.query('COMMIT')
      return { versionNumber: nextVersion, lastSeq: latestSeq }
    } finally {
      rebuildDoc.destroy()
    }
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    console.warn(
      `[persistence] compaction failed for board ${boardId}: ${(err as Error).message}`
    )
    return null
  } finally {
    client.release()
    compactingBoards.delete(boardId)
  }
}
