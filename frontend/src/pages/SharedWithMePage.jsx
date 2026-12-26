import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  Clock,
  Eye,
  FolderKanban,
  LayoutGrid,
  List,
  LogOut,
  Menu,
  MessageSquare,
  Monitor,
  Pencil,
  Search,
  Star,
  Users,
} from 'lucide-react'
import api from '../lib/api'
import { logout, setCredentials } from '../store/authSlice'
import {
  formatRelativeTime,
  workspaceColorStyles,
} from '../lib/workspaceStyles'
import DashboardSidebar from '../components/dashboard/DashboardSidebar'
import PageTour from '../components/onboarding/PageTour'

const SHARED_TOUR_STEPS = [
  {
    target: 'shared-search',
    title: 'Search Shared Items',
    description:
      'Quickly find workspaces and boards teammates shared with you by title or owner name.',
  },
  {
    title: 'Check Your Role & Access',
    description:
      'Every shared board shows your exact role (Editor, Commenter, or Viewer) and last edited time.',
  },
]
import BoardThumbnail from '../components/dashboard/BoardThumbnail'

const sharedRoleBadge = {
  editor: {
    label: 'Editor',
    className: 'bg-[#DCE9D9] text-[#1F4D3A]',
    icon: Pencil,
  },
  commenter: {
    label: 'Commenter',
    className: 'bg-[#E6EFF5] text-[#2E6F95]',
    icon: MessageSquare,
  },
  viewer: {
    label: 'Viewer',
    className: 'bg-[#F8E9E2] text-[#B5563A]',
    icon: Eye,
  },
}

const tileThemes = {
  sage: 'bg-[#E4EFE1] text-[#1F4D3A]',
  sand: 'bg-[#F5EEDD] text-[#8C6A2A]',
  terracotta: 'bg-[#F8EAE3] text-[#B5563A]',
  sky: 'bg-[#E6F0F7] text-[#2E6F95]',
}

function SharedIllustration() {
  return (
    <svg
      viewBox="0 0 280 150"
      className="hidden lg:block w-[250px] h-[132px] shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M36 96C16 62 42 22 92 22C136 22 154 6 202 18C250 30 264 78 232 114C202 146 62 138 36 96Z"
        fill="#DCE9D9"
        opacity="0.7"
      />
      <rect
        x="72"
        y="30"
        width="136"
        height="88"
        rx="10"
        fill="#FAF8F4"
        stroke="#1F4D3A"
        strokeWidth="2.5"
      />
      <path
        d="M72 40C72 34.477 76.477 30 82 30H198C203.523 30 208 34.477 208 40V46H72V40Z"
        fill="#1F4D3A"
      />
      <circle cx="84" cy="38" r="2.2" fill="#DCE9D9" />
      <circle cx="92" cy="38" r="2.2" fill="#DCE9D9" />
      <circle cx="100" cy="38" r="2.2" fill="#DCE9D9" />
      <rect x="88" y="60" width="26" height="22" rx="3" fill="#FBE38E" />
      <rect x="122" y="56" width="28" height="24" rx="3" fill="#DCE9D9" />
      <rect x="158" y="66" width="24" height="22" rx="3" fill="#F4DDD3" />
      <rect x="98" y="88" width="24" height="18" rx="3" fill="#E6F0F7" />
      {/* Cursor arrow */}
      <path
        d="M174 92L184 122L190 109L203 103L174 92Z"
        fill="#FAF8F4"
        stroke="#1F4D3A"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Collaborator badges */}
      <circle cx="212" cy="60" r="14" fill="#FAF8F4" stroke="#1F4D3A" strokeWidth="2.2" />
      <circle cx="212" cy="56" r="4.5" fill="#1F4D3A" />
      <path d="M204 68C205.5 63.5 218.5 63.5 220 68" stroke="#1F4D3A" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="64" cy="96" r="13" fill="#FAF8F4" stroke="#1F4D3A" strokeWidth="2.2" />
      <circle cx="64" cy="92" r="4" fill="#1F4D3A" />
      <path d="M57 103C58.5 99 69.5 99 71 103" stroke="#1F4D3A" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

function SharedWithMePage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)

  const [workspaces, setWorkspaces] = useState([])
  const [boards, setBoards] = useState([])
  const [loadedAt, setLoadedAt] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('workspaces') // 'workspaces' | 'boards'
  const [roleFilter, setRoleFilter] = useState('all') // 'all' | 'editor' | 'commenter' | 'viewer'
  const [sortBy, setSortBy] = useState('recent') // 'recent' | 'name' | 'boards'
  const [viewMode, setViewMode] = useState('grid') // 'grid' | 'list'
  const [search, setSearch] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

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
    Promise.all([api.get('/workspaces'), api.get('/boards')])
      .then(([wsRes, brdRes]) => {
        if (cancelled) return
        setWorkspaces(wsRes.data.workspaces || [])
        setBoards(brdRes.data.boards || [])
        setLoadedAt(Date.now())
        setError('')
      })
      .catch((err) => {
        if (cancelled) return
        if (err.response?.status === 401) {
          dispatch(logout())
          navigate('/login')
          return
        }
        setError(err.response?.data?.message || 'Unable to load shared items.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [navigate, dispatch, user])

  // Real items shared WITH the current user (not owned by them)
  const sharedWorkspaces = useMemo(
    () =>
      workspaces.filter(
        (w) => !w.is_owner && w.my_role && w.my_role !== 'owner'
      ),
    [workspaces]
  )

  const sharedBoards = useMemo(
    () =>
      boards.filter((b) => !b.is_owner && b.my_role && b.my_role !== 'owner'),
    [boards]
  )

  const starredCount = useMemo(
    () => sharedBoards.filter((b) => b.is_starred).length,
    [sharedBoards]
  )

  const recentSharesCount = useMemo(() => {
    if (!loadedAt) return 0
    const sevenDaysAgo = loadedAt - 7 * 24 * 60 * 60 * 1000
    return (
      sharedWorkspaces.filter(
        (w) => new Date(w.updated_at || w.created_at).getTime() >= sevenDaysAgo
      ).length +
      sharedBoards.filter(
        (b) => new Date(b.updated_at || b.created_at).getTime() >= sevenDaysAgo
      ).length
    )
  }, [sharedWorkspaces, sharedBoards, loadedAt])

  const filteredWorkspaces = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = sharedWorkspaces.filter((w) => {
      if (roleFilter !== 'all' && w.my_role !== roleFilter) return false
      if (!q) return true
      const ownerName = `${w.owner?.first_name || ''} ${w.owner?.last_name || ''}`.toLowerCase()
      return (
        w.name.toLowerCase().includes(q) ||
        (w.description || '').toLowerCase().includes(q) ||
        ownerName.includes(q)
      )
    })
    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name)
      if (sortBy === 'boards') return (b.board_count || 0) - (a.board_count || 0)
      return (
        new Date(b.updated_at || b.created_at).getTime() -
        new Date(a.updated_at || a.created_at).getTime()
      )
    })
  }, [sharedWorkspaces, roleFilter, search, sortBy])

  const filteredBoards = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = sharedBoards.filter((b) => {
      if (roleFilter !== 'all' && b.my_role !== roleFilter) return false
      if (!q) return true
      const ownerName = `${b.owner?.first_name || ''} ${b.owner?.last_name || ''}`.toLowerCase()
      return (
        b.title.toLowerCase().includes(q) ||
        (b.workspace_name || '').toLowerCase().includes(q) ||
        ownerName.includes(q)
      )
    })
    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.title.localeCompare(b.title)
      return (
        new Date(b.updated_at || b.created_at).getTime() -
        new Date(a.updated_at || a.created_at).getTime()
      )
    })
  }, [sharedBoards, roleFilter, search, sortBy])

  async function handleToggleStar(board) {
    try {
      const res = await api.patch(`/boards/${board.id}`, {
        is_starred: !board.is_starred,
      })
      setBoards((prev) =>
        prev.map((b) => (b.id === board.id ? res.data.board : b))
      )
    } catch {
      // Ignore quietly
    }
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

  return (
    <div className="min-h-screen bg-[#FAF8F4] flex text-[#222222]">
      <DashboardSidebar
        activeTab="shared"
        onSelectTab={(tabId) => navigate('/dashboard', { state: { tab: tabId } })}
        unreadCount={0}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#FAF8F4]/95 backdrop-blur border-b border-[#E8E6E0] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg text-[#3F3F3A] hover:bg-[#ECEAE4]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#7A7A72] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                data-tour="shared-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search shared workspaces, boards and more..."
                className="w-full rounded-xl border border-[#E2DFD7] bg-white pl-9 pr-14 py-2 text-sm text-[#222222] outline-none focus:border-[#1F4D3A]"
              />
              <span className="hidden sm:inline-flex items-center gap-0.5 rounded border border-[#E2DFD7] bg-[#FAF8F4] px-1.5 py-0.5 text-[10px] font-semibold text-[#7A7A72] absolute right-2.5 top-1/2 -translate-y-1/2">
                Ctrl K
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                navigate('/dashboard', { state: { tab: 'notifications' } })
              }
              aria-label="Notifications"
              className="relative p-2 rounded-lg text-[#3F3F3A] hover:bg-[#ECEAE4] cursor-pointer"
            >
              <Bell className="w-5 h-5" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 hover:bg-[#ECEAE4] cursor-pointer"
              >
                <span className="w-9 h-9 rounded-full bg-[#1F4D3A] text-white text-xs font-bold flex items-center justify-center">
                  {initials}
                </span>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-[13px] font-bold text-[#222222]">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-[#6B6B65] truncate max-w-[160px]">
                    {user?.email || ''}
                  </p>
                </div>
                <ChevronDown className="hidden sm:block w-4 h-4 text-[#6B6B65]" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-[#E8E6E0] bg-white shadow-lg py-1.5 text-sm z-40">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-4 py-2 text-left text-[#B5563A] hover:bg-[#FCF2EE] cursor-pointer"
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
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 py-7 space-y-6">
          {/* Hero Header + 4 Stat Cards */}
          <div className="flex items-center justify-between gap-6">
            <div className="space-y-5 flex-1 min-w-0">
              <div>
                <h1 className="font-heading text-3xl sm:text-[34px] font-bold text-[#222222] tracking-tight">
                  Shared with Me
                </h1>
                <p className="mt-1 text-sm text-[#555550]">
                  Boards and workspaces that others have shared with you.
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                <div className="rounded-2xl border border-[#D4E2D0] bg-[#EEF5EC] px-4 py-3.5 flex items-center gap-3.5">
                  <Users className="w-6 h-6 text-[#1F4D3A] shrink-0" />
                  <div>
                    <p className="font-heading text-xl font-bold text-[#222222] leading-tight">
                      {sharedWorkspaces.length}
                    </p>
                    <p className="text-[11.5px] font-medium text-[#4F4F49]">
                      Shared Workspaces
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#D3E2EC] bg-[#EEF4F8] px-4 py-3.5 flex items-center gap-3.5">
                  <Monitor className="w-6 h-6 text-[#2E6F95] shrink-0" />
                  <div>
                    <p className="font-heading text-xl font-bold text-[#222222] leading-tight">
                      {sharedBoards.length}
                    </p>
                    <p className="text-[11.5px] font-medium text-[#4F4F49]">
                      Shared Boards
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#EBD5CA] bg-[#FBF1EC] px-4 py-3.5 flex items-center gap-3.5">
                  <Star className="w-6 h-6 text-[#B5563A] shrink-0" />
                  <div>
                    <p className="font-heading text-xl font-bold text-[#222222] leading-tight">
                      {starredCount}
                    </p>
                    <p className="text-[11.5px] font-medium text-[#4F4F49]">
                      Starred by You
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E5DEC9] bg-[#F7F3E7] px-4 py-3.5 flex items-center gap-3.5">
                  <Clock className="w-6 h-6 text-[#8C6A2A] shrink-0" />
                  <div>
                    <p className="font-heading text-xl font-bold text-[#222222] leading-tight">
                      {recentSharesCount}
                    </p>
                    <p className="text-[11.5px] font-medium text-[#4F4F49]">
                      Recent Shares
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <SharedIllustration />
          </div>

          {/* Tabs + Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8E6E0] pb-2.5">
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setActiveTab('workspaces')}
                className={`relative pb-2.5 inline-flex items-center gap-2 text-sm font-semibold cursor-pointer ${
                  activeTab === 'workspaces'
                    ? 'text-[#1F4D3A]'
                    : 'text-[#5A5A54] hover:text-[#1F4D3A]'
                }`}
              >
                <FolderKanban className="w-4 h-4" />
                <span>Workspaces ({sharedWorkspaces.length})</span>
                {activeTab === 'workspaces' && (
                  <span className="absolute left-0 right-0 -bottom-[11px] h-[2.5px] bg-[#1F4D3A] rounded-full" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('boards')}
                className={`relative pb-2.5 inline-flex items-center gap-2 text-sm font-semibold cursor-pointer ${
                  activeTab === 'boards'
                    ? 'text-[#1F4D3A]'
                    : 'text-[#5A5A54] hover:text-[#1F4D3A]'
                }`}
              >
                <Monitor className="w-4 h-4" />
                <span>Boards ({sharedBoards.length})</span>
                {activeTab === 'boards' && (
                  <span className="absolute left-0 right-0 -bottom-[11px] h-[2.5px] bg-[#1F4D3A] rounded-full" />
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="Filter by role"
                className="rounded-lg border border-[#E2DFD7] bg-white px-3 py-1.5 text-xs font-semibold text-[#222222] outline-none focus:border-[#1F4D3A]"
              >
                <option value="all">All Roles</option>
                <option value="editor">Editor</option>
                <option value="commenter">Commenter</option>
                <option value="viewer">Viewer</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort shared items"
                className="rounded-lg border border-[#E2DFD7] bg-white px-3 py-1.5 text-xs font-semibold text-[#222222] outline-none focus:border-[#1F4D3A]"
              >
                <option value="recent">Recently Shared</option>
                <option value="name">Name (A–Z)</option>
                {activeTab === 'workspaces' && (
                  <option value="boards">Most Boards</option>
                )}
              </select>

              <div className="inline-flex rounded-lg border border-[#E2DFD7] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  title="Grid view"
                  className={`p-1.5 rounded-md cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-[#1F4D3A] text-white'
                      : 'text-[#5A5A54] hover:text-[#222222]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  title="List view"
                  className={`p-1.5 rounded-md cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-[#1F4D3A] text-white'
                      : 'text-[#5A5A54] hover:text-[#222222]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[#B5563A]/30 bg-[#FCF2EE] px-4 py-3 text-sm text-[#B5563A]">
              {error}
            </div>
          )}

          {/* Content */}
          {loading ? (
            <div className="rounded-2xl border border-[#E8E6E0] bg-white p-10 text-center text-sm text-[#6B6B65]">
              Loading shared items…
            </div>
          ) : activeTab === 'workspaces' ? (
            filteredWorkspaces.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D8D5CE] bg-white p-12 text-center space-y-2.5">
                <Users className="w-10 h-10 text-[#1F4D3A]/60 mx-auto" />
                <h2 className="font-heading text-xl font-bold text-[#222222]">
                  No shared workspaces yet
                </h2>
                <p className="text-sm text-[#6B6B65] max-w-md mx-auto">
                  When a teammate invites you to collaborate in their workspace,
                  it will appear here with your assigned role.
                </p>
              </div>
            ) : (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5'
                    : 'space-y-3'
                }
              >
                {filteredWorkspaces.map((ws) => {
                  const badge =
                    sharedRoleBadge[ws.my_role] || sharedRoleBadge.viewer
                  const RoleIcon = badge.icon
                  const tile =
                    tileThemes[ws.color] ||
                    tileThemes.sage ||
                    workspaceColorStyles[ws.color]
                  const ownerName = ws.owner
                    ? `${ws.owner.first_name || ''} ${ws.owner.last_name || ''}`.trim() ||
                      ws.owner.email
                    : 'Workspace Owner'

                  return (
                    <Link
                      key={ws.id}
                      to={`/workspaces/${ws.id}`}
                      className={`group rounded-2xl border border-[#E8E6E0] bg-white p-5 hover:border-[#1F4D3A]/45 transition-colors shadow-[0_2px_10px_rgba(34,34,34,0.03)] ${
                        viewMode === 'list'
                          ? 'flex items-center justify-between gap-4'
                          : 'flex flex-col gap-4'
                      }`}
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div
                          className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${tile}`}
                        >
                          <Users className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-heading text-base font-bold text-[#222222] group-hover:text-[#1F4D3A] truncate">
                            {ws.name}
                          </h3>
                          <p className="text-xs text-[#6B6B65] truncate mt-0.5">
                            Shared by {ownerName}
                          </p>
                          <span
                            className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                          >
                            <RoleIcon className="w-3 h-3" />
                            <span>{badge.label}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-xs text-[#6B6B65] pt-2 border-t border-[#F0EEE9] shrink-0">
                        <span className="inline-flex items-center gap-1">
                          <Monitor className="w-3.5 h-3.5" />
                          {ws.board_count || 0}{' '}
                          {ws.board_count === 1 ? 'board' : 'boards'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Updated{' '}
                          {formatRelativeTime(ws.updated_at || ws.created_at)}
                        </span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )
          ) : filteredBoards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D8D5CE] bg-white p-12 text-center space-y-2.5">
              <Monitor className="w-10 h-10 text-[#1F4D3A]/60 mx-auto" />
              <h2 className="font-heading text-xl font-bold text-[#222222]">
                No shared boards yet
              </h2>
              <p className="text-sm text-[#6B6B65] max-w-md mx-auto">
                Boards inside workspaces shared with you will appear here.
              </p>
            </div>
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5'
                  : 'space-y-3'
              }
            >
              {filteredBoards.map((board) => {
                const badge =
                  sharedRoleBadge[board.my_role] || sharedRoleBadge.viewer
                const RoleIcon = badge.icon
                const ownerName = board.owner
                  ? `${board.owner.first_name || ''} ${board.owner.last_name || ''}`.trim() ||
                    board.owner.email
                  : 'Owner'

                return (
                  <div
                    key={board.id}
                    className={`rounded-2xl border border-[#E8E6E0] bg-white overflow-hidden hover:border-[#1F4D3A]/45 transition-colors shadow-[0_2px_10px_rgba(34,34,34,0.03)] ${
                      viewMode === 'list' ? 'flex items-center p-3 gap-4' : ''
                    }`}
                  >
                    <Link
                      to={`/boards/${board.id}`}
                      className={
                        viewMode === 'list'
                          ? 'w-32 h-20 rounded-lg overflow-hidden shrink-0 block'
                          : 'block h-36 border-b border-[#F0EEE9]'
                      }
                    >
                      <BoardThumbnail template={board.template} />
                    </Link>

                    <div className="p-4 flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/boards/${board.id}`}
                          className="font-heading text-base font-bold text-[#222222] hover:text-[#1F4D3A] truncate"
                        >
                          {board.title}
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleToggleStar(board)}
                          aria-label="Toggle star"
                          className="p-1 rounded text-[#6B6B65] hover:bg-[#FAF8F4] cursor-pointer shrink-0"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              board.is_starred
                                ? 'fill-[#D49A2A] text-[#D49A2A]'
                                : ''
                            }`}
                          />
                        </button>
                      </div>

                      <p className="text-xs text-[#6B6B65] truncate">
                        {board.workspace_name} • Shared by {ownerName}
                      </p>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                        >
                          <RoleIcon className="w-3 h-3" />
                          <span>{badge.label}</span>
                        </span>
                        <span className="text-[11px] text-[#6B6B65]">
                          {formatRelativeTime(
                            board.updated_at || board.created_at
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </main>
      </div>

      <PageTour tutorialId="shared" steps={SHARED_TOUR_STEPS} />
    </div>
  )
}

export default SharedWithMePage
