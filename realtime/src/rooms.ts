import WebSocket from 'ws'
import * as Y from 'yjs'
import { VerifiedClient } from './auth'
import {
  SYNC_STEP_1,
  SYNC_STEP_2,
  SYNC_UPDATE,
  encodeAwarenessFrame,
  encodeAwarenessRemoval,
  encodeSyncStep1,
  encodeSyncStep2,
  encodeSyncUpdate,
  extractAwarenessClientIds,
  parseMessage,
} from './protocol'
import { RedisSyncBus } from './redis'

interface ConnectedPeer {
  ws: WebSocket
  info: VerifiedClient
  awarenessClientIds: Set<number>
}

interface BoardRoom {
  boardId: number
  doc: Y.Doc
  objects: Y.Map<unknown>
  peers: Set<ConnectedPeer>
  cleanupTimer: NodeJS.Timeout | null
}

const REDIS_ORIGIN = 'redis-remote'

export class RoomManager {
  private rooms = new Map<number, BoardRoom>()
  private bus: RedisSyncBus

  constructor(bus: RedisSyncBus) {
    this.bus = bus
  }

  private async getOrCreateRoom(boardId: number): Promise<BoardRoom> {
    const existing = this.rooms.get(boardId)
    if (existing) {
      if (existing.cleanupTimer) {
        clearTimeout(existing.cleanupTimer)
        existing.cleanupTimer = null
      }
      return existing
    }

    const doc = new Y.Doc()
    const objects = doc.getMap<unknown>('objects')
    const room: BoardRoom = {
      boardId,
      doc,
      objects,
      peers: new Set(),
      cleanupTimer: null,
    }

    // Broadcast local doc updates to connected sockets AND other server instances via Redis
    doc.on('update', (update: Uint8Array, origin: unknown) => {
      const frame = encodeSyncUpdate(update)
      for (const peer of room.peers) {
        if (peer.ws === origin) continue
        if (peer.ws.readyState === WebSocket.OPEN) {
          peer.ws.send(frame)
        }
      }

      if (origin !== REDIS_ORIGIN) {
        void this.bus.publish(boardId, 'update', update)
      }
    })

    // Subscribe to board-specific Redis Pub/Sub channel
    await this.bus.subscribeBoard(boardId, (kind, payload) => {
      if (kind === 'update') {
        Y.applyUpdate(doc, payload, REDIS_ORIGIN)
      } else if (kind === 'awareness') {
        const frame = encodeAwarenessFrame(payload)
        for (const peer of room.peers) {
          if (peer.ws.readyState === WebSocket.OPEN) {
            peer.ws.send(frame)
          }
        }
      }
    })

    this.rooms.set(boardId, room)
    return room
  }

  async attachClient(ws: WebSocket, info: VerifiedClient) {
    const room = await this.getOrCreateRoom(info.boardId)
    const peer: ConnectedPeer = {
      ws,
      info,
      awarenessClientIds: new Set(),
    }
    room.peers.add(peer)

    // Initiate standard y-websocket sync handshake
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(encodeSyncStep1(room.doc))
      ws.send(encodeSyncStep2(room.doc))
    }

    ws.on('message', (raw) => {
      const data =
        raw instanceof Buffer
          ? new Uint8Array(raw)
          : Array.isArray(raw)
            ? new Uint8Array(Buffer.concat(raw))
            : new Uint8Array(raw as ArrayBuffer)

      const parsed = parseMessage(data)
      if (!parsed) return

      if (parsed.kind === 'sync') {
        if (parsed.subtype === SYNC_STEP_1) {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(encodeSyncStep2(room.doc, parsed.payload))
          }
          return
        }

        if (parsed.subtype === SYNC_STEP_2 || parsed.subtype === SYNC_UPDATE) {
          // Server-side RBAC enforcement: reject writes from Viewer / Commenter
          if (!info.canWrite) {
            return
          }
          try {
            Y.applyUpdate(room.doc, parsed.payload, ws)
          } catch (err) {
            console.warn(
              `[room:${room.boardId}] failed to apply update: ${(err as Error).message}`
            )
          }
        }
        return
      }

      if (parsed.kind === 'awareness') {
        const ids = extractAwarenessClientIds(parsed.payload)
        for (const id of ids) {
          peer.awarenessClientIds.add(id)
        }

        const frame = encodeAwarenessFrame(parsed.payload)
        for (const other of room.peers) {
          if (other === peer) continue
          if (other.ws.readyState === WebSocket.OPEN) {
            other.ws.send(frame)
          }
        }
        void this.bus.publish(room.boardId, 'awareness', parsed.payload)
      }
    })

    const cleanup = () => {
      if (!room.peers.has(peer)) return
      room.peers.delete(peer)

      // Broadcast awareness removal for this disconnected client
      if (peer.awarenessClientIds.size > 0) {
        const removalPayload = encodeAwarenessRemoval(
          Array.from(peer.awarenessClientIds)
        )
        const frame = encodeAwarenessFrame(removalPayload)
        for (const other of room.peers) {
          if (other.ws.readyState === WebSocket.OPEN) {
            other.ws.send(frame)
          }
        }
        void this.bus.publish(room.boardId, 'awareness', removalPayload)
      }

      // Schedule room cleanup if empty
      if (room.peers.size === 0 && !room.cleanupTimer) {
        room.cleanupTimer = setTimeout(() => {
          if (room.peers.size === 0) {
            void this.bus.unsubscribeBoard(room.boardId)
            room.doc.destroy()
            this.rooms.delete(room.boardId)
          }
        }, 30_000)
      }
    }

    ws.on('close', cleanup)
    ws.on('error', cleanup)
  }

  stats() {
    let totalPeers = 0
    for (const r of this.rooms.values()) {
      totalPeers += r.peers.size
    }
    return {
      rooms: this.rooms.size,
      connections: totalPeers,
    }
  }

  async closeAll() {
    for (const room of this.rooms.values()) {
      if (room.cleanupTimer) clearTimeout(room.cleanupTimer)
      for (const peer of room.peers) {
        peer.ws.close(1001, 'Server shutting down')
      }
      await this.bus.unsubscribeBoard(room.boardId)
      room.doc.destroy()
    }
    this.rooms.clear()
  }
}
