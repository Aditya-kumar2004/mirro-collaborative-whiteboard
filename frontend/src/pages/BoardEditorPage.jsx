import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowShapeArrowheadEndStyle,
  ArrowShapeArrowheadStartStyle,
  ArrowShapeKindStyle,
  DefaultColorStyle,
  DefaultDashStyle,
  DefaultFillStyle,
  DefaultFontStyle,
  DefaultHorizontalAlignStyle,
  DefaultSizeStyle,
  DefaultTextAlignStyle,
  GeoShapeGeoStyle,
  Tldraw,
  createShapeId,
} from 'tldraw'
import 'tldraw/tldraw.css'
import { ArrowLeft, AlertCircle, Unlock } from 'lucide-react'
import api from '../lib/api'
import { createYjsTldrawSession } from '../lib/yjsTldrawAdapter'
import { logout, setCredentials } from '../store/authSlice'
import EditorTopBar from '../components/editor/EditorTopBar'
import EditorLeftToolbar from '../components/editor/EditorLeftToolbar'
import EditorBottomToolbar from '../components/editor/EditorBottomToolbar'
import EditorRightSidebar from '../components/editor/EditorRightSidebar'
import EditorStyleBar from '../components/editor/EditorStyleBar'
import LiveCursors from '../components/editor/LiveCursors'
import { ShareBoardModal } from '../components/boards/BoardModals'

function BoardEditorPage() {
  const { boardId } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)
  const editorRef = useRef(null)
  const yjsSessionRef = useRef(null)
  const clipboardRef = useRef(null)

  const [board, setBoard] = useState(null)
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [shareOpen, setShareOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [rightTab, setRightTab] = useState('ai')
  const [activeTool, setActiveTool] = useState('select')
  const [activeColor, setActiveColor] = useState('yellow')
  const [activeFill, setActiveFill] = useState('semi')
  const [activeDash, setActiveDash] = useState('solid')
  const [activeSize, setActiveSize] = useState('m')
  const [activeFont, setActiveFont] = useState('sans')
  const [activeAlign, setActiveAlign] = useState('middle')
  const [activeArrowKind, setActiveArrowKind] = useState('arc')
  const [activeArrowStart, setActiveArrowStart] = useState('none')
  const [activeArrowEnd, setActiveArrowEnd] = useState('arrow')
  const [activeOpacity, setActiveOpacity] = useState(1)
  const [selectedCount, setSelectedCount] = useState(0)
  const [selectionType, setSelectionType] = useState(null)
  const [hasGroupSelected, setHasGroupSelected] = useState(false)
  const [isLockedSelected, setIsLockedSelected] = useState(false)
  const [hasUnlockedSelected, setHasUnlockedSelected] = useState(false)
  const [lockedCount, setLockedCount] = useState(0)
  const [frameName, setFrameName] = useState('')
  const [zoomPercent, setZoomPercent] = useState(100)
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState('connecting')
  const [remotePeers, setRemotePeers] = useState([])
  const [editorInstance, setEditorInstance] = useState(null)

  const showNotice = useCallback((msg) => {
    setNotice(msg)
    setTimeout(() => setNotice(''), 3000)
  }, [])

  // Authenticate and load actual board + workspace collaborators
  useEffect(() => {
    const token = localStorage.getItem('mirro_token')
    if (!token) {
      navigate('/login')
      return
    }

    if (!user) {
      api
        .get('/auth/me')
        .then((res) => dispatch(setCredentials({ user: res.data.user, token })))
        .catch(() => {
          dispatch(logout())
          navigate('/login')
        })
    }

    let cancelled = false
    api
      .get(`/boards/${boardId}`)
      .then((res) => {
        if (cancelled) return
        const loadedBoard = res.data.board
        setBoard(loadedBoard)
        setError('')
        return api.get(`/workspaces/${loadedBoard.workspace_id}`)
      })
      .then((wsRes) => {
        if (!cancelled && wsRes?.data?.workspace?.members) {
          setMembers(wsRes.data.workspace.members)
        }
      })
      .catch((err) => {
        if (cancelled) return
        if (err.response?.status === 401) {
          dispatch(logout())
          navigate('/login')
          return
        }
        setError(
          err.response?.data?.message ||
            'Unable to load this board. Please check your permissions.'
        )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [boardId, navigate, dispatch, user])

  const readOnly =
    board?.my_role === 'viewer' || board?.my_role === 'commenter'

  // Sync read-only mode if role changes
  useEffect(() => {
    const editor = editorRef.current
    if (!editor || !board) return
    editor.updateInstanceState({ isReadonly: readOnly })
  }, [board, readOnly])

  // Start Yjs real-time collaboration session once editor and board are ready
  useEffect(() => {
    const token = localStorage.getItem('mirro_token')
    if (!editorInstance || !board || !token) return

    const session = createYjsTldrawSession({
      editor: editorInstance,
      boardId: board.id,
      token,
      user,
      role: board.my_role,
      readOnly,
      onStatusChange: (status) => setConnectionStatus(status),
      onPeersChange: (peers) => setRemotePeers(peers),
      onHistoryChange: ({ canUndo: u, canRedo: r }) => {
        setCanUndo(u)
        setCanRedo(r)
      },
    })
    yjsSessionRef.current = session

    return () => {
      session.destroy()
      yjsSessionRef.current = null
    }
  }, [editorInstance, board, user, readOnly])

  const handleMount = useCallback(
    (editor) => {
      editorRef.current = editor
      editor.updateInstanceState({ isReadonly: readOnly })
      setEditorInstance(editor)

      const syncEditorState = () => {
        const toolId = editor.getCurrentToolId()
        const geo = editor.getStyleForNextShape(GeoShapeGeoStyle)
        if (toolId === 'select') setActiveTool('select')
        else if (toolId === 'note') setActiveTool('sticky')
        else if (toolId === 'text') setActiveTool('text')
        else if (toolId === 'arrow') setActiveTool('connector')
        else if (toolId === 'frame') setActiveTool('frame')
        else if (toolId === 'hand') setActiveTool('pan')
        else if (toolId === 'geo') {
          setActiveTool(geo === 'ellipse' ? 'ellipse' : 'rect')
        } else {
          setActiveTool(toolId)
        }

        setZoomPercent(Math.round(editor.getZoomLevel() * 100))
        if (!yjsSessionRef.current) {
          setCanUndo(editor.getCanUndo())
          setCanRedo(editor.getCanRedo())
        }
        const selectedShapes = editor.getSelectedShapes()
        setSelectedCount(selectedShapes.length)
        setHasGroupSelected(selectedShapes.some((s) => s.type === 'group'))
        setIsLockedSelected(
          selectedShapes.length > 0 && selectedShapes.every((s) => s.isLocked)
        )
        setHasUnlockedSelected(selectedShapes.some((s) => !s.isLocked))
        setLockedCount(
          editor.getCurrentPageShapes().filter((s) => s.isLocked).length
        )

        if (selectedShapes.length === 0) {
          setSelectionType(null)
          setFrameName('')
        } else if (selectedShapes.length === 1) {
          const single = selectedShapes[0]
          setSelectionType(single.type)
          if (single.type === 'frame') {
            setFrameName(single.props?.name || 'Frame')
          } else {
            setFrameName('')
          }
        } else {
          setSelectionType('multi')
          setFrameName('')
        }

        const sharedColor = editor.getStyleForNextShape(DefaultColorStyle)
        const sharedFill = editor.getStyleForNextShape(DefaultFillStyle)
        const sharedDash = editor.getStyleForNextShape(DefaultDashStyle)
        const sharedSize = editor.getStyleForNextShape(DefaultSizeStyle)
        const sharedFont = editor.getStyleForNextShape(DefaultFontStyle)
        const sharedHAlign = editor.getStyleForNextShape(
          DefaultHorizontalAlignStyle
        )
        const sharedTAlign = editor.getStyleForNextShape(DefaultTextAlignStyle)
        const sharedArrowKind = editor.getStyleForNextShape(ArrowShapeKindStyle)
        const sharedArrowStart = editor.getStyleForNextShape(
          ArrowShapeArrowheadStartStyle
        )
        const sharedArrowEnd = editor.getStyleForNextShape(
          ArrowShapeArrowheadEndStyle
        )
        if (sharedColor) setActiveColor(sharedColor)
        if (sharedFill) setActiveFill(sharedFill)
        if (sharedDash) setActiveDash(sharedDash)
        if (sharedSize) setActiveSize(sharedSize)
        if (sharedFont) setActiveFont(sharedFont)
        if (sharedTAlign) setActiveAlign(sharedTAlign)
        else if (sharedHAlign) setActiveAlign(sharedHAlign)
        if (sharedArrowKind) setActiveArrowKind(sharedArrowKind)
        if (sharedArrowStart) setActiveArrowStart(sharedArrowStart)
        if (sharedArrowEnd) setActiveArrowEnd(sharedArrowEnd)
      }

      syncEditorState()
      const unsub = editor.store.listen(syncEditorState, {
        source: 'user',
        scope: 'all',
      })

      return () => {
        unsub()
      }
    },
    [readOnly]
  )

  const handleSelectTool = useCallback(
    (tool) => {
      const editor = editorRef.current
      if (!editor) return
      if (readOnly && tool !== 'select' && tool !== 'pan') {
        showNotice('Read-only access: only Owners and Editors can draw.')
        return
      }

      switch (tool) {
        case 'select':
          editor.setCurrentTool('select')
          break
        case 'sticky':
          editor.setCurrentTool('note')
          break
        case 'text':
          editor.setCurrentTool('text')
          break
        case 'rect':
          editor.setStyleForNextShapes(GeoShapeGeoStyle, 'rectangle')
          editor.setCurrentTool('geo')
          break
        case 'ellipse':
          editor.setStyleForNextShapes(GeoShapeGeoStyle, 'ellipse')
          editor.setCurrentTool('geo')
          break
        case 'connector':
          editor.setCurrentTool('arrow')
          break
        case 'frame':
          editor.setCurrentTool('frame')
          break
        case 'pan':
          editor.setCurrentTool('hand')
          break
        case 'draw':
          editor.setCurrentTool('draw')
          break
        case 'highlight':
          editor.setCurrentTool('highlight')
          break
        case 'eraser':
          editor.setCurrentTool('eraser')
          break
        case 'laser':
          editor.setCurrentTool('laser')
          break
        default:
          editor.setCurrentTool('select')
      }
      setActiveTool(tool)
    },
    [readOnly, showNotice]
  )

  async function handleRename(newTitle) {
    try {
      const res = await api.patch(`/boards/${board.id}`, { title: newTitle })
      setBoard(res.data.board)
      showNotice('Board title saved.')
    } catch (err) {
      showNotice(err.response?.data?.message || 'Unable to rename board.')
    }
  }

  async function handleToggleStar() {
    try {
      const res = await api.patch(`/boards/${board.id}`, {
        is_starred: !board.is_starred,
      })
      setBoard(res.data.board)
    } catch (err) {
      showNotice(err.response?.data?.message || 'Unable to update star.')
    }
  }

  function handleChangeColor(colorId) {
    const editor = editorRef.current
    if (!editor || readOnly) return
    editor.setStyleForNextShapes(DefaultColorStyle, colorId)
    if (editor.getSelectedShapeIds().length > 0) {
      editor.setStyleForSelectedShapes(DefaultColorStyle, colorId)
    }
    setActiveColor(colorId)
  }

  function handleChangeFill(fillId) {
    const editor = editorRef.current
    if (!editor || readOnly) return
    editor.setStyleForNextShapes(DefaultFillStyle, fillId)
    if (editor.getSelectedShapeIds().length > 0) {
      editor.setStyleForSelectedShapes(DefaultFillStyle, fillId)
    }
    setActiveFill(fillId)
  }

  function handleChangeDash(dashId) {
    const editor = editorRef.current
    if (!editor || readOnly) return
    editor.setStyleForNextShapes(DefaultDashStyle, dashId)
    if (editor.getSelectedShapeIds().length > 0) {
      editor.setStyleForSelectedShapes(DefaultDashStyle, dashId)
    }
    setActiveDash(dashId)
  }

  function handleSelectGeoShape(geoId) {
    const editor = editorRef.current
    if (!editor || readOnly) return
    editor.setStyleForNextShapes(GeoShapeGeoStyle, geoId)
    editor.setCurrentTool('geo')
    setActiveTool(geoId === 'ellipse' ? 'ellipse' : 'rect')
  }

  function handleChangeSize(sizeId) {
    const editor = editorRef.current
    if (!editor || readOnly) return
    editor.setStyleForNextShapes(DefaultSizeStyle, sizeId)
    if (editor.getSelectedShapeIds().length > 0) {
      editor.setStyleForSelectedShapes(DefaultSizeStyle, sizeId)
    }
    setActiveSize(sizeId)
  }

  function handleChangeOpacity(val) {
    const editor = editorRef.current
    if (!editor || readOnly) return
    editor.setOpacityForNextShapes(val)
    if (editor.getSelectedShapeIds().length > 0) {
      editor.setOpacityForSelectedShapes(val)
    }
    setActiveOpacity(val)
  }

  function handleChangeFont(fontId) {
    const editor = editorRef.current
    if (!editor || readOnly) return
    editor.setStyleForNextShapes(DefaultFontStyle, fontId)
    if (editor.getSelectedShapeIds().length > 0) {
      editor.setStyleForSelectedShapes(DefaultFontStyle, fontId)
    }
    setActiveFont(fontId)
  }

  function handleChangeAlign(alignId) {
    const editor = editorRef.current
    if (!editor || readOnly) return
    const selected = editor.getSelectedShapes()
    if (selected.some((s) => s.type === 'text')) {
      editor.setStyleForSelectedShapes(DefaultTextAlignStyle, alignId)
    }
    if (selected.some((s) => s.type === 'note' || s.type === 'geo')) {
      editor.setStyleForSelectedShapes(DefaultHorizontalAlignStyle, alignId)
    }
    editor.setStyleForNextShapes(DefaultTextAlignStyle, alignId)
    editor.setStyleForNextShapes(DefaultHorizontalAlignStyle, alignId)
    setActiveAlign(alignId)
  }

  function handleChangeArrowKind(kindId) {
    const editor = editorRef.current
    if (!editor || readOnly) return
    editor.setStyleForNextShapes(ArrowShapeKindStyle, kindId)
    if (editor.getSelectedShapeIds().length > 0) {
      editor.setStyleForSelectedShapes(ArrowShapeKindStyle, kindId)
    }
    setActiveArrowKind(kindId)
  }

  function handleChangeArrowStart(headId) {
    const editor = editorRef.current
    if (!editor || readOnly) return
    editor.setStyleForNextShapes(ArrowShapeArrowheadStartStyle, headId)
    if (editor.getSelectedShapeIds().length > 0) {
      editor.setStyleForSelectedShapes(ArrowShapeArrowheadStartStyle, headId)
    }
    setActiveArrowStart(headId)
  }

  function handleChangeArrowEnd(headId) {
    const editor = editorRef.current
    if (!editor || readOnly) return
    editor.setStyleForNextShapes(ArrowShapeArrowheadEndStyle, headId)
    if (editor.getSelectedShapeIds().length > 0) {
      editor.setStyleForSelectedShapes(ArrowShapeArrowheadEndStyle, headId)
    }
    setActiveArrowEnd(headId)
  }

  function handleRenameFrame(nextName) {
    const editor = editorRef.current
    if (!editor || readOnly) return
    const frame = editor.getSelectedShapes().find((s) => s.type === 'frame')
    if (!frame) return
    editor.updateShape({
      id: frame.id,
      type: 'frame',
      props: { name: nextName },
    })
    setFrameName(nextName)
  }

  const handleDuplicateSelected = useCallback(() => {
    const editor = editorRef.current
    if (!editor || readOnly) return
    const unlockedIds = editor
      .getSelectedShapes()
      .filter((s) => !s.isLocked)
      .map((s) => s.id)
    if (unlockedIds.length > 0) {
      editor.duplicateShapes(unlockedIds)
    } else if (editor.getSelectedShapeIds().length > 0) {
      showNotice('Unlock objects before duplicating.')
    }
  }, [readOnly, showNotice])

  const handleGroupSelected = useCallback(() => {
    const editor = editorRef.current
    if (!editor || readOnly) return
    const unlockedIds = editor
      .getSelectedShapes()
      .filter((s) => !s.isLocked)
      .map((s) => s.id)
    if (unlockedIds.length > 1) {
      editor.groupShapes(unlockedIds)
    }
  }, [readOnly])

  const handleUngroupSelected = useCallback(() => {
    const editor = editorRef.current
    if (!editor || readOnly) return
    const ids = editor
      .getSelectedShapes()
      .filter((s) => !s.isLocked)
      .map((s) => s.id)
    if (ids.length > 0) {
      editor.ungroupShapes(ids)
    }
  }, [readOnly])

  const handleDeleteSelected = useCallback(() => {
    const editor = editorRef.current
    if (!editor || readOnly) return
    const unlockedIds = editor
      .getSelectedShapes()
      .filter((s) => !s.isLocked)
      .map((s) => s.id)
    if (unlockedIds.length > 0) {
      editor.deleteShapes(unlockedIds)
    } else if (editor.getSelectedShapeIds().length > 0) {
      showNotice('Unlock objects before deleting.')
    }
  }, [readOnly, showNotice])

  const handleToggleLockSelected = useCallback(() => {
    const editor = editorRef.current
    if (!editor || readOnly) return
    const selected = editor.getSelectedShapes()
    if (selected.length === 0) return
    const allLocked = selected.every((s) => s.isLocked)
    editor.toggleLock(selected.map((s) => s.id))
    showNotice(allLocked ? 'Selection unlocked.' : 'Selection locked.')
  }, [readOnly, showNotice])

  const handleUnlockAll = useCallback(() => {
    const editor = editorRef.current
    if (!editor || readOnly) return
    const lockedIds = editor
      .getCurrentPageShapes()
      .filter((s) => s.isLocked)
      .map((s) => s.id)
    if (lockedIds.length === 0) return
    editor.toggleLock(lockedIds)
    editor.select(...lockedIds)
    showNotice(`Unlocked ${lockedIds.length} object(s).`)
  }, [readOnly, showNotice])

  const handleArrangeSelected = useCallback(
    (action) => {
      const editor = editorRef.current
      if (!editor || readOnly) return
      const ids = editor
        .getSelectedShapes()
        .filter((s) => !s.isLocked)
        .map((s) => s.id)
      if (ids.length === 0) return
      if (action === 'front') editor.bringToFront(ids)
      else if (action === 'forward') editor.bringForward(ids)
      else if (action === 'backward') editor.sendBackward(ids)
      else if (action === 'back') editor.sendToBack(ids)
    },
    [readOnly]
  )

  const handleAlignSelected = useCallback(
    (operation) => {
      const editor = editorRef.current
      if (!editor || readOnly) return
      const ids = editor
        .getSelectedShapes()
        .filter((s) => !s.isLocked)
        .map((s) => s.id)
      if (ids.length < 2) return
      editor.alignShapes(ids, operation)
    },
    [readOnly]
  )

  const handleDistributeSelected = useCallback(
    (operation) => {
      const editor = editorRef.current
      if (!editor || readOnly) return
      const ids = editor
        .getSelectedShapes()
        .filter((s) => !s.isLocked)
        .map((s) => s.id)
      if (ids.length < 3) return
      editor.distributeShapes(ids, operation)
    },
    [readOnly]
  )

  const handleCopySelected = useCallback(() => {
    const editor = editorRef.current
    if (!editor) return false
    const ids = editor.getSelectedShapeIds()
    if (ids.length === 0) return false
    const content = editor.getContentFromCurrentPage(ids)
    if (!content) return false
    clipboardRef.current = content
    return true
  }, [])

  const handleCutSelected = useCallback(() => {
    const editor = editorRef.current
    if (!editor || readOnly) return
    if (handleCopySelected()) {
      handleDeleteSelected()
    }
  }, [readOnly, handleCopySelected, handleDeleteSelected])

  const handlePasteClipboard = useCallback(() => {
    const editor = editorRef.current
    if (!editor || readOnly || !clipboardRef.current) return
    const bounds = editor.getViewportPageBounds()
    const offset = 28
    editor.putContentOntoCurrentPage(clipboardRef.current, {
      preserveIds: false,
      select: true,
      point: { x: bounds.center.x + offset, y: bounds.center.y + offset },
    })
  }, [readOnly])

  // Keyboard shortcuts (Ctrl/Cmd + A/C/X/V/D/Z/Shift+Z/G/Shift+G, Delete, Escape)
  useEffect(() => {
    if (!board) return

    const onKeyDown = (e) => {
      const editor = editorRef.current
      if (!editor) return

      const target = e.target
      const tag = target?.tagName?.toLowerCase()
      const isTyping =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable ||
        editor.getEditingShapeId() !== null

      if (isTyping) return

      const mod = e.ctrlKey || e.metaKey
      const key = e.key.toLowerCase()

      if (key === 'escape') {
        editor.selectNone()
        return
      }

      if (mod && key === 'a') {
        e.preventDefault()
        editor.selectAll()
        return
      }

      if (mod && key === 'c') {
        if (handleCopySelected()) {
          e.preventDefault()
          showNotice('Copied to clipboard.')
        }
        return
      }

      if (readOnly) return

      if (mod && key === 'x') {
        e.preventDefault()
        handleCutSelected()
        return
      }

      if (mod && key === 'v') {
        if (clipboardRef.current) {
          e.preventDefault()
          handlePasteClipboard()
        }
        return
      }

      if (mod && key === 'd') {
        e.preventDefault()
        handleDuplicateSelected()
        return
      }

      if (mod && key === 'z' && !e.shiftKey) {
        e.preventDefault()
        if (yjsSessionRef.current) yjsSessionRef.current.undo()
        else editor.undo()
        return
      }

      if ((mod && key === 'z' && e.shiftKey) || (mod && key === 'y')) {
        e.preventDefault()
        if (yjsSessionRef.current) yjsSessionRef.current.redo()
        else editor.redo()
        return
      }

      if (mod && key === 'g' && !e.shiftKey) {
        e.preventDefault()
        handleGroupSelected()
        return
      }

      if (mod && key === 'g' && e.shiftKey) {
        e.preventDefault()
        handleUngroupSelected()
        return
      }

      if (key === 'delete' || key === 'backspace') {
        if (editor.getSelectedShapeIds().length > 0) {
          e.preventDefault()
          handleDeleteSelected()
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    board,
    readOnly,
    handleCopySelected,
    handleCutSelected,
    handlePasteClipboard,
    handleDuplicateSelected,
    handleDeleteSelected,
    handleGroupSelected,
    handleUngroupSelected,
    showNotice,
  ])

  function handleQuickAddSticky(colorId) {
    const editor = editorRef.current
    if (!editor || readOnly) return
    const safeColor = colorId === 'white' ? 'grey' : colorId
    editor.setStyleForNextShapes(DefaultColorStyle, safeColor)
    const center = editor.getViewportPageBounds().center
    const offset = Math.floor(Math.random() * 48) - 24
    const id = createShapeId()
    editor.createShape({
      id,
      type: 'note',
      x: center.x - 100 + offset,
      y: center.y - 100 + offset,
      props: {
        color: safeColor,
      },
    })
    editor.select(id)
    editor.setCurrentTool('select')
    setActiveColor(safeColor)
    setActiveTool('select')
  }

  function handleQuickAddCard() {
    const editor = editorRef.current
    if (!editor || readOnly) return
    const center = editor.getViewportPageBounds().center
    const x = center.x - 140
    const y = center.y - 160
    const bodyId = createShapeId()
    const headerId = createShapeId()
    const cardColor = activeColor === 'black' || activeColor === 'grey' ? 'light-blue' : activeColor

    editor.createShapes([
      {
        id: bodyId,
        type: 'geo',
        x,
        y,
        props: {
          geo: 'rectangle',
          w: 280,
          h: 320,
          fill: 'semi',
          color: cardColor,
          dash: 'solid',
          size: 'm',
        },
      },
      {
        id: headerId,
        type: 'geo',
        x,
        y,
        props: {
          geo: 'rectangle',
          w: 280,
          h: 52,
          fill: 'semi',
          color: cardColor,
          dash: 'solid',
          size: 'm',
          align: 'start',
          verticalAlign: 'middle',
          richText: {
            type: 'doc',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'My best ideas' }],
              },
            ],
          },
        },
      },
    ])

    editor.select(bodyId, headerId)
    editor.setCurrentTool('select')
    setActiveTool('select')
    showNotice('Titled card added — double-click the header to edit!')
  }

  async function handleUploadImage(files) {
    const editor = editorRef.current
    if (!editor || readOnly || !files.length) return
    try {
      const point = editor.getViewportPageBounds().center
      await editor.putExternalContent({
        type: 'files',
        files,
        point,
        ignoreParent: false,
      })
      showNotice('Image added to board.')
    } catch {
      showNotice('Unable to insert that image. Try PNG, JPG, or SVG.')
    }
  }

  function handleSelectRightTab(tab) {
    if (sidebarOpen && rightTab === tab) {
      setSidebarOpen(false)
    } else {
      setRightTab(tab)
      setSidebarOpen(true)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center p-6">
        <div className="rounded-2xl border border-[#E8E6E0] bg-white px-8 py-6 text-sm font-medium text-[#4F4F49]">
          Loading whiteboard...
        </div>
      </div>
    )
  }

  if (error || !board) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#E8E6E0] bg-white p-8 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-[#F4DDD3] text-[#B5563A] flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-[#222222]">
            Cannot open board
          </h1>
          <p className="text-sm text-[#555550]">
            {error || 'This board could not be found.'}
          </p>
          <Link
            to="/boards"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1F4D3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16382A]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Boards</span>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#FAF8F4] flex flex-col">
      {/* Toast Notification */}
      {notice && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-full border border-[#1F4D3A]/25 bg-[#1F4D3A] px-4 py-1.5 text-xs font-semibold text-[#FAF8F4] shadow-md">
          {notice}
        </div>
      )}

      {/* Main Editor Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Infinite tldraw Canvas Container */}
        <div
          className="mirro-editor relative flex-1 min-w-0 h-full"
          data-tool={activeTool}
          onPointerMove={(e) => {
            const editor = editorRef.current
            const session = yjsSessionRef.current
            if (!editor || !session) return
            const pagePoint = editor.screenToPage({ x: e.clientX, y: e.clientY })
            session.updateCursor(pagePoint)
          }}
          onPointerLeave={() => {
            yjsSessionRef.current?.updateCursor(null)
          }}
        >
          <EditorTopBar
            board={board}
            members={members}
            remotePeers={remotePeers}
            connectionStatus={connectionStatus}
            user={user}
            savingLabel={readOnly ? 'Read-only' : 'Live sync'}
            rightTab={rightTab}
            sidebarOpen={sidebarOpen}
            onSelectRightTab={handleSelectRightTab}
            onToggleSidebar={() => setSidebarOpen((o) => !o)}
            onRename={handleRename}
            onToggleStar={handleToggleStar}
            onOpenShare={() => setShareOpen(true)}
            onExportNote={() =>
              showNotice('PNG, SVG, and PDF export will be added in Phase 6.')
            }
          />

          {/* Reconnecting banner when realtime socket is interrupted */}
          {connectionStatus === 'disconnected' && (
            <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2 rounded-full border border-[#B5563A]/30 bg-[#FCF2EE] px-4 py-1 text-xs font-semibold text-[#B5563A] shadow-sm">
              <span className="w-2 h-2 rounded-full bg-[#B5563A] animate-pulse" />
              <span>Connection lost — reconnecting to realtime server…</span>
            </div>
          )}

          <Tldraw
            hideUi
            persistenceKey={`mirro-board-${board.id}`}
            onMount={handleMount}
          />

          <LiveCursors peers={remotePeers} editor={editorInstance} />

          {/* Floating Unlock All pill whenever locked objects exist on the page */}
          {!readOnly && lockedCount > 0 && (
            <button
              type="button"
              onClick={handleUnlockAll}
              title="Unlock all locked objects on this board"
              className="absolute bottom-4 left-20 z-20 inline-flex items-center gap-1.5 rounded-full border border-[#B5563A]/35 bg-white/95 px-3.5 py-2 text-xs font-semibold text-[#B5563A] shadow-[0_6px_18px_rgba(34,34,34,0.1)] hover:bg-[#FCF2EE] cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Unlock All ({lockedCount})</span>
            </button>
          )}

          <EditorLeftToolbar
            activeTool={activeTool}
            activeColor={activeColor}
            readOnly={readOnly}
            onSelectTool={handleSelectTool}
            onQuickAddSticky={handleQuickAddSticky}
            onSelectGeoShape={handleSelectGeoShape}
            onQuickAddCard={handleQuickAddCard}
            onUploadImage={handleUploadImage}
          />

          {!readOnly &&
            (selectedCount > 0 ||
              [
                'sticky',
                'rect',
                'ellipse',
                'text',
                'connector',
                'draw',
                'highlight',
              ].includes(activeTool)) && (
              <EditorStyleBar
                selectionType={selectionType}
                selectedCount={selectedCount}
                hasGroupSelected={hasGroupSelected}
                isLockedSelected={isLockedSelected}
                hasUnlockedSelected={hasUnlockedSelected}
                frameName={frameName}
                activeTool={activeTool}
                activeColor={activeColor}
                activeFill={activeFill}
                activeDash={activeDash}
                activeSize={activeSize}
                activeFont={activeFont}
                activeAlign={activeAlign}
                activeArrowKind={activeArrowKind}
                activeArrowStart={activeArrowStart}
                activeArrowEnd={activeArrowEnd}
                activeOpacity={activeOpacity}
                showFill={
                  activeTool === 'rect' ||
                  activeTool === 'ellipse' ||
                  selectedCount > 0
                }
                onChangeColor={handleChangeColor}
                onChangeFill={handleChangeFill}
                onChangeDash={handleChangeDash}
                onChangeSize={handleChangeSize}
                onChangeFont={handleChangeFont}
                onChangeAlign={handleChangeAlign}
                onChangeArrowKind={handleChangeArrowKind}
                onChangeArrowStart={handleChangeArrowStart}
                onChangeArrowEnd={handleChangeArrowEnd}
                onChangeOpacity={handleChangeOpacity}
                onRenameFrame={handleRenameFrame}
                onArrange={handleArrangeSelected}
                onAlignShapes={handleAlignSelected}
                onDistributeShapes={handleDistributeSelected}
                onToggleLock={handleToggleLockSelected}
                onDuplicate={handleDuplicateSelected}
                onGroup={handleGroupSelected}
                onUngroup={handleUngroupSelected}
                onDeleteSelected={handleDeleteSelected}
              />
            )}

          <EditorBottomToolbar
            zoomPercent={zoomPercent}
            canUndo={canUndo}
            canRedo={canRedo}
            activeTool={activeTool}
            readOnly={readOnly}
            onUndo={() => {
              if (yjsSessionRef.current) yjsSessionRef.current.undo()
              else editorRef.current?.undo()
            }}
            onRedo={() => {
              if (yjsSessionRef.current) yjsSessionRef.current.redo()
              else editorRef.current?.redo()
            }}
            onZoomIn={() => {
              const ed = editorRef.current
              if (!ed) return
              ed.zoomIn(ed.getViewportScreenCenter(), {
                animation: { duration: 150 },
              })
              setZoomPercent(Math.round(ed.getZoomLevel() * 100))
            }}
            onZoomOut={() => {
              const ed = editorRef.current
              if (!ed) return
              ed.zoomOut(ed.getViewportScreenCenter(), {
                animation: { duration: 150 },
              })
              setZoomPercent(Math.round(ed.getZoomLevel() * 100))
            }}
            onZoomFit={() => {
              const ed = editorRef.current
              if (!ed) return
              ed.zoomToFit({ animation: { duration: 200 } })
              setZoomPercent(Math.round(ed.getZoomLevel() * 100))
            }}
            onResetZoom={() => {
              const ed = editorRef.current
              if (!ed) return
              ed.resetZoom(ed.getViewportScreenCenter(), {
                animation: { duration: 150 },
              })
              setZoomPercent(100)
            }}
            onSelectTool={handleSelectTool}
          />

          {readOnly && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 rounded-full border border-[#E2DFD7] bg-white/95 px-3.5 py-1 text-xs font-semibold text-[#555550] shadow-xs">
              Viewing as <span className="capitalize">{board.my_role}</span> —
              canvas is read-only
            </div>
          )}
        </div>

        {sidebarOpen && (
          <EditorRightSidebar
            activeTab={rightTab}
            onSelectTab={setRightTab}
            members={members}
            currentUser={user}
            boardRole={board.my_role}
            onNotice={showNotice}
          />
        )}
      </div>

      {shareOpen && (
        <ShareBoardModal board={board} onClose={() => setShareOpen(false)} />
      )}
    </div>
  )
}

export default BoardEditorPage
