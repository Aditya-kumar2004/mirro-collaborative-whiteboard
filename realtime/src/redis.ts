import Redis from 'ioredis'
import { config } from './config'

export type RedisChannelHandler = (
  kind: 'update' | 'awareness',
  payload: Uint8Array
) => void

export class RedisSyncBus {
  private pub: Redis
  private sub: Redis
  private connected = false
  private handlers = new Map<string, RedisChannelHandler>()

  constructor() {
    const opts = {
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      retryStrategy: (times: number) => Math.min(times * 500, 5000),
    }

    this.pub = new Redis(config.redisUrl, opts)
    this.sub = new Redis(config.redisUrl, opts)

    this.pub.on('ready', () => {
      this.connected = true
      console.log(`🟥 [redis-pub] connected (${config.instanceId})`)
    })
    this.pub.on('error', (err) => {
      this.connected = false
      console.warn(`⚠️ [redis-pub] error: ${err.message}`)
    })
    this.sub.on('error', (err) => {
      console.warn(`⚠️ [redis-sub] error: ${err.message}`)
    })

    this.sub.on('message', (channel, rawMessage) => {
      const handler = this.handlers.get(channel)
      if (!handler) return
      try {
        const parsed = JSON.parse(rawMessage) as {
          origin: string
          kind: 'update' | 'awareness'
          data: string
        }
        // Skip messages published by this same instance
        if (parsed.origin === config.instanceId) return
        const buf = Buffer.from(parsed.data, 'base64')
        handler(parsed.kind, new Uint8Array(buf))
      } catch {
        // Ignore malformed pubsub packet
      }
    })
  }

  isConnected(): boolean {
    return this.connected
  }

  private channelName(boardId: number): string {
    return `mirro:board:${boardId}`
  }

  async subscribeBoard(boardId: number, handler: RedisChannelHandler) {
    const ch = this.channelName(boardId)
    this.handlers.set(ch, handler)
    try {
      await this.sub.subscribe(ch)
    } catch (err) {
      console.warn(`[redis] subscribe failed for ${ch}: ${(err as Error).message}`)
    }
  }

  async unsubscribeBoard(boardId: number) {
    const ch = this.channelName(boardId)
    this.handlers.delete(ch)
    try {
      await this.sub.unsubscribe(ch)
    } catch {
      // Ignore if Redis disconnected during cleanup
    }
  }

  async publish(
    boardId: number,
    kind: 'update' | 'awareness',
    payload: Uint8Array
  ) {
    if (!this.connected) return
    const ch = this.channelName(boardId)
    const msg = JSON.stringify({
      origin: config.instanceId,
      kind,
      data: Buffer.from(payload).toString('base64'),
    })
    try {
      await this.pub.publish(ch, msg)
    } catch (err) {
      console.warn(`[redis] publish failed for ${ch}: ${(err as Error).message}`)
    }
  }

  async close() {
    this.handlers.clear()
    await Promise.allSettled([this.pub.quit(), this.sub.quit()])
  }
}
