import crypto from 'crypto'
import { Pool } from 'pg'
import dotenv from 'dotenv'

dotenv.config()

export const db = new Pool({
  connectionString: process.env.DATABASE_URL,
})

// Creates required tables automatically if they do not exist yet
export async function initDatabase() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS subscribers (
      id SERIAL PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      first_name VARCHAR(100) NOT NULL,
      last_name VARCHAR(100) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      is_verified BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      email VARCHAR(255) NOT NULL,
      code_hash TEXT NOT NULL,
      purpose VARCHAR(32) NOT NULL CHECK (purpose IN ('verify_email', 'reset_password')),
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TIMESTAMPTZ NOT NULL,
      used_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_otp_email_purpose ON otp_codes (email, purpose, created_at DESC);

    CREATE TABLE IF NOT EXISTS workspaces (
      id SERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      color VARCHAR(24) NOT NULL DEFAULT 'sage' CHECK (color IN ('sage', 'sand', 'terracotta', 'sky')),
      owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS workspace_members (
      id SERIAL PRIMARY KEY,
      workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role VARCHAR(20) NOT NULL CHECK (role IN ('owner', 'editor', 'commenter', 'viewer')),
      invited_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (workspace_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON workspace_members (user_id);
    CREATE INDEX IF NOT EXISTS idx_workspace_members_ws ON workspace_members (workspace_id);

    CREATE TABLE IF NOT EXISTS boards (
      id SERIAL PRIMARY KEY,
      workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
      title VARCHAR(160) NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      template VARCHAR(32) NOT NULL DEFAULT 'blank'
        CHECK (template IN ('blank', 'architecture', 'brainstorm', 'wireframe', 'database', 'planning')),
      owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS board_stars (
      board_id INTEGER NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (board_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_boards_workspace ON boards (workspace_id);
    CREATE INDEX IF NOT EXISTS idx_boards_updated ON boards (updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_board_stars_user ON board_stars (user_id);

    CREATE TABLE IF NOT EXISTS workspace_invitations (
      id SERIAL PRIMARY KEY,
      workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
      email VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL CHECK (role IN ('owner', 'editor', 'commenter', 'viewer')),
      token_hash VARCHAR(64) UNIQUE,
      invited_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'accepted', 'rejected', 'expired')),
      expires_at TIMESTAMPTZ NOT NULL,
      responded_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_ws_invites_workspace ON workspace_invitations (workspace_id);
    CREATE INDEX IF NOT EXISTS idx_ws_invites_email ON workspace_invitations (LOWER(email));
  `)

  // Safe idempotent migration: move any legacy plaintext `token` column to SHA-256 `token_hash`
  await db.query(
    `ALTER TABLE workspace_invitations ADD COLUMN IF NOT EXISTS token_hash VARCHAR(64)`
  )
  await db.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_ws_invites_token_hash_unique ON workspace_invitations (token_hash) WHERE token_hash IS NOT NULL`
  )
  const hasLegacyToken = await db.query(
    `SELECT column_name FROM information_schema.columns
     WHERE table_name = 'workspace_invitations' AND column_name = 'token'`
  )
  if (hasLegacyToken.rowCount && hasLegacyToken.rowCount > 0) {
    const legacyRows = await db.query(
      `SELECT id, token FROM workspace_invitations WHERE token_hash IS NULL AND token IS NOT NULL`
    )
    for (const row of legacyRows.rows) {
      const hash = crypto
        .createHash('sha256')
        .update(String(row.token))
        .digest('hex')
      await db.query(
        `UPDATE workspace_invitations SET token_hash = $1 WHERE id = $2`,
        [hash, row.id]
      )
    }
    // Drop legacy plaintext token column so no raw tokens remain at rest
    await db.query(
      `ALTER TABLE workspace_invitations DROP COLUMN IF EXISTS token`
    )
    console.log('🔐 Migrated workspace_invitations to SHA-256 token_hash.')
  }

  // Phase 5: Yjs persistence, binary snapshots, compaction & version history
  await db.query(`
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

    CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type VARCHAR(32) NOT NULL DEFAULT 'invite'
        CHECK (type IN ('invite', 'mention', 'comment', 'reply', 'update', 'system')),
      title VARCHAR(160) NOT NULL,
      message TEXT NOT NULL,
      link VARCHAR(255),
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_user_created
      ON notifications (user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS comments (
      id SERIAL PRIMARY KEY,
      board_id INTEGER NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      object_id VARCHAR(120),
      author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_comments_board_created
      ON comments (board_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS comment_replies (
      id SERIAL PRIMARY KEY,
      comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
      author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_comment_replies_comment
      ON comment_replies (comment_id, created_at ASC);

    CREATE TABLE IF NOT EXISTS ai_jobs (
      id SERIAL PRIMARY KEY,
      bull_job_id VARCHAR(128) UNIQUE,
      board_id INTEGER NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      job_type VARCHAR(24) NOT NULL CHECK (job_type IN ('cluster', 'diagram', 'summarize')),
      status VARCHAR(24) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
      progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
      input_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
      result_meta JSONB,
      error_message TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      started_at TIMESTAMPTZ,
      completed_at TIMESTAMPTZ
    );

    CREATE INDEX IF NOT EXISTS idx_ai_jobs_board_created
      ON ai_jobs (board_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_ai_jobs_status
      ON ai_jobs (status);

    CREATE TABLE IF NOT EXISTS user_onboarding (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      tutorial_id VARCHAR(64) NOT NULL,
      current_step INTEGER NOT NULL DEFAULT 0,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      skipped BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (user_id, tutorial_id)
    );

    CREATE INDEX IF NOT EXISTS idx_user_onboarding_user_id
      ON user_onboarding (user_id);

    CREATE TABLE IF NOT EXISTS notification_preferences (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      email_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      in_app_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      mentions_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      workspace_invites_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      board_updates_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    INSERT INTO notification_preferences (user_id)
    SELECT id FROM users
    ON CONFLICT (user_id) DO NOTHING;
  `)

  console.log('✅🐘 PostgreSQL connected and tables are ready!')
}
