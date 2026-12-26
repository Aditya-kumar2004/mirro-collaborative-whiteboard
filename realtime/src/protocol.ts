import * as encoding from 'lib0/encoding'
import * as decoding from 'lib0/decoding'
import * as Y from 'yjs'

// Standard y-websocket message types
export const MSG_SYNC = 0
export const MSG_AWARENESS = 1

// Standard y-protocols/sync message subtypes
export const SYNC_STEP_1 = 0
export const SYNC_STEP_2 = 1
export const SYNC_UPDATE = 2

export function encodeSyncStep1(doc: Y.Doc): Uint8Array {
  const encoder = encoding.createEncoder()
  encoding.writeVarUint(encoder, MSG_SYNC)
  encoding.writeVarUint(encoder, SYNC_STEP_1)
  encoding.writeVarUint8Array(encoder, Y.encodeStateVector(doc))
  return encoding.toUint8Array(encoder)
}

export function encodeSyncStep2(
  doc: Y.Doc,
  encodedStateVector?: Uint8Array
): Uint8Array {
  const encoder = encoding.createEncoder()
  encoding.writeVarUint(encoder, MSG_SYNC)
  encoding.writeVarUint(encoder, SYNC_STEP_2)
  const update = encodedStateVector
    ? Y.encodeStateAsUpdate(doc, encodedStateVector)
    : Y.encodeStateAsUpdate(doc)
  encoding.writeVarUint8Array(encoder, update)
  return encoding.toUint8Array(encoder)
}

export function encodeSyncUpdate(update: Uint8Array): Uint8Array {
  const encoder = encoding.createEncoder()
  encoding.writeVarUint(encoder, MSG_SYNC)
  encoding.writeVarUint(encoder, SYNC_UPDATE)
  encoding.writeVarUint8Array(encoder, update)
  return encoding.toUint8Array(encoder)
}

export function encodeAwarenessFrame(awarenessPayload: Uint8Array): Uint8Array {
  const encoder = encoding.createEncoder()
  encoding.writeVarUint(encoder, MSG_AWARENESS)
  encoding.writeVarUint8Array(encoder, awarenessPayload)
  return encoding.toUint8Array(encoder)
}

export interface ParsedSyncMessage {
  kind: 'sync'
  subtype: number
  payload: Uint8Array
}

export interface ParsedAwarenessMessage {
  kind: 'awareness'
  payload: Uint8Array
}

export type ParsedMessage = ParsedSyncMessage | ParsedAwarenessMessage | null

export function parseMessage(data: Uint8Array): ParsedMessage {
  try {
    const decoder = decoding.createDecoder(data)
    const msgType = decoding.readVarUint(decoder)
    if (msgType === MSG_SYNC) {
      const subtype = decoding.readVarUint(decoder)
      const payload = decoding.readVarUint8Array(decoder)
      return { kind: 'sync', subtype, payload }
    }
    if (msgType === MSG_AWARENESS) {
      const payload = decoding.readVarUint8Array(decoder)
      return { kind: 'awareness', payload }
    }
    return null
  } catch {
    return null
  }
}

/**
 * Extracts clientIDs from a Yjs awareness update payload so disconnected
 * clients can be removed cleanly without persisting temporary cursors.
 */
export function extractAwarenessClientIds(payload: Uint8Array): number[] {
  const ids: number[] = []
  try {
    const decoder = decoding.createDecoder(payload)
    const len = decoding.readVarUint(decoder)
    for (let i = 0; i < len; i++) {
      const clientId = decoding.readVarUint(decoder)
      decoding.readVarUint(decoder) // clock
      decoding.readVarString(decoder) // json state
      ids.push(clientId)
    }
  } catch {
    // Ignore malformed awareness payload
  }
  return ids
}

/**
 * Builds an awareness removal update setting state = "null" for clientIds.
 */
export function encodeAwarenessRemoval(clientIds: number[]): Uint8Array {
  const encoder = encoding.createEncoder()
  encoding.writeVarUint(encoder, clientIds.length)
  for (const id of clientIds) {
    encoding.writeVarUint(encoder, id)
    encoding.writeVarUint(encoder, Date.now() & 0xfffffff)
    encoding.writeVarString(encoder, 'null')
  }
  return encoding.toUint8Array(encoder)
}
