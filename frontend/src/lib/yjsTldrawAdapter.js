import * as Y from 'yjs'
import { IndexeddbPersistence } from 'y-indexeddb'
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
 * Connects a tldraw Editor instance to:
 * - Y.Doc / Y.Map('objects')
 * - y-indexeddb local offline persistence
 * - y-websocket live collaboration server
 * With loop-free bidirectional sync, per-user Y.UndoManager, and ~25 Hz live cursors.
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

  // Phase 5: Local offline persistence via y-indexeddb
  const idbPersistence = new IndexeddbPersistence(
    `mirro-yjs-board-${boardId}`,
    doc
  )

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
        const shapes = toPut.filter((r) => r.typeName === 'shape')
        const bindings = toPut.filter((r) => r.typeName === 'binding')
        if (shapes.length > 0) editor.store.put(shapes)
        if (bindings.length > 0) editor.store.put(bindings)
      }
    })
  }

  const hydrateEditorFromYDoc = () => {
    if (yObjects.size === 0) return
    const records = []
    yObjects.forEach((value) => {
      if (value && value.id && value.typeName) {
        records.push(value)
      }
    })
    applyRemoteRecords(records, [])
  }

  // Hydrate immediately from IndexedDB (works offline & across browser refreshes)
  idbPersistence.on('synced', () => {
    hydrateEditorFromYDoc()
  })

  // Track connection + syncing states cleanly
  let wsConnected = false
  let initialServerSynced = false

  const handleSync = (isSynced) => {
    if (isSynced) {
      initialServerSynced = true
      if (yObjects.size > 0) {
        hydrateEditorFromYDoc()
      } else if (!readOnly) {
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
      if (wsConnected) onStatusChange?.('connected')
    } else if (wsConnected) {
      onStatusChange?.('syncing')
    }
  }
  provider.on('sync', handleSync)

  const handleStatus = (event) => {
    if (event.status === 'connected') {
      wsConnected = true
      onStatusChange?.(initialServerSynced ? 'connected' : 'syncing')
    } else if (event.status === 'connecting') {
      wsConnected = false
      onStatusChange?.('connecting')
    } else {
      wsConnected = false
      onStatusChange?.('disconnected')
    }
  }
  provider.on('status', handleStatus)
  onStatusChange?.('connecting')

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
    void idbPersistence.destroy()
    doc.destroy()
  }

  return {
    doc,
    yObjects,
    provider,
    idbPersistence,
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
