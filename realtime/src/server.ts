import http from 'http'
import WebSocket, { WebSocketServer } from 'ws'
import { config } from './config'
import { authenticateWsRequest, pool } from './auth'
import { ensurePersistenceTables } from './persistence'
import { RedisSyncBus } from './redis'
import { RoomManager } from './rooms'

const bus = new RedisSyncBus()
const rooms = new RoomManager(bus)

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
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
