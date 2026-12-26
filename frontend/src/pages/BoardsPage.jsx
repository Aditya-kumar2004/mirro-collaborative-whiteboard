import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  Folder,
  FolderInput,
  Layers,
  LayoutGrid,
  List,
  LogOut,
  Menu,
  Monitor,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Settings,
  Share2,
  Star,
  Trash2,
  Users,
} from 'lucide-react'
import api from '../lib/api'
import { logout, setCredentials } from '../store/authSlice'
import { formatRelativeTime } from '../lib/workspaceStyles'
import DashboardSidebar from '../components/dashboard/DashboardSidebar'
import BoardThumbnail from '../components/dashboard/BoardThumbnail'
import BoardsEmptyState from '../components/boards/BoardsEmptyState'
import Pagination from '../components/common/Pagination'
import PageTour from '../components/onboarding/PageTour'

const BOARDS_TOUR_STEPS = [
  {
    target: 'boards-create-btn',
    title: 'Create a Board',
    description:
      'Start from a blank canvas or template and invite your team to collaborate live.',
  },
  {
    target: 'boards-tabs',
    title: 'Organize & Filter Tabs',
    description:
      'Switch between My Boards, Shared with Me, Starred, Recent, and All Boards.',
  },
  {
    target: 'boards-filters',
    title: 'Workspace Filter & Search',
    description:
      'Narrow down boards by workspace, template, or keyword in seconds.',
  },
  {
    target: 'boards-overview',
    title: 'Board Overview',
    description:
      'Track your total owned, shared, and starred boards from real PostgreSQL counts.',
  },
]
import {
  CreateBoardModal,
  DeleteBoardModal,
  MoveBoardModal,
  RenameBoardModal,
  ShareBoardModal,
} from '../components/boards/BoardModals'

const BOARDS_PAGE_SIZE = 9

function BoardsPage() {
  const { workspaceId: routeWorkspaceId } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)
  const searchRef = useRef(null)

  const [boards, setBoards] = useState([])
  const [workspaces, setWorkspaces] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('mine') // 'mine' | 'shared' | 'starred' | 'recent' | 'all'
  const [workspaceFilter, setWorkspaceFilter] = useState(routeWorkspaceId || '')
  const [templateFilter, setTemplateFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState('grid') // 'grid' | 'list'
  const [page, setPage] = useState(1)
  const [openMenuId, setOpenMenuId] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [modal, setModal] = useState(null) // 'create' | 'rename' | 'move' | 'delete' | 'share'
  const [targetBoard, setTargetBoard] = useState(null)

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const refreshBoards = useCallback(async () => {
    const res = await api.get('/boards', {
      params: {
        ...(workspaceFilter ? { workspaceId: workspaceFilter } : {}),
        ...(templateFilter ? { template: templateFilter } : {}),
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
      },
    })
    setBoards(res.data.boards || [])
  }, [workspaceFilter, templateFilter, searchQuery])

  // Load user profile & workspaces on mount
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
    api
      .get('/workspaces')
      .then((res) => setWorkspaces(res.data.workspaces || []))
      .catch(() => {})
  }, [dispatch, navigate, user])

  // Load boards whenever filters/search change (debounced)
  useEffect(() => {
    const token = localStorage.getItem('mirro_token')
    if (!token) return
    let cancelled = false
    const timer = setTimeout(() => {
      api
        .get('/boards', {
          params: {
            ...(workspaceFilter ? { workspaceId: workspaceFilter } : {}),
            ...(templateFilter ? { template: templateFilter } : {}),
            ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
          },
        })
        .then((res) => {
          if (!cancelled) setBoards(res.data.boards || [])
        })
        .catch((err) => {
          if (cancelled) return
          if (err.response?.status === 401) {
            dispatch(logout())
            navigate('/login')
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 200)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [workspaceFilter, templateFilter, searchQuery, dispatch, navigate])

  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Close 3-dot menu on outside click
  useEffect(() => {
    if (!openMenuId) return
    const close = () => setOpenMenuId(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [openMenuId])

  async function handleCreateBoard(payload) {
    const res = await api.post('/boards', payload)
    const created = res.data.board
    navigate(`/boards/${created.id}`)
  }

  async function handleRenameBoard(id, payload) {
    await api.patch(`/boards/${id}`, payload)
    await refreshBoards()
    showToast('Board renamed successfully.')
  }

  async function handleMoveBoard(id, workspace_id) {
    await api.patch(`/boards/${id}`, { workspace_id })
    await refreshBoards()
    showToast('Board moved successfully.')
  }

  async function handleDuplicateBoard(board) {
    try {
      await api.post(`/boards/${board.id}/duplicate`)
      await refreshBoards()
      showToast(`Duplicated “${board.title}”.`)
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to duplicate board.')
    }
  }

  async function handleDeleteBoard(id) {
    await api.delete(`/boards/${id}`)
    setBoards((prev) => prev.filter((b) => b.id !== id))
    showToast('Board deleted successfully.')
  }

  async function handleToggleStar(board) {
    try {
      const res = await api.patch(`/boards/${board.id}`, {
        is_starred: !board.is_starred,
      })
      const updated = res.data.board
      setBoards((prev) => prev.map((b) => (b.id === board.id ? updated : b)))
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to update favourite.')
    }
  }

  function handleSidebarSelect(tabId) {
    if (tabId === 'boards') return
    navigate('/dashboard', { state: { tab: tabId } })
  }

  function handleLogout() {
    dispatch(logout())
    navigate('/login')
  }

  const displayName = user
    ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Mirro User'
    : 'Mirro User'
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const myBoards = boards.filter((b) => b.is_owner)
  const sharedBoards = boards.filter((b) => !b.is_owner)
  const starredBoards = boards.filter((b) => b.is_starred)
  const recentBoards = [...boards].sort(
    (a, b) => new Date(b.updated_at) - new Date(a.updated_at)
  )

  const displayedBoards =
    activeTab === 'mine'
      ? myBoards
      : activeTab === 'shared'
        ? sharedBoards
        : activeTab === 'starred'
          ? starredBoards
          : activeTab === 'recent'
            ? recentBoards
            : boards
  const totalPages = Math.max(
    1,
    Math.ceil(displayedBoards.length / BOARDS_PAGE_SIZE)
  )
  const safePage = Math.min(page, totalPages)
  const pagedBoards = displayedBoards.slice(
    (safePage - 1) * BOARDS_PAGE_SIZE,
    safePage * BOARDS_PAGE_SIZE
  )

  const tabs = [
    { id: 'mine', label: `My Boards (${myBoards.length})`, icon: Monitor },
    { id: 'shared', label: `Shared with Me (${sharedBoards.length})`, icon: Users },
    { id: 'starred', label: `Starred (${starredBoards.length})`, icon: Star },
    { id: 'recent', label: `Recent (${recentBoards.length})`, icon: Clock },
    { id: 'all', label: `All Boards (${boards.length})`, icon: LayoutGrid },
  ]

  const canCreate = workspaces.some(
    (ws) => ws.my_role === 'owner' || ws.my_role === 'editor'
  )

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#222222] flex">
      <DashboardSidebar
        activeTab="boards"
        onSelectTab={handleSidebarSelect}
        unreadCount={0}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-[#E8E6E0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#222222] hover:bg-[#ECEAE4]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <span className="hidden md:block text-sm font-medium text-[#4A4A46] shrink-0">
              Collaborative Whiteboard with AI
            </span>

            <div className="relative flex-1 max-w-md md:ml-4">
              <Search className="w-4 h-4 text-[#6B6B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search workspaces, boards, or people..."
                className="w-full rounded-lg border border-[#E2DFD7] bg-white pl-10 pr-14 py-2 text-sm text-[#222222] placeholder:text-[#8A8A82] outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/10"
              />
              <span className="hidden sm:inline-flex items-center gap-1 absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[#6B6B65]">
                <kbd className="rounded border border-[#E2DFD7] bg-[#FAF8F4] px-1.5 py-0.5">
                  Ctrl
                </kbd>
                <kbd className="rounded border border-[#E2DFD7] bg-[#FAF8F4] px-1.5 py-0.5">
                  K
                </kbd>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleSidebarSelect('notifications')}
              className="p-2 rounded-lg text-[#222222] hover:bg-[#ECEAE4] transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" strokeWidth={1.8} />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2.5 rounded-full pl-1 pr-2 py-1 hover:bg-[#ECEAE4] transition-colors cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full bg-[#1F4D3A] text-white text-xs font-bold flex items-center justify-center">
                  {initials}
                </span>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-[13px] font-semibold text-[#222222]">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-[#6B6B65]">
                    {user?.email || 'Member'}
                  </p>
                </div>
                <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-[#6B6B65]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-[#E8E6E0] bg-white shadow-lg py-1.5 z-40">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false)
                      navigate('/settings')
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-[#222222] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    Account Settings
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-[#B5563A] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          {toast && (
            <div className="mb-4 rounded-lg border border-[#1F4D3A]/25 bg-[#DCE9D9]/70 px-4 py-2.5 text-sm font-medium text-[#1F4D3A]">
              {toast}
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Primary Left Column */}
            <div className="xl:col-span-9 space-y-5">
              {/* Heading Row */}
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-heading text-3xl sm:text-[2.25rem] font-bold text-[#222222] leading-tight">
                    Boards
                  </h1>
                  <p className="mt-1 text-sm text-[#555550]">
                    Create, manage and collaborate on your whiteboards.
                  </p>
                </div>

                <button
                  type="button"
                  data-tour="boards-create-btn"
                  onClick={() =>
                    workspaces.length > 0
                      ? setModal('create')
                      : navigate('/dashboard', { state: { tab: 'workspaces' } })
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1F4D3A] px-4 py-2.5 text-sm font-semibold text-[#FAF8F4] hover:bg-[#16382A] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Board</span>
                </button>
              </div>

              {/* Navigation Tabs */}
              <div
                data-tour="boards-tabs"
                className="flex items-center gap-5 border-b border-[#E8E6E0] overflow-x-auto"
              >
                {tabs.map(({ id, label, icon: Icon }) => {
                  const active = activeTab === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setActiveTab(id)
                        setPage(1)
                      }}
                      className={`relative pb-3 inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'text-[#1F4D3A]'
                          : 'text-[#5A5A54] hover:text-[#1F4D3A]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{label}</span>
                      {active && (
                        <span className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#1F4D3A] rounded-t-full" />
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Filters & Search Bar */}
              <div
                data-tour="boards-filters"
                className="flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={workspaceFilter}
                    onChange={(e) => setWorkspaceFilter(e.target.value)}
                    aria-label="Filter by workspace"
                    className="rounded-lg border border-[#E2DFD7] bg-white px-3 py-2 text-sm font-medium text-[#222222] outline-none focus:border-[#1F4D3A]"
                  >
                    <option value="">All Workspaces</option>
                    {workspaces.map((ws) => (
                      <option key={ws.id} value={ws.id}>
                        {ws.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={templateFilter}
                    onChange={(e) => setTemplateFilter(e.target.value)}
                    aria-label="Filter by template"
                    className="rounded-lg border border-[#E2DFD7] bg-white px-3 py-2 text-sm font-medium text-[#222222] outline-none focus:border-[#1F4D3A]"
                  >
                    <option value="">All Templates</option>
                    <option value="blank">Blank Board</option>
                    <option value="architecture">System Architecture</option>
                    <option value="brainstorm">Brainstorming</option>
                    <option value="wireframe">UI/UX Design</option>
                    <option value="database">Database Design</option>
                    <option value="planning">Project Planning</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
                  <div className="relative flex-1 sm:w-56">
                    <Search className="w-4 h-4 text-[#6B6B65] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search boards..."
                      className="w-full rounded-lg border border-[#E2DFD7] bg-white pl-9 pr-3 py-2 text-sm outline-none focus:border-[#1F4D3A]"
                    />
                  </div>

                  <div className="inline-flex rounded-lg border border-[#E2DFD7] bg-white p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      aria-label="Grid view"
                      className={`p-1.5 rounded-md cursor-pointer ${
                        viewMode === 'grid'
                          ? 'bg-[#1F4D3A] text-white'
                          : 'text-[#555550] hover:text-[#222222]'
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      aria-label="List view"
                      className={`p-1.5 rounded-md cursor-pointer ${
                        viewMode === 'list'
                          ? 'bg-[#1F4D3A] text-white'
                          : 'text-[#555550] hover:text-[#222222]'
                      }`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Gallery / Empty State */}
              {loading ? (
                <div className="rounded-2xl border border-[#E8E6E0] bg-white p-12 text-center text-sm text-[#555550]">
                  Loading boards from PostgreSQL...
                </div>
              ) : displayedBoards.length === 0 && !searchQuery && !templateFilter ? (
                <BoardsEmptyState
                  hasWorkspace={workspaces.length > 0 && canCreate}
                  onCreate={() =>
                    workspaces.length > 0
                      ? setModal('create')
                      : navigate('/dashboard', { state: { tab: 'workspaces' } })
                  }
                />
              ) : displayedBoards.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#D2CFC6] bg-white p-10 text-center text-sm text-[#555550]">
                  No boards match your current filters.
                </div>
              ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Dashed Create Board Card */}
                  {canCreate && (
                    <button
                      type="button"
                      onClick={() => setModal('create')}
                      className="min-h-[244px] rounded-2xl border-2 border-dashed border-[#D2CFC6] bg-white/60 hover:bg-white hover:border-[#1F4D3A] transition-colors flex flex-col items-center justify-center p-6 text-center cursor-pointer"
                    >
                      <span className="w-12 h-12 rounded-full bg-[#1F4D3A] text-white flex items-center justify-center mb-3">
                        <Plus className="w-5 h-5" />
                      </span>
                      <p className="font-body text-[15px] font-bold text-[#222222]">
                        Create Board
                      </p>
                      <p className="mt-1 text-xs text-[#6B6B65] max-w-[180px]">
                        Start a new whiteboard from scratch or a template.
                      </p>
                    </button>
                  )}

                  {pagedBoards.map((board) => {
                    const canEdit =
                      board.my_role === 'owner' || board.my_role === 'editor'
                    const canDelete =
                      board.my_role === 'owner' || board.is_owner

                    return (
                      <div
                        key={board.id}
                        className="relative rounded-2xl border border-[#E8E6E0] bg-white p-3.5 hover:border-[#1F4D3A]/45 transition-colors flex flex-col"
                      >
                        {/* Star button overlay */}
                        <button
                          type="button"
                          onClick={() => handleToggleStar(board)}
                          aria-label={
                            board.is_starred
                              ? 'Remove from starred'
                              : 'Add to starred'
                          }
                          className="absolute right-5 top-5 z-10 w-7 h-7 rounded-full bg-white/95 border border-[#E8E6E0] flex items-center justify-center text-[#555550] hover:border-[#B5563A] cursor-pointer"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              board.is_starred
                                ? 'fill-[#D49A2A] text-[#D49A2A]'
                                : ''
                            }`}
                          />
                        </button>

                        {/* Thumbnail */}
                        <button
                          type="button"
                          onClick={() => navigate(`/boards/${board.id}`)}
                          className="w-full text-left cursor-pointer"
                        >
                          <BoardThumbnail type={board.template} />
                        </button>

                        {/* Meta */}
                        <div className="mt-3 flex-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/boards/${board.id}`)}
                            className="font-body text-[15.5px] font-bold text-[#222222] hover:text-[#1F4D3A] truncate block w-full text-left cursor-pointer"
                          >
                            {board.title}
                          </button>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#5E5E57] truncate">
                            <Folder className="w-3.5 h-3.5 text-[#1F4D3A] shrink-0" />
                            <span className="truncate">
                              {board.workspace_name}
                            </span>
                          </p>
                        </div>

                        {/* Footer row */}
                        <div className="mt-3 pt-2.5 border-t border-[#F0EEE9] flex items-center justify-between gap-2 text-xs text-[#5E5E57]">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="inline-flex items-center gap-1 shrink-0">
                              <Users className="w-3.5 h-3.5" />
                              {board.collaborator_count}
                            </span>
                            <span className="inline-flex items-center gap-1 truncate">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              Edited {formatRelativeTime(board.updated_at)}
                            </span>
                          </div>

                          <div
                            className="relative"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setOpenMenuId(
                                  openMenuId === board.id ? null : board.id
                                )
                              }
                              aria-label="Board actions"
                              className="p-1 rounded-md text-[#555550] hover:bg-[#ECEAE4] cursor-pointer"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {openMenuId === board.id && (
                              <div className="absolute right-0 bottom-8 z-30 w-44 rounded-xl border border-[#E8E6E0] bg-white shadow-lg py-1.5 text-xs">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null)
                                    navigate(`/boards/${board.id}`)
                                  }}
                                  className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-[#222222] hover:bg-[#FAF8F4] cursor-pointer"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span>Open Board</span>
                                </button>
                                {canEdit && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null)
                                        setTargetBoard(board)
                                        setModal('rename')
                                      }}
                                      className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-[#222222] hover:bg-[#FAF8F4] cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                      <span>Rename</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null)
                                        handleDuplicateBoard(board)
                                      }}
                                      className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-[#222222] hover:bg-[#FAF8F4] cursor-pointer"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Duplicate</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null)
                                        setTargetBoard(board)
                                        setModal('move')
                                      }}
                                      className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-[#222222] hover:bg-[#FAF8F4] cursor-pointer"
                                    >
                                      <FolderInput className="w-3.5 h-3.5" />
                                      <span>Move Board</span>
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null)
                                    setTargetBoard(board)
                                    setModal('share')
                                  }}
                                  className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-[#222222] hover:bg-[#FAF8F4] cursor-pointer"
                                >
                                  <Share2 className="w-3.5 h-3.5" />
                                  <span>Share Board</span>
                                </button>
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null)
                                      setTargetBoard(board)
                                      setModal('delete')
                                    }}
                                    className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-[#B5563A] hover:bg-[#FCF2EE] cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                /* List View */
                <div className="rounded-2xl border border-[#E8E6E0] bg-white divide-y divide-[#F0EEE9]">
                  {pagedBoards.map((board) => {
                    const canEdit =
                      board.my_role === 'owner' || board.my_role === 'editor'
                    const canDelete =
                      board.my_role === 'owner' || board.is_owner
                    return (
                      <div
                        key={board.id}
                        className="p-4 flex items-center justify-between gap-4 hover:bg-[#FAF8F4]/60 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => navigate(`/boards/${board.id}`)}
                          className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="w-20 shrink-0 hidden sm:block">
                            <BoardThumbnail type={board.template} compact />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-[#222222] truncate">
                              {board.title}
                            </p>
                            <p className="text-xs text-[#5E5E57] truncate">
                              {board.workspace_name} &bull; Owner:{' '}
                              {board.owner?.first_name} {board.owner?.last_name}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-4 shrink-0 text-xs text-[#5E5E57]">
                          <span className="hidden md:inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" />
                            {board.collaborator_count}
                          </span>
                          <span className="hidden sm:inline">
                            {formatRelativeTime(board.updated_at)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleStar(board)}
                            className="p-1.5 rounded-md hover:bg-[#ECEAE4] cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                board.is_starred
                                  ? 'fill-[#D49A2A] text-[#D49A2A]'
                                  : ''
                              }`}
                            />
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => {
                                setTargetBoard(board)
                                setModal('rename')
                              }}
                              className="p-1.5 rounded-md hover:bg-[#ECEAE4] text-[#555550] cursor-pointer"
                              title="Rename"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => {
                                setTargetBoard(board)
                                setModal('delete')
                              }}
                              className="p-1.5 rounded-md hover:bg-[#F4DDD3] text-[#B5563A] cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {displayedBoards.length > 0 && (
                <Pagination
                  page={safePage}
                  totalPages={totalPages}
                  total={displayedBoards.length}
                  limit={BOARDS_PAGE_SIZE}
                  label="boards"
                  onPageChange={setPage}
                />
              )}
            </div>

            {/* Right Sidebar Rail */}
            <div className="xl:col-span-3 space-y-5">
              {/* Board Overview */}
              <section
                data-tour="boards-overview"
                className="rounded-2xl border border-[#E8E6E0] bg-white p-5"
              >
                <h2 className="font-heading text-lg font-bold text-[#222222] mb-4">
                  Board Overview
                </h2>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <Monitor className="w-4 h-4 text-[#1F4D3A] mx-auto mb-1" />
                    <p className="font-heading text-xl font-bold text-[#222222] leading-none">
                      {myBoards.length}
                    </p>
                    <p className="text-[11px] text-[#6B6B65] mt-1">My Boards</p>
                  </div>
                  <div>
                    <Users className="w-4 h-4 text-[#1F4D3A] mx-auto mb-1" />
                    <p className="font-heading text-xl font-bold text-[#222222] leading-none">
                      {sharedBoards.length}
                    </p>
                    <p className="text-[11px] text-[#6B6B65] mt-1">Shared</p>
                  </div>
                  <div>
                    <Star className="w-4 h-4 text-[#1F4D3A] mx-auto mb-1" />
                    <p className="font-heading text-xl font-bold text-[#222222] leading-none">
                      {starredBoards.length}
                    </p>
                    <p className="text-[11px] text-[#6B6B65] mt-1">Starred</p>
                  </div>
                </div>
              </section>

              {/* Recent Activity (Real PostgreSQL timestamps) */}
              <section className="rounded-2xl border border-[#E8E6E0] bg-white p-5">
                <h2 className="font-heading text-lg font-bold text-[#222222] mb-3.5">
                  Recent Activity
                </h2>
                {recentBoards.length === 0 ? (
                  <p className="text-sm text-[#6B6B65]">
                    Activity will appear as you create and edit boards.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {recentBoards.slice(0, 4).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => navigate(`/boards/${b.id}`)}
                        className="w-full text-left flex items-start gap-2.5 text-[13px] hover:text-[#1F4D3A] cursor-pointer"
                      >
                        <span className="w-6 h-6 rounded-full bg-[#E5EFE2] text-[#1F4D3A] flex items-center justify-center shrink-0 mt-0.5">
                          <Plus className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[#222222] truncate">
                            Updated <strong>“{b.title}”</strong>
                          </p>
                          <p className="text-[11px] text-[#6B6B65]">
                            {formatRelativeTime(b.updated_at)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Quick Actions */}
              <section className="rounded-2xl border border-[#E8E6E0] bg-white p-5 space-y-2.5">
                <h2 className="font-heading text-lg font-bold text-[#222222] mb-2">
                  Quick Actions
                </h2>
                <button
                  type="button"
                  data-tour="boards-create-btn"
                  onClick={() =>
                    workspaces.length > 0
                      ? setModal('create')
                      : navigate('/dashboard', { state: { tab: 'workspaces' } })
                  }
                  className="w-full inline-flex items-center gap-2.5 rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-semibold text-[#222222] hover:border-[#1F4D3A] hover:text-[#1F4D3A] cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#1F4D3A]" />
                  <span>Create Board</span>
                </button>
                <button
                  type="button"
                  data-tour="boards-create-btn"
                  onClick={() => handleSidebarSelect('templates')}
                  className="w-full inline-flex items-center gap-2.5 rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-semibold text-[#222222] hover:border-[#1F4D3A] hover:text-[#1F4D3A] cursor-pointer"
                >
                  <LayoutGrid className="w-4 h-4 text-[#1F4D3A]" />
                  <span>Browse Templates</span>
                </button>
                <button
                  type="button"
                  data-tour="boards-create-btn"
                  onClick={() => handleSidebarSelect('workspaces')}
                  className="w-full inline-flex items-center gap-2.5 rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-semibold text-[#222222] hover:border-[#1F4D3A] hover:text-[#1F4D3A] cursor-pointer"
                >
                  <Layers className="w-4 h-4 text-[#1F4D3A]" />
                  <span>Manage Workspaces</span>
                </button>
                <button
                  type="button"
                  data-tour="boards-create-btn"
                  onClick={() => handleSidebarSelect('settings')}
                  className="w-full inline-flex items-center gap-2.5 rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-semibold text-[#222222] hover:border-[#1F4D3A] hover:text-[#1F4D3A] cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-[#1F4D3A]" />
                  <span>Board Settings</span>
                </button>
              </section>
            </div>
          </div>
        </main>
      </div>

      {/* Modals */}
      {modal === 'create' && (
        <CreateBoardModal
          workspaces={workspaces}
          defaultWorkspaceId={workspaceFilter}
          onClose={() => setModal(null)}
          onCreate={handleCreateBoard}
        />
      )}
      {modal === 'rename' && targetBoard && (
        <RenameBoardModal
          board={targetBoard}
          onClose={() => {
            setModal(null)
            setTargetBoard(null)
          }}
          onSave={handleRenameBoard}
        />
      )}
      {modal === 'move' && targetBoard && (
        <MoveBoardModal
          board={targetBoard}
          workspaces={workspaces}
          onClose={() => {
            setModal(null)
            setTargetBoard(null)
          }}
          onMove={handleMoveBoard}
        />
      )}
      {modal === 'delete' && targetBoard && (
        <DeleteBoardModal
          board={targetBoard}
          onClose={() => {
            setModal(null)
            setTargetBoard(null)
          }}
          onConfirm={handleDeleteBoard}
        />
      )}
      {modal === 'share' && targetBoard && (
        <ShareBoardModal
          board={targetBoard}
          onClose={() => {
            setModal(null)
            setTargetBoard(null)
          }}
        />
      )}

      <PageTour tutorialId="boards" steps={BOARDS_TOUR_STEPS} />
    </div>
  )
}

export default BoardsPage
