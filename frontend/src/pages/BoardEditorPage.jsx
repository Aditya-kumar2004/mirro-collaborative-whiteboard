import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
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
import VersionHistoryPanel from '../components/editor/VersionHistoryPanel'
import ExportBoardModal from '../components/editor/ExportBoardModal'
import PageTour from '../components/onboarding/PageTour'
import { ShareBoardModal } from '../components/boards/BoardModals'

const EDITOR_TOUR_STEPS = [
  {
    target: 'ed-top-left',
    title: 'Title, Menu & Export (PNG / SVG / PDF)',
    description:
      'Click the title to rename, star your board, view your role badge, or open the menu (☰) to export as PNG, SVG, or PDF.',
  },
  {
    target: 'ed-left-tools',
    title: 'Drawing & Creation Tools',
    description:
      'Pick Select, Sticky Notes (8 colors), Text, Shapes, Arrows, Draw, Eraser, Frames, Pan, or upload Images.',
  },
  {
    target: 'ed-bottom-tools',
    title: 'Undo, Redo & Zoom',
    description:
      'Use per-user Undo/Redo (your undo never removes a teammate’s work), zoom controls, and Fit to Screen.',
  },
  {
    target: 'ed-top-right',
    title: 'History, Live Sync & Share',
    description:
      'Check the green live status dot, see online collaborator avatars, restore snapshots in Version History, or click Share.',
  },
  {
    target: 'ed-right-tabs',
    title: 'AI Facilitator, Chat & People',
    description:
      'Switch between AI tools (Clustering, Diagrams, Summaries), real-time team Chat with replies & @mentions, and active People.',
  },
]

function BoardEditorPage() {
  const { boardId } = useParams()
  const [searchParams] = useSearchParams()
  const initialAiJobId = searchParams.get('aiJob')
    ? Number(searchParams.get('aiJob'))
    : null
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
  const [historyOpen, setHistoryOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(
    () =>
      Boolean(initialAiJobId) ||
      (typeof window !== 'undefined' ? window.innerWidth >= 768 : true)
  )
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
  const [selectedObjectId, setSelectedObjectId] = useState(null)
  const [selectedNoteIds, setSelectedNoteIds] = useState([])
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
      // Use Inter (sans) as default font for newly created text objects without altering existing shapes
      editor.setStyleForNextShapes(DefaultFontStyle, 'sans')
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
        setSelectedObjectId(
          selectedShapes.length === 1 ? selectedShapes[0].id : null
        )
        setSelectedNoteIds(
          selectedShapes.filter((s) => s.type === 'note').map((s) => s.id)
        )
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

  const handleApplyAiResult = useCallback(
    (jobType, result) => {
      const editor = editorRef.current
      if (!editor || readOnly || !result) return

      const toRichText = (text) => ({
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: String(text || '') }],
          },
        ],
      })

      if (jobType === 'cluster' && Array.isArray(result.clusters)) {
        const existingBounds = editor.getCurrentPageBounds()
        const origin = editor.getViewportPageBounds().center
        const startX = existingBounds
          ? existingBounds.maxX + 140
          : origin.x - 420
        const startY = existingBounds ? existingBounds.minY : origin.y - 260
        const frameGap = 60
        const cols = 2
        const noteW = 200
        const noteH = 200
        const pad = 28

        const framesToCreate = []
        const notesToUpdate = []

        result.clusters.forEach((cluster, idx) => {
          const validIds = (cluster.noteIds || []).filter((id) =>
            editor.store.has(id)
          )
          if (validIds.length === 0) return

          const clusterCol = idx % cols
          const clusterRow = Math.floor(idx / cols)
          const perRow = Math.min(2, validIds.length)
          const rows = Math.ceil(validIds.length / 2)
          const fw = perRow * (noteW + pad) + pad
          const fh = rows * (noteH + pad) + pad + 24

          const fx = startX + clusterCol * (Math.max(fw, 480) + frameGap)
          const fy = startY + clusterRow * (Math.max(fh, 320) + frameGap)
          const frameId = createShapeId()

          framesToCreate.push({
            id: frameId,
            type: 'frame',
            x: fx,
            y: fy,
            props: { w: fw, h: fh, name: cluster.name || 'Cluster' },
          })

          validIds.forEach((noteId, nIdx) => {
            const shape = editor.getShape(noteId)
            if (!shape) return
            const nc = nIdx % 2
            const nr = Math.floor(nIdx / 2)
            const relX = pad + nc * (noteW + pad)
            const relY = pad + 18 + nr * (noteH + pad)

            // Also move any floating text shape sitting on top of this sticky note
            const nx = Number(shape.x ?? 0)
            const ny = Number(shape.y ?? 0)
            const oldParent = shape.parentId
            const overlayTexts = editor
              .getCurrentPageShapes()
              .filter(
                (s) =>
                  s.type === 'text' &&
                  s.parentId === oldParent &&
                  s.x >= nx - 25 &&
                  s.x <= nx + noteW + 25 &&
                  s.y >= ny - 25 &&
                  s.y <= ny + noteH + 25
              )

            notesToUpdate.push({
              id: noteId,
              type: shape.type,
              parentId: frameId,
              x: relX,
              y: relY,
              props: cluster.color ? { color: cluster.color } : {},
            })

            overlayTexts.forEach((tShape) => {
              notesToUpdate.push({
                id: tShape.id,
                type: 'text',
                parentId: frameId,
                x: relX + (tShape.x - nx),
                y: relY + (tShape.y - ny),
              })
            })
          })
        })

        if (framesToCreate.length > 0) editor.createShapes(framesToCreate)
        if (notesToUpdate.length > 0) editor.updateShapes(notesToUpdate)
        if (framesToCreate.length > 0) {
          editor.bringToFront(notesToUpdate.map((n) => n.id))
          editor.select(...framesToCreate.map((f) => f.id))
          editor.zoomToSelection({ animation: { duration: 250 } })
          showNotice(
            `Applied ${framesToCreate.length} AI cluster frame(s) to empty space.`
          )
        }
        return
      }

      if (jobType === 'diagram' && Array.isArray(result.nodes)) {
        const existingBounds = editor.getCurrentPageBounds()
        const origin = editor.getViewportPageBounds().center
        const nodeIdMap = new Map()
        const shapes = []
        const arrows = []

        const minX = Math.min(...result.nodes.map((n) => n.x))
        const minY = Math.min(...result.nodes.map((n) => n.y))
        // Spread nodes out generously so arrow labels never wrap or collide
        const SPACING_SCALE = 1.65
        const anchorX = existingBounds
          ? existingBounds.maxX + 180
          : origin.x - 320
        const anchorY = existingBounds ? existingBounds.minY : origin.y - 200

        result.nodes.forEach((node) => {
          const shapeId = createShapeId()
          const w = Math.max(node.w || 180, 175)
          const h = Math.max(node.h || 90, 88)
          const x = anchorX + (node.x - minX) * SPACING_SCALE
          const y = anchorY + (node.y - minY) * SPACING_SCALE
          nodeIdMap.set(node.id, {
            id: shapeId,
            x,
            y,
            w,
            h,
            cx: x + w / 2,
            cy: y + h / 2,
          })

          if (node.type === 'sticky') {
            shapes.push({
              id: shapeId,
              type: 'note',
              x,
              y,
              props: {
                color: node.color === 'black' ? 'yellow' : node.color || 'yellow',
                richText: toRichText(node.label),
              },
            })
          } else if (node.type === 'text') {
            shapes.push({
              id: shapeId,
              type: 'text',
              x,
              y,
              props: {
                color: node.color || 'black',
                richText: toRichText(node.label),
              },
            })
          } else {
            shapes.push({
              id: shapeId,
              type: 'geo',
              x,
              y,
              props: {
                geo: node.type === 'ellipse' ? 'ellipse' : 'rectangle',
                w,
                h,
                fill: 'semi',
                color: node.color || 'light-blue',
                dash: 'solid',
                size: 'm',
                richText: toRichText(node.label),
              },
            })
          }
        })

        // Connect arrows to box edges and curve bidirectional pairs apart
        const getEdgePoint = (from, to, shift = 0) => {
          const dx = to.cx - from.cx
          const dy = to.cy - from.cy
          if (Math.abs(dx) >= Math.abs(dy)) {
            return {
              x: dx >= 0 ? from.x + from.w : from.x,
              y: from.cy + shift,
            }
          }
          return {
            x: from.cx + shift,
            y: dy >= 0 ? from.y + from.h : from.y,
          }
        }

        const pairCounts = new Map()
        const pairSeen = new Map()
        ;(result.edges || []).forEach((edge) => {
          const key = [edge.from, edge.to].sort().join('::')
          pairCounts.set(key, (pairCounts.get(key) || 0) + 1)
        })

        ;(result.edges || []).forEach((edge) => {
          const from = nodeIdMap.get(edge.from)
          const to = nodeIdMap.get(edge.to)
          if (!from || !to) return

          const key = [edge.from, edge.to].sort().join('::')
          const total = pairCounts.get(key) || 1
          const index = pairSeen.get(key) || 0
          pairSeen.set(key, index + 1)

          // Offset parallel / bidirectional edges so arrows and labels never overlap
          const isMulti = total > 1
          const side = isMulti ? (index % 2 === 0 ? -1 : 1) : 0
          const shift = side * 18
          const bend = side * 36

          arrows.push({
            id: createShapeId(),
            type: 'arrow',
            x: 0,
            y: 0,
            props: {
              start: getEdgePoint(from, to, shift),
              end: getEdgePoint(to, from, shift),
              bend,
              size: 's',
              color: 'black',
              arrowheadEnd: 'arrow',
              richText: edge.label ? toRichText(edge.label) : toRichText(''),
            },
          })
        })

        if (shapes.length > 0) editor.createShapes(shapes)
        if (arrows.length > 0) editor.createShapes(arrows)
        const createdIds = [...shapes.map((s) => s.id), ...arrows.map((a) => a.id)]
        if (createdIds.length > 0) {
          editor.select(...createdIds)
          editor.zoomToSelection({ animation: { duration: 250 } })
        }
        showNotice(
          `Applied diagram (${shapes.length} shapes, ${arrows.length} connectors) in empty space.`
        )
      }
    },
    [readOnly, showNotice]
  )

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
            onOpenHistory={() => setHistoryOpen(true)}
            onExportNote={() => setExportOpen(true)}
          />

          {/* Reconnecting banner when realtime socket is interrupted */}
          {connectionStatus === 'disconnected' && (
            <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2 rounded-full border border-[#B5563A]/30 bg-[#FCF2EE] px-4 py-1 text-xs font-semibold text-[#B5563A] shadow-sm">
              <span className="w-2 h-2 rounded-full bg-[#B5563A] animate-pulse" />
              <span>Offline — edits saved locally, reconnecting…</span>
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
            boardId={board.id}
            initialAiJobId={initialAiJobId}
            selectedObjectId={selectedObjectId}
            selectedNoteIds={selectedNoteIds}
            onApplyAiResult={handleApplyAiResult}
            onFocusObject={(objectId) => {
              const ed = editorRef.current
              if (!ed) return
              if (ed.store.has(objectId)) {
                ed.select(objectId)
                ed.zoomToSelection({ animation: { duration: 250 } })
              } else {
                showNotice('That linked object is no longer on the canvas.')
              }
            }}
            activeTab={rightTab}
            onSelectTab={setRightTab}
            onClose={() => setSidebarOpen(false)}
            members={members}
            currentUser={user}
            boardRole={board.my_role}
            onNotice={showNotice}
          />
        )}
      </div>

      {historyOpen && (
        <VersionHistoryPanel
          board={board}
          onClose={() => setHistoryOpen(false)}
          onNotice={showNotice}
        />
      )}

      {shareOpen && (
        <ShareBoardModal board={board} onClose={() => setShareOpen(false)} />
      )}

      {exportOpen && (
        <ExportBoardModal
          editor={editorInstance}
          boardTitle={board.title}
          selectedCount={selectedCount}
          onClose={() => setExportOpen(false)}
          onNotice={showNotice}
        />
      )}

      <PageTour
        tutorialId="editor"
        steps={EDITOR_TOUR_STEPS}
        enabled={!loading && Boolean(board) && !initialAiJobId}
      />
    </div>
  )
}

export default BoardEditorPage
