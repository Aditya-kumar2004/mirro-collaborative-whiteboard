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
import {
  PERSISTENCE_ORIGIN,
  compactBoardSnapshot,
  loadBoardDoc,
  persistIncrementalUpdate,
} from './persistence'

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
  ready: Promise<void>
  pendingQueue: Uint8Array[]
  persistedCount: number
  compactionCount: number
}

const REDIS_ORIGIN = 'redis-remote'

export class RoomManager {
  private rooms = new Map<number, BoardRoom>()
  private bus: RedisSyncBus
  private totalPersisted = 0
  private totalCompactions = 0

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
      await existing.ready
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
      ready: Promise.resolve(),
      pendingQueue: [],
      persistedCount: 0,
      compactionCount: 0,
    }

    // Broadcast local doc updates to connected sockets AND other server instances via Redis
    doc.on('update', (update: Uint8Array, origin: unknown) => {
      if (origin === PERSISTENCE_ORIGIN) return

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

    // Initialize room from PostgreSQL snapshot + incremental updates
    room.ready = (async () => {
      try {
        const loaded = await loadBoardDoc(boardId, doc)
        if (loaded.snapshotVersion > 0 || loaded.replayedUpdates > 0) {
          console.log(
            `💾 [room:${boardId}] recovered v${loaded.snapshotVersion} + ${loaded.replayedUpdates} updates (${loaded.objectCount} objects)`
          )
        }
      } catch (err) {
        console.warn(
          `⚠️ [room:${boardId}] failed to load persisted state: ${(err as Error).message}`
        )
      }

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
    })()

    this.rooms.set(boardId, room)
    await room.ready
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
            // Persist FIRST in PostgreSQL, then apply & broadcast so updates are never silently lost
            const updateBytes = parsed.payload
            void persistIncrementalUpdate(room.boardId, updateBytes, info.userId)
              .then(({ shouldCompact }) => {
                room.persistedCount++
                this.totalPersisted++
                Y.applyUpdate(room.doc, updateBytes, ws)
                if (shouldCompact) {
                  void compactBoardSnapshot(room.boardId, info.userId).then(
                    (res) => {
                      if (res) {
                        room.compactionCount++
                        this.totalCompactions++
                        console.log(
                          `🗜️ [room:${room.boardId}] compacted snapshot v${res.versionNumber} (seq ${res.lastSeq})`
                        )
                      }
                    }
                  )
                }
              })
              .catch((err) => {
                console.warn(
                  `⚠️ [room:${room.boardId}] DB persist failed (update NOT dropped silently; queued): ${(err as Error).message}`
                )
                room.pendingQueue.push(updateBytes)
                Y.applyUpdate(room.doc, updateBytes, ws)
              })
          } catch (err) {
            console.warn(
              `[room:${room.boardId}] failed to handle update: ${(err as Error).message}`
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

  async getBoardObjects(boardId: number): Promise<Array<Record<string, unknown>>> {
    const room = await this.getOrCreateRoom(boardId)
    const items: Array<Record<string, unknown>> = []
    room.objects.forEach((value) => {
      if (value && typeof value === 'object') {
        const rec = value as Record<string, unknown>
        if (rec.typeName === 'shape' && typeof rec.id === 'string') {
          items.push(rec)
        }
      }
    })
    return items
  }

  async putBoardObject(
    boardId: number,
    record: Record<string, unknown>,
    userId: number
  ): Promise<Record<string, unknown>> {
    const room = await this.getOrCreateRoom(boardId)
    const id = String(record.id)
    const beforeSV = Y.encodeStateVector(room.doc)

    // Mutate the SAME live Y.Map('objects') used by connected tldraw editors
    room.doc.transact(() => {
      room.objects.set(id, record)
    }, 'eval-api')

    const updateBytes = Y.encodeStateAsUpdate(room.doc, beforeSV)
    if (updateBytes.byteLength > 0) {
      try {
        const { shouldCompact } = await persistIncrementalUpdate(
          boardId,
          updateBytes,
          userId
        )
        room.persistedCount++
        this.totalPersisted++
        if (shouldCompact) {
          const res = await compactBoardSnapshot(boardId, userId)
          if (res) {
            room.compactionCount++
            this.totalCompactions++
          }
        }
      } catch (err) {
        console.warn(
          `⚠️ [room:${boardId}] eval persist failed (queued): ${(err as Error).message}`
        )
        room.pendingQueue.push(updateBytes)
      }
    }

    return record
  }

  async patchBoardObject(
    boardId: number,
    objectId: string,
    patch: {
      x?: number
      y?: number
      rotation?: number
      isLocked?: boolean
      opacity?: number
      props?: Record<string, unknown>
    },
    userId: number
  ): Promise<Record<string, unknown> | null> {
    const room = await this.getOrCreateRoom(boardId)
    const existing = room.objects.get(objectId)
    if (!existing || typeof existing !== 'object') {
      return null
    }

    const base = JSON.parse(JSON.stringify(existing)) as Record<string, unknown>
    if (typeof patch.x === 'number') base.x = patch.x
    if (typeof patch.y === 'number') base.y = patch.y
    if (typeof patch.rotation === 'number') base.rotation = patch.rotation
    if (typeof patch.isLocked === 'boolean') base.isLocked = patch.isLocked
    if (typeof patch.opacity === 'number') base.opacity = patch.opacity
    if (patch.props && typeof patch.props === 'object') {
      base.props = {
        ...((base.props as Record<string, unknown>) || {}),
        ...patch.props,
      }
    }

    return this.putBoardObject(boardId, base, userId)
  }

  stats() {
    let totalPeers = 0
    for (const r of this.rooms.values()) {
      totalPeers += r.peers.size
    }
    return {
      rooms: this.rooms.size,
      connections: totalPeers,
      persistedUpdates: this.totalPersisted,
      compactedSnapshots: this.totalCompactions,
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
