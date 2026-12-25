import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  ChevronDown,
  Clock,
  Folder,
  FolderKanban,
  Layers,
  LogOut,
  Menu,
  Monitor,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import api from '../lib/api'
import { logout, setCredentials } from '../store/authSlice'
import { workspaceColorStyles } from '../lib/workspaceStyles'
import DashboardSidebar from '../components/dashboard/DashboardSidebar'
import BoardThumbnail from '../components/dashboard/BoardThumbnail'
import WorkspacesView from '../components/workspace/WorkspacesView'
import { formatRelativeTime } from '../lib/workspaceStyles'
import {
  CreateWorkspaceModal,
  DeleteWorkspaceModal,
  EditWorkspaceModal,
  InviteMembersModal,
} from '../components/dashboard/DashboardModals'

function WelcomeIllustration() {
  return (
    <svg
      viewBox="0 0 280 128"
      fill="none"
      className="hidden md:block w-[250px] xl:w-[290px] h-auto shrink-0 select-none"
      aria-hidden="true"
    >
      <rect
        x="76"
        y="12"
        width="136"
        height="82"
        rx="8"
        fill="#FFFFFF"
        fillOpacity="0.85"
        stroke="#1F4D3A"
        strokeWidth="1.8"
      />
      <rect x="92" y="28" width="22" height="20" rx="2" fill="#FBEBA4" stroke="#E5CF74" strokeWidth="1" />
      <rect x="128" y="24" width="22" height="20" rx="2" fill="#F4DDD3" stroke="#E2BFB0" strokeWidth="1" />
      <rect x="164" y="32" width="22" height="20" rx="2" fill="#DCE9D9" stroke="#BBD0B6" strokeWidth="1" />
      <rect x="122" y="56" width="26" height="20" rx="2" fill="#EFECE5" stroke="#D8D2C5" strokeWidth="1" />
      <path d="M26 116C8 94 6 62 16 44C30 58 34 90 26 116Z" fill="#DCE9D9" stroke="#1F4D3A" strokeWidth="1.3" />
      <path d="M242 116C260 94 264 62 254 44C240 58 236 90 242 116Z" fill="#DCE9D9" stroke="#1F4D3A" strokeWidth="1.3" />
      <circle cx="62" cy="34" r="9" fill="#FAF8F4" stroke="#1F4D3A" strokeWidth="1.6" />
      <path d="M44 116V70C44 58 52 50 62 50C72 50 78 56 84 62L98 52" stroke="#1F4D3A" strokeWidth="1.6" strokeLinecap="round" fill="#DCE9D9" />
      <circle cx="116" cy="74" r="8" fill="#FAF8F4" stroke="#1F4D3A" strokeWidth="1.6" />
      <path d="M98 116V102C98 92 106 86 116 86C126 86 134 92 134 102V116" stroke="#1F4D3A" strokeWidth="1.6" fill="#FAF8F4" />
      <circle cx="192" cy="74" r="8" fill="#FAF8F4" stroke="#1F4D3A" strokeWidth="1.6" />
      <path d="M174 116V102C174 92 182 86 192 86C202 86 210 92 210 102V116" stroke="#1F4D3A" strokeWidth="1.6" fill="#DCE9D9" />
      <path d="M150 116H186L180 96H148L150 116Z" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="1.5" />
      <line x1="8" y1="116" x2="272" y2="116" stroke="#1F4D3A" strokeWidth="1.5" strokeOpacity="0.45" />
    </svg>
  )
}

function DashboardPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const user = useSelector((state) => state.auth.user)
  const searchRef = useRef(null)

  const [activeTab, setActiveTab] = useState(location.state?.tab || 'dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [workspaces, setWorkspaces] = useState([])
  const [boards, setBoards] = useState([])
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true)
  const [toast, setToast] = useState(
    location.state?.deleted ? 'Workspace deleted successfully.' : ''
  )
  const [modal, setModal] = useState(null) // 'create' | 'edit' | 'delete' | 'invite' | null
  const [targetWorkspace, setTargetWorkspace] = useState(null)

  function showToast(msg) {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const fetchWorkspaces = useCallback(
    async (query = '') => {
      try {
        setLoadingWorkspaces(true)
        const res = await api.get('/workspaces', {
          params: query.trim() ? { search: query.trim() } : {},
        })
        setWorkspaces(res.data.workspaces || [])
      } catch (err) {
        if (err.response?.status === 401) {
          dispatch(logout())
          navigate('/login')
          return
        }
        showToast(
          err.response?.data?.message || 'Unable to load workspaces right now.'
        )
      } finally {
        setLoadingWorkspaces(false)
      }
    },
    [dispatch, navigate]
  )

  // Ensure user is authenticated and load real user profile if page was refreshed
  useEffect(() => {
    const token = localStorage.getItem('mirro_token')
    if (!token) {
      navigate('/login')
      return
    }

    if (!user) {
      api
        .get('/auth/me')
        .then((res) => {
          dispatch(setCredentials({ user: res.data.user, token }))
        })
        .catch(() => {
          dispatch(logout())
          navigate('/login')
        })
    }

    api
      .get('/boards')
      .then((res) => setBoards(res.data.boards || []))
      .catch(() => {})
  }, [dispatch, navigate, user])

  // Debounced backend search when user types
  useEffect(() => {
    const token = localStorage.getItem('mirro_token')
    if (!token) return
    const timer = setTimeout(() => {
      fetchWorkspaces(searchQuery)
    }, 250)
    return () => clearTimeout(timer)
  }, [searchQuery, fetchWorkspaces])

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

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(''), 3000)
      return () => clearTimeout(t)
    }
  }, [toast])

  async function handleCreateWorkspace(payload) {
    const res = await api.post('/workspaces', payload)
    const created = res.data.workspace
    setWorkspaces((prev) => [created, ...prev])
    showToast(`Workspace “${created.name}” created.`)
    navigate(`/workspaces/${created.id}`)
  }

  async function handleEditWorkspace(id, payload) {
    await api.patch(`/workspaces/${id}`, payload)
    await fetchWorkspaces(searchQuery)
    showToast('Workspace updated successfully.')
  }

  async function handleDeleteWorkspace(id) {
    await api.delete(`/workspaces/${id}`)
    setWorkspaces((prev) => prev.filter((w) => w.id !== id))
    showToast('Workspace deleted successfully.')
  }

  function handleLogout() {
    dispatch(logout())
    navigate('/login')
  }

  const displayName = user
    ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Mirro User'
    : 'Mirro User'
  const firstName = displayName.split(' ')[0] || 'there'
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const totalMembers = workspaces.reduce(
    (sum, w) => sum + (Number(w.member_count) || 0),
    0
  )
  const totalBoards = workspaces.reduce(
    (sum, w) => sum + (Number(w.board_count) || 0),
    0
  )

  const stats = [
    { label: 'Workspaces', value: workspaces.length, icon: FolderKanban },
    { label: 'Boards', value: totalBoards, icon: Monitor },
    { label: 'Memberships', value: totalMembers, icon: Users },
    { label: 'AI Actions Used', value: 0, icon: Sparkles },
  ]

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#222222] flex">
      <DashboardSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadCount={0}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Main Column */}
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

            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#6B6B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search workspaces..."
                className="w-full rounded-lg border border-[#E2DFD7] bg-white pl-10 pr-16 py-2 text-sm text-[#222222] placeholder:text-[#8A8A82] outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/10"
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
              onClick={() => setActiveTab('notifications')}
              className="relative p-2 rounded-lg text-[#222222] hover:bg-[#ECEAE4] transition-colors cursor-pointer"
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
                      setActiveTab('settings')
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

        {/* Main Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          {toast && (
            <div className="mb-4 rounded-lg border border-[#1F4D3A]/25 bg-[#DCE9D9]/70 px-4 py-2.5 text-sm font-medium text-[#1F4D3A]">
              {toast}
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Primary Left Column */}
              <div className="xl:col-span-9 space-y-6">
                {/* Welcome Banner */}
                <div className="rounded-2xl border border-[#DCE5D8] bg-[#EFF4EC] px-6 sm:px-8 py-6 flex items-center justify-between gap-6 overflow-hidden">
                  <div className="min-w-0">
                    <h1 className="font-heading text-[1.75rem] sm:text-[2.15rem] font-bold leading-tight text-[#222222]">
                      Welcome back,{' '}
                      <span className="italic text-[#1F4D3A]">{firstName}</span>
                    </h1>
                    <p className="mt-1.5 text-[14.5px] sm:text-[15px] text-[#444A43]">
                      Turn your ideas into action with real-time collaboration
                      and AI.
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setModal('create')}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#1F4D3A] px-4 py-2.5 text-[13.5px] font-semibold text-[#FAF8F4] hover:bg-[#16382A] transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Create Workspace</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('workspaces')}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#D8D5CE] bg-white px-4 py-2.5 text-[13.5px] font-semibold text-[#222222] hover:border-[#1F4D3A] hover:text-[#1F4D3A] transition-colors cursor-pointer"
                      >
                        <FolderKanban className="w-4 h-4" />
                        <span>View Workspaces</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setModal('invite')}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#D8D5CE] bg-white px-4 py-2.5 text-[13.5px] font-semibold text-[#222222] hover:border-[#1F4D3A] hover:text-[#1F4D3A] transition-colors cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Invite Members</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('ai')}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#D8D5CE] bg-white px-4 py-2.5 text-[13.5px] font-semibold text-[#222222] hover:border-[#1F4D3A] hover:text-[#1F4D3A] transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-[#1F4D3A]" />
                        <span>Open AI Facilitator</span>
                      </button>
                    </div>
                  </div>

                  <WelcomeIllustration />
                </div>

                {/* Real Stats */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {stats.map(({ label, value, icon: Icon }) => (
                    <div
                      key={label}
                      className="rounded-xl border border-[#E8E6E0] bg-white p-4 flex items-center gap-3.5"
                    >
                      <div className="w-11 h-11 rounded-xl bg-[#E8F0E5] text-[#1F4D3A] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" strokeWidth={1.8} />
                      </div>
                      <div>
                        <p className="font-heading text-2xl font-bold leading-none text-[#222222]">
                          {value}
                        </p>
                        <p className="mt-1 text-xs font-medium text-[#5A5A54]">
                          {label}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* My Workspaces (Real PostgreSQL Data) */}
                <section>
                  <div className="flex items-center justify-between mb-3.5">
                    <h2 className="font-heading text-xl font-bold text-[#222222]">
                      My Workspaces
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('workspaces')}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#1F4D3A] hover:underline cursor-pointer"
                    >
                      <span>View All</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {loadingWorkspaces ? (
                    <div className="rounded-xl border border-[#E8E6E0] bg-white p-8 text-center text-sm text-[#555550]">
                      Loading workspaces from PostgreSQL...
                    </div>
                  ) : workspaces.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#D8D5CE] bg-white p-8 text-center space-y-3">
                      <div className="mx-auto w-12 h-12 rounded-xl bg-[#E5EFE2] text-[#1F4D3A] flex items-center justify-center">
                        <Folder className="w-6 h-6" />
                      </div>
                      <p className="font-heading text-lg font-bold text-[#222222]">
                        No workspaces yet
                      </p>
                      <p className="text-sm text-[#555550]">
                        Create your first workspace to get started.
                      </p>
                      <button
                        type="button"
                        onClick={() => setModal('create')}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#1F4D3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#16382A] cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Create Workspace</span>
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {workspaces.slice(0, 6).map((ws) => {
                        const style =
                          workspaceColorStyles[ws.color] ||
                          workspaceColorStyles.sage
                        return (
                          <div
                            key={ws.id}
                            onClick={() => navigate(`/workspaces/${ws.id}`)}
                            className="rounded-xl border border-[#E8E6E0] bg-white p-4 flex items-center justify-between gap-3 hover:border-[#1F4D3A]/45 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div
                                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${style.bg} ${style.text}`}
                              >
                                <Folder className="w-5 h-5" strokeWidth={1.8} />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[14.5px] font-bold text-[#222222] truncate">
                                  {ws.name}
                                </p>
                                <p className="mt-0.5 flex items-center gap-1 text-xs text-[#5E5E57]">
                                  <Users className="w-3.5 h-3.5" />
                                  <span>
                                    {ws.member_count}{' '}
                                    {ws.member_count === 1
                                      ? 'member'
                                      : 'members'}
                                  </span>
                                </p>
                              </div>
                            </div>

                            {ws.is_owner && (
                              <div
                                className="flex items-center gap-0.5 shrink-0"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTargetWorkspace(ws)
                                    setModal('edit')
                                  }}
                                  className="p-1.5 rounded-md text-[#6B6B65] hover:bg-[#ECEAE4] hover:text-[#1F4D3A] cursor-pointer"
                                  aria-label="Edit workspace"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTargetWorkspace(ws)
                                    setModal('delete')
                                  }}
                                  className="p-1.5 rounded-md text-[#6B6B65] hover:bg-[#F4DDD3] hover:text-[#B5563A] cursor-pointer"
                                  aria-label="Delete workspace"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </section>

                {/* Real Recent Boards */}
                <section>
                  <div className="flex items-center justify-between mb-3.5">
                    <h2 className="font-heading text-xl font-bold text-[#222222]">
                      Recent Boards
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigate('/boards')}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#1F4D3A] hover:underline cursor-pointer"
                    >
                      <span>View All</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {boards.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#D8D5CE] bg-white p-6 text-sm text-[#6B6B65] flex flex-wrap items-center justify-between gap-3">
                      <span>No boards yet. Create your first board to start collaborating.</span>
                      <button
                        type="button"
                        onClick={() => navigate('/boards')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4D3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#16382A] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Go to Boards</span>
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {boards.slice(0, 4).map((board) => (
                        <button
                          key={board.id}
                          type="button"
                          onClick={() => navigate(`/boards/${board.id}`)}
                          className="rounded-xl border border-[#E8E6E0] bg-white p-3 text-left hover:border-[#1F4D3A]/45 transition-colors cursor-pointer"
                        >
                          <BoardThumbnail type={board.template} />
                          <p className="mt-2.5 text-sm font-bold text-[#222222] truncate">
                            {board.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#5E5E57] truncate">
                            {board.workspace_name} &bull;{' '}
                            {formatRelativeTime(board.updated_at)}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Right Rail */}
              <div className="xl:col-span-3 space-y-5">
                <section className="rounded-xl border border-[#E8E6E0] bg-white p-5">
                  <h2 className="font-heading text-lg font-bold text-[#222222] mb-2">
                    Notifications
                  </h2>
                  <p className="text-sm text-[#6B6B65]">
                    No notifications yet. Comments, mentions, and invites will
                    show up here.
                  </p>
                </section>

                <section className="rounded-xl border border-[#E8E6E0] bg-white p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-[#1F4D3A]" />
                    <h2 className="font-heading text-lg font-bold text-[#222222]">
                      Recently Opened
                    </h2>
                  </div>
                  {workspaces.length === 0 ? (
                    <p className="text-sm text-[#6B6B65]">
                      Your recent workspaces will appear here.
                    </p>
                  ) : (
                    <div className="space-y-2.5 mt-3">
                      {workspaces.slice(0, 4).map((ws) => (
                        <button
                          key={ws.id}
                          type="button"
                          onClick={() => navigate(`/workspaces/${ws.id}`)}
                          className="w-full flex items-center gap-2.5 text-[13.5px] py-1.5 text-left text-[#222222] hover:text-[#1F4D3A] border-b border-[#F0EEE9] last:border-b-0 cursor-pointer"
                        >
                          <Folder className="w-4 h-4 text-[#1F4D3A] shrink-0" />
                          <span className="truncate font-medium">{ws.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {activeTab === 'workspaces' && (
            <WorkspacesView
              workspaces={workspaces}
              loading={loadingWorkspaces}
              onOpenCreate={() => setModal('create')}
              onOpenEdit={(ws) => {
                setTargetWorkspace(ws)
                setModal('edit')
              }}
              onOpenDelete={(ws) => {
                setTargetWorkspace(ws)
                setModal('delete')
              }}
            />
          )}

          {activeTab !== 'dashboard' && activeTab !== 'workspaces' && (
            <div className="space-y-5">
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#222222] capitalize">
                {activeTab === 'ai' ? 'AI Facilitator' : activeTab}
              </h1>

              {activeTab === 'ai' ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    {
                      title: 'Smart Clustering',
                      desc: 'Select sticky notes and let AI group them into labeled frames.',
                    },
                    {
                      title: 'Text-to-Diagram',
                      desc: 'Describe an architecture and generate editable shapes and connectors.',
                    },
                    {
                      title: 'Board Summarization',
                      desc: 'Extract key topics, decisions, and actionable next steps.',
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-xl border border-[#E8E6E0] bg-white p-6"
                    >
                      <Layers className="w-7 h-7 text-[#1F4D3A] mb-3" />
                      <h3 className="font-heading text-lg font-bold text-[#222222]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-[#4F4F49]">
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>
              ) : activeTab === 'settings' ? (
                <div className="rounded-xl border border-[#E8E6E0] bg-white p-6 space-y-3 text-sm text-[#4F4F49]">
                  <p className="font-bold text-[#222222]">
                    Signed in as {displayName}
                  </p>
                  <p>{user?.email}</p>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#B5563A]/40 px-4 py-2 text-sm font-semibold text-[#B5563A] hover:bg-[#B5563A]/10 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-[#E8E6E0] bg-white p-6 text-sm text-[#555550]">
                  This module will be connected in an upcoming phase.
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      {modal === 'create' && (
        <CreateWorkspaceModal
          onClose={() => setModal(null)}
          onCreate={handleCreateWorkspace}
        />
      )}
      {modal === 'edit' && targetWorkspace && (
        <EditWorkspaceModal
          workspace={targetWorkspace}
          onClose={() => {
            setModal(null)
            setTargetWorkspace(null)
          }}
          onSave={handleEditWorkspace}
        />
      )}
      {modal === 'delete' && targetWorkspace && (
        <DeleteWorkspaceModal
          workspace={targetWorkspace}
          onClose={() => {
            setModal(null)
            setTargetWorkspace(null)
          }}
          onConfirm={handleDeleteWorkspace}
        />
      )}
      {modal === 'invite' && (
        <InviteMembersModal
          onClose={() => setModal(null)}
          onInvite={({ email, role }) =>
            showToast(
              `Member invite API for ${email} (${role}) will be connected in the RBAC module.`
            )
          }
        />
      )}
    </div>
  )
}

export default DashboardPage
