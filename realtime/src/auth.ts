import { Pool } from 'pg'
import jwt from 'jsonwebtoken'
import { config } from './config'

export type BoardRole = 'owner' | 'editor' | 'commenter' | 'viewer'

export interface VerifiedClient {
  userId: number
  email: string
  name: string
  initials: string
  boardId: number
  role: BoardRole
  canWrite: boolean
  color: string
}

const CURSOR_COLORS = [
  '#1F4D3A',
  '#B5563A',
  '#2E6F95',
  '#8C5A2B',
  '#3D6B4F',
  '#9E4747',
  '#4A5F7A',
  '#7A5C38',
  '#2B6B64',
  '#6E4F3A',
]

export const pool = new Pool({
  connectionString: config.databaseUrl,
})

function pickColor(userId: number): string {
  return CURSOR_COLORS[Math.abs(userId) % CURSOR_COLORS.length]
}

export function canRoleWrite(role: BoardRole): boolean {
  return role === 'owner' || role === 'editor'
}

export async function authenticateWsRequest(
  rawUrl: string | undefined
): Promise<VerifiedClient> {
  if (!config.jwtSecret) {
    throw new Error('JWT_SECRET is not configured on realtime server.')
  }

  const parsed = new URL(rawUrl || '/', 'http://localhost')
  // y-websocket connects to ws://host:port/board-<id>?token=<jwt>
  const roomPath = parsed.pathname.replace(/^\/+/, '').trim()
  const match = roomPath.match(/^board-(\d+)$/)
  if (!match) {
    throw new Error('Invalid board room identifier.')
  }

  const boardId = Number(match[1])
  if (!Number.isInteger(boardId) || boardId <= 0) {
    throw new Error('Invalid board ID.')
  }

  const token = parsed.searchParams.get('token')
  if (!token) {
    throw new Error('Missing authentication token.')
  }

  let payload: { userId: number; email: string }
  try {
    payload = jwt.verify(token, config.jwtSecret) as {
      userId: number
      email: string
    }
  } catch {
    throw new Error('Invalid or expired authentication token.')
  }

  const result = await pool.query(
    `SELECT b.id AS board_id, wm.role, u.first_name, u.last_name, u.email
     FROM boards b
     LEFT JOIN workspace_members wm
       ON wm.workspace_id = b.workspace_id AND wm.user_id = $2
     LEFT JOIN users u
       ON u.id = $2
     WHERE b.id = $1`,
    [boardId, payload.userId]
  )

  if (!result.rowCount || result.rowCount === 0) {
    throw new Error('Board not found.')
  }

  const row = result.rows[0]
  if (!row.role) {
    throw new Error('You do not have access to this board.')
  }

  const role = row.role as BoardRole
  const fullName =
    `${row.first_name || ''} ${row.last_name || ''}`.trim() ||
    row.email ||
    'User'
  const initials = fullName
    .split(/\s+/)
    .map((p: string) => p[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return {
    userId: payload.userId,
    email: row.email || payload.email,
    name: fullName,
    initials: initials || 'U',
    boardId,
    role,
    canWrite: canRoleWrite(role),
    color: pickColor(payload.userId),
  }
}
