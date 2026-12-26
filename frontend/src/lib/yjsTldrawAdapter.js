import * as Y from 'yjs'
import { WebsocketProvider } from 'y-websocket'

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

const LOCAL_ORIGIN = 'mirro-local'
const SYNCED_TYPES = new Set(['shape', 'binding'])

function pickColor(userId) {
  const n = Math.abs(Number(userId) || 0)
  return CURSOR_COLORS[n % CURSOR_COLORS.length]
}

function getRealtimeWsUrl() {
  if (import.meta.env.VITE_REALTIME_URL) {
    return import.meta.env.VITE_REALTIME_URL.replace(/\/+$/, '')
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const host = window.location.hostname || 'localhost'
  return `${protocol}//${host}:1234`
}

function keyForRecord(record) {
  return record.typeName === 'binding' ? `binding:${record.id}` : record.id
}

function cloneRecord(record) {
  return JSON.parse(JSON.stringify(record))
}

/**
 * Connects a tldraw Editor instance to a Yjs Y.Doc / Y.Map('objects')
 * over y-websocket with:
 * - Loop-free bidirectional sync using transaction origins + mergeRemoteChanges
 * - Per-user Y.UndoManager scoped to LOCAL_ORIGIN
 * - Throttled Yjs Awareness for live cursors & online collaborators
 */
export function createYjsTldrawSession({
  editor,
  boardId,
  token,
  user,
  role,
  readOnly,
  onStatusChange,
  onPeersChange,
  onHistoryChange,
}) {
  const doc = new Y.Doc()
  const yObjects = doc.getMap('objects')
  const undoManager = new Y.UndoManager(yObjects, {
    trackedOrigins: new Set([LOCAL_ORIGIN]),
    captureTimeout: 400,
  })

  const roomName = `board-${boardId}`
  const wsUrl = getRealtimeWsUrl()
  const provider = new WebsocketProvider(wsUrl, roomName, doc, {
    connect: true,
    params: { token },
  })

  const awareness = provider.awareness
  const displayName = user
    ? `${user.first_name || ''} ${user.last_name || ''}`.trim() ||
      user.email ||
      'User'
    : 'User'
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase()

  awareness.setLocalStateField('user', {
    id: user?.id || 0,
    name: displayName,
    initials: initials || 'U',
    role: role || 'viewer',
    color: pickColor(user?.id),
  })

  const emitHistory = () => {
    onHistoryChange?.({
      canUndo: undoManager.canUndo(),
      canRedo: undoManager.canRedo(),
    })
  }
  undoManager.on('stack-item-added', emitHistory)
  undoManager.on('stack-item-popped', emitHistory)
  undoManager.on('stack-cleared', emitHistory)
  emitHistory()

  // Apply remote Yjs records into the tldraw store without echoing back
  const applyRemoteRecords = (toPut, toRemoveIds) => {
    editor.store.mergeRemoteChanges(() => {
      if (toRemoveIds.length > 0) {
        const existingToDelete = toRemoveIds.filter((id) =>
          editor.store.has(id)
        )
        if (existingToDelete.length > 0) {
          editor.store.remove(existingToDelete)
        }
      }
      if (toPut.length > 0) {
        // Put shapes before bindings so connector attachments resolve cleanly
        const shapes = toPut.filter((r) => r.typeName === 'shape')
        const bindings = toPut.filter((r) => r.typeName === 'binding')
        if (shapes.length > 0) editor.store.put(shapes)
        if (bindings.length > 0) editor.store.put(bindings)
      }
    })
  }

  // Initial sync once connected: merge server state into canvas (or seed empty room)
  let initialSynced = false
  const handleSync = (isSynced) => {
    if (!isSynced || initialSynced) return
    initialSynced = true

    if (yObjects.size > 0) {
      const remoteRecords = []
      yObjects.forEach((value) => {
        if (value && value.id && value.typeName) {
          remoteRecords.push(value)
        }
      })
      applyRemoteRecords(remoteRecords, [])
    } else if (!readOnly) {
      // Seed room with existing local shapes if this is the first writer
      const localRecords = editor.store
        .allRecords()
        .filter((r) => SYNCED_TYPES.has(r.typeName))
      if (localRecords.length > 0) {
        doc.transact(() => {
          for (const rec of localRecords) {
            yObjects.set(keyForRecord(rec), cloneRecord(rec))
          }
        }, LOCAL_ORIGIN)
      }
    }
  }
  provider.on('sync', handleSync)

  // Connection status events: 'connecting' | 'connected' | 'disconnected'
  const handleStatus = (event) => {
    onStatusChange?.(event.status)
  }
  provider.on('status', handleStatus)
  onStatusChange?.('connecting')

  // Observe remote Yjs changes → push into tldraw store
  const handleYObjectsChange = (event) => {
    if (event.transaction.origin === LOCAL_ORIGIN) return

    const toPut = []
    const toRemoveIds = []

    event.changes.keys.forEach((change, key) => {
      if (change.action === 'delete') {
        const recordId = key.startsWith('binding:') ? key.slice(8) : key
        toRemoveIds.push(recordId)
      } else {
        const val = yObjects.get(key)
        if (val && val.id && val.typeName) {
          toPut.push(val)
        }
      }
    })

    if (toPut.length > 0 || toRemoveIds.length > 0) {
      applyRemoteRecords(toPut, toRemoveIds)
    }
  }
  yObjects.observe(handleYObjectsChange)

  // Observe local tldraw user changes → push into Yjs document
  const unsubStore = editor.store.listen(
    (entry) => {
      if (readOnly) return
      const { added, updated, removed } = entry.changes

      const puts = []
      const deletes = []

      for (const rec of Object.values(added)) {
        if (SYNCED_TYPES.has(rec.typeName)) puts.push(rec)
      }
      for (const [, after] of Object.values(updated)) {
        if (SYNCED_TYPES.has(after.typeName)) puts.push(after)
      }
      for (const rec of Object.values(removed)) {
        if (SYNCED_TYPES.has(rec.typeName)) deletes.push(keyForRecord(rec))
      }

      if (puts.length === 0 && deletes.length === 0) return

      doc.transact(() => {
        for (const key of deletes) {
          yObjects.delete(key)
        }
        for (const rec of puts) {
          yObjects.set(keyForRecord(rec), cloneRecord(rec))
        }
      }, LOCAL_ORIGIN)
    },
    { source: 'user', scope: 'document' }
  )

  // Awareness updates → emit live remote peers (excluding self)
  const emitPeers = () => {
    const peers = []
    const selfId = awareness.clientID
    awareness.getStates().forEach((state, clientId) => {
      if (clientId === selfId) return
      if (!state?.user) return
      peers.push({
        clientId,
        ...state.user,
        cursor: state.cursor || null,
      })
    })
    onPeersChange?.(peers)
  }
  awareness.on('change', emitPeers)
  emitPeers()

  // Throttled pointer cursor broadcast in page coordinates (~25Hz)
  let lastCursorSent = 0
  let pendingCursor = null
  let cursorTimer = null

  const flushCursor = () => {
    cursorTimer = null
    if (!pendingCursor) return
    lastCursorSent = Date.now()
    awareness.setLocalStateField('cursor', pendingCursor)
    pendingCursor = null
  }

  const updateCursor = (pagePoint) => {
    pendingCursor = pagePoint
      ? { x: Math.round(pagePoint.x), y: Math.round(pagePoint.y) }
      : null
    const now = Date.now()
    if (now - lastCursorSent >= 40) {
      if (cursorTimer) {
        clearTimeout(cursorTimer)
        cursorTimer = null
      }
      lastCursorSent = now
      awareness.setLocalStateField('cursor', pendingCursor)
      pendingCursor = null
    } else if (!cursorTimer) {
      cursorTimer = setTimeout(flushCursor, 40 - (now - lastCursorSent))
    }
  }

  const destroy = () => {
    if (cursorTimer) clearTimeout(cursorTimer)
    unsubStore()
    yObjects.unobserve(handleYObjectsChange)
    awareness.off('change', emitPeers)
    provider.off('sync', handleSync)
    provider.off('status', handleStatus)
    undoManager.destroy()
    awareness.setLocalState(null)
    provider.destroy()
    doc.destroy()
  }

  return {
    doc,
    yObjects,
    provider,
    awareness,
    undoManager,
    undo: () => {
      if (!readOnly && undoManager.canUndo()) {
        undoManager.undo()
      }
    },
    redo: () => {
      if (!readOnly && undoManager.canRedo()) {
        undoManager.redo()
      }
    },
    canUndo: () => undoManager.canUndo(),
    canRedo: () => undoManager.canRedo(),
    updateCursor,
    destroy,
  }
}
