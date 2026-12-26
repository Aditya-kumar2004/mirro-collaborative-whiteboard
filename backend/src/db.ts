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

  console.log('✅🐘 PostgreSQL connected and tables are ready!')
}
