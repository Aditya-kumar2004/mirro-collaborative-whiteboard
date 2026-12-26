import http from 'http'
import crypto from 'crypto'
import WebSocket, { WebSocketServer } from 'ws'
import { config } from './config'
import { authenticateWsRequest, pool } from './auth'
import { ensurePersistenceTables } from './persistence'
import { RedisSyncBus } from './redis'
import { RoomManager } from './rooms'

const bus = new RedisSyncBus()
const rooms = new RoomManager(bus)

function expectedInternalKey(): string {
  return crypto
    .createHash('sha256')
    .update(`mirro-eval:${config.jwtSecret}`)
    .digest('hex')
}

function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk) => chunks.push(chunk as Buffer))
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8')
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {})
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${config.port}`)

  if (url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(
      JSON.stringify({
        ok: true,
        instanceId: config.instanceId,
        redisConnected: bus.isConnected(),
        ...rooms.stats(),
      })
    )
    return
  }

  // Internal eval hooks bridge — strictly gated by shared secret + JWT_SECRET hash
  const match = url.pathname.match(
    /^\/internal\/boards\/(\d+)\/objects(?:\/([^/]+))?$/
  )
  if (match) {
    const suppliedKey = String(req.headers['x-internal-key'] || '')
    const expected = expectedInternalKey()
    if (
      !config.jwtSecret ||
      suppliedKey.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(suppliedKey), Buffer.from(expected))
    ) {
      res.writeHead(403, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ message: 'Forbidden' }))
      return
    }

    const boardId = Number(match[1])
    const objectId = match[2] ? decodeURIComponent(match[2]) : null

    try {
      if (req.method === 'GET' && !objectId) {
        const objects = await rooms.getBoardObjects(boardId)
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ objects }))
        return
      }

      if (req.method === 'POST' && !objectId) {
        const body = await readJsonBody(req)
        const record = body.record as Record<string, unknown> | undefined
        const userId = Number(body.userId || 0)
        if (!record || typeof record.id !== 'string') {
          res.writeHead(400, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ message: 'Invalid object record.' }))
          return
        }
        const saved = await rooms.putBoardObject(boardId, record, userId)
        res.writeHead(201, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ object: saved }))
        return
      }

      if (req.method === 'PATCH' && objectId) {
        const body = await readJsonBody(req)
        const patch = (body.patch || {}) as Record<string, unknown>
        const userId = Number(body.userId || 0)
        const updated = await rooms.patchBoardObject(boardId, objectId, patch, userId)
        if (!updated) {
          res.writeHead(404, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ message: 'Object not found on this board.' }))
          return
        }
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ object: updated }))
        return
      }

      res.writeHead(405, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ message: 'Method Not Allowed' }))
      return
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end(
        JSON.stringify({
          message: (err as Error).message || 'Realtime internal error.',
        })
      )
      return
    }
  }

  res.writeHead(404)
  res.end('Not Found')
})

const wss = new WebSocketServer({ noServer: true })

server.on('upgrade', async (req, socket, head) => {
  try {
    const clientInfo = await authenticateWsRequest(req.url)
    wss.handleUpgrade(req, socket, head, (ws: WebSocket) => {
      void rooms.attachClient(ws, clientInfo)
    })
  } catch (err) {
    const message = (err as Error).message || 'Unauthorized'
    socket.write(`HTTP/1.1 401 Unauthorized\r\nContent-Type: text/plain\r\n\r\n${message}`)
    socket.destroy()
  }
})

ensurePersistenceTables()
  .then(() => {
    console.log('💾 Persistence tables ready (snapshots + incremental updates).')
  })
  .catch((err) => {
    console.warn(`⚠️ Persistence init warning: ${(err as Error).message}`)
  })

server.listen(config.port, () => {
  console.log(
    `⚡ Mirro Realtime (${config.instanceId}) listening on ws://localhost:${config.port}`
  )
})

async function shutdown() {
  console.log('Shutting down Mirro Realtime...')
  await rooms.closeAll()
  await bus.close()
  await pool.end()
  server.close(() => process.exit(0))
}

process.on('SIGINT', () => void shutdown())
process.on('SIGTERM', () => void shutdown())
