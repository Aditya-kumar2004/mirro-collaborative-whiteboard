import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  LayoutGrid,
  List,
  LogOut,
  Menu,
  Monitor,
  Search,
  Star,
  Users,
} from 'lucide-react'
import api from '../lib/api'
import { logout, setCredentials } from '../store/authSlice'
import { formatRelativeTime } from '../lib/workspaceStyles'
import DashboardSidebar from '../components/dashboard/DashboardSidebar'
import PageTour from '../components/onboarding/PageTour'

const STARRED_TOUR_STEPS = [
  {
    target: 'starred-search',
    title: 'Search Your Favorites',
    description:
      'Filter starred boards and workspaces instantly by name.',
  },
  {
    title: 'Quick Access Anytime',
    description:
      'Click the star icon on any board or card to add or remove it from this favorites list.',
  },
]

const templateBadge = {
  blank: { label: 'Blank', bg: 'bg-[#ECEAE4] text-[#4F4F49]' },
  architecture: { label: 'Architecture', bg: 'bg-[#DCE9D9] text-[#1F4D3A]' },
  brainstorm: { label: 'Brainstorm', bg: 'bg-[#F7F3E7] text-[#8C6A2A]' },
  wireframe: { label: 'Design', bg: 'bg-[#E6F0F7] text-[#2E6F95]' },
  database: { label: 'Database', bg: 'bg-[#FBF1EC] text-[#B5563A]' },
  planning: { label: 'Planning', bg: 'bg-[#DCE9D9] text-[#1F4D3A]' },
}

const WS_STARS_KEY = 'mirro_starred_workspaces'

function loadStarredWs() {
  try {
    const raw = localStorage.getItem(WS_STARS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function StarredIllustration() {
  return (
    <svg
      viewBox="0 0 280 140"
      className="hidden lg:block w-[250px] h-[126px] shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M34 94C16 60 46 22 98 22C142 22 158 8 206 20C252 32 264 76 232 110C202 140 62 132 34 94Z"
        fill="#DCE9D9"
        opacity="0.7"
      />
      <rect
        x="72"
        y="30"
        width="136"
        height="84"
        rx="10"
        fill="#FAF8F4"
        stroke="#1F4D3A"
        strokeWidth="2.5"
      />
      <path
        d="M72 40C72 34.477 76.477 30 82 30H198C203.523 30 208 34.477 208 40V46H72V40Z"
        fill="#1F4D3A"
      />
      <rect x="88" y="60" width="28" height="22" rx="4" fill="#FBE38E" />
      <rect x="124" y="60" width="28" height="22" rx="4" fill="#DCE9D9" />
      <rect x="160" y="60" width="28" height="22" rx="4" fill="#E6F0F7" />
      <circle cx="206" cy="36" r="20" fill="#FBE38E" stroke="#1F4D3A" strokeWidth="2.5" />
      <path
        d="M206 24L209.6 31.3L217.6 32.5L211.8 38.1L213.2 46.1L206 42.3L198.8 46.1L200.2 38.1L194.4 32.5L202.4 31.3L206 24Z"
        fill="#FAF8F4"
        stroke="#1F4D3A"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function StarredPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)

  const [boards, setBoards] = useState([])
  const [workspaces, setWorkspaces] = useState([])
  const [starredWsIds, setStarredWsIds] = useState(loadStarredWs)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all') // 'all' | 'boards' | 'workspaces'
  const [sortBy, setSortBy] = useState('recent') // 'recent' | 'name'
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
    Promise.all([api.get('/boards'), api.get('/workspaces')])
      .then(([bRes, wRes]) => {
        if (cancelled) return
        setBoards(bRes.data.boards || [])
        setWorkspaces(wRes.data.workspaces || [])
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [navigate, dispatch, user])

  const starredBoards = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = boards.filter((b) => {
      if (!b.is_starred) return false
      if (!q) return true
      return (
        b.title.toLowerCase().includes(q) ||
        (b.workspace_name || '').toLowerCase().includes(q)
      )
    })
    return [...list].sort((a, b) =>
      sortBy === 'name'
        ? a.title.localeCompare(b.title)
        : new Date(b.updated_at || b.created_at).getTime() -
          new Date(a.updated_at || a.created_at).getTime()
    )
  }, [boards, search, sortBy])

  const starredWorkspaces = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = workspaces.filter((w) => {
      if (!starredWsIds.includes(w.id)) return false
      if (!q) return true
      return w.name.toLowerCase().includes(q)
    })
    return [...list].sort((a, b) =>
      sortBy === 'name'
        ? a.name.localeCompare(b.name)
        : new Date(b.updated_at || b.created_at).getTime() -
          new Date(a.updated_at || a.created_at).getTime()
    )
  }, [workspaces, starredWsIds, search, sortBy])

  async function handleUnstarBoard(board) {
    try {
      await api.patch(`/boards/${board.id}`, { is_starred: false })
      setBoards((prev) =>
        prev.map((b) => (b.id === board.id ? { ...b, is_starred: false } : b))
      )
    } catch {
      // Ignore quietly
    }
  }

  function handleUnstarWorkspace(wsId) {
    setStarredWsIds((prev) => {
      const next = prev.filter((id) => id !== wsId)
      try {
        localStorage.setItem(WS_STARS_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage quota issues
      }
      return next
    })
  }

  function handleLogout() {
    dispatch(logout())
    navigate('/login')
  }

  const totalStarred = starredBoards.length + starredWorkspaces.length
  const showWs = activeTab === 'all' || activeTab === 'workspaces'
  const showBoards = activeTab === 'all' || activeTab === 'boards'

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
        activeTab="starred"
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
                data-tour="starred-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search starred boards and workspaces..."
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
              onClick={() => navigate('/notifications')}
              aria-label="Notifications"
              className="p-2 rounded-lg text-[#3F3F3A] hover:bg-[#ECEAE4] cursor-pointer"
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
          {/* Hero */}
          <div className="flex items-center justify-between gap-6">
            <div className="space-y-1.5">
              <h1 className="font-heading text-3xl sm:text-[34px] font-bold text-[#222222] tracking-tight inline-flex items-center gap-2.5">
                <Star className="w-7 h-7 text-[#1F4D3A]" />
                <span>Starred</span>
              </h1>
              <p className="text-sm text-[#555550]">
                Your favourite boards and workspaces for quick access.
              </p>
            </div>
            <StarredIllustration />
          </div>

          {/* Tabs + Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8E6E0] pb-2.5">
            <div className="flex items-center gap-5">
              {[
                { id: 'all', label: `All Starred (${totalStarred})`, icon: LayoutGrid },
                { id: 'boards', label: `Boards (${starredBoards.length})`, icon: Monitor },
                { id: 'workspaces', label: `Workspaces (${starredWorkspaces.length})`, icon: Users },
              ].map(({ id, label, icon: Icon }) => {
                const active = activeTab === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`relative pb-2.5 inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer ${
                      active
                        ? 'text-[#1F4D3A]'
                        : 'text-[#5A5A54] hover:text-[#1F4D3A]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                    {active && (
                      <span className="absolute left-0 right-0 -bottom-[11px] h-[2.5px] bg-[#1F4D3A] rounded-full" />
                    )}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort starred items"
                className="rounded-lg border border-[#E2DFD7] bg-white px-3 py-1.5 text-xs font-semibold text-[#222222] outline-none focus:border-[#1F4D3A]"
              >
                <option value="recent">Recently Starred</option>
                <option value="name">Name (A–Z)</option>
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

          {loading ? (
            <div className="rounded-2xl border border-[#E8E6E0] bg-white p-10 text-center text-sm text-[#6B6B65]">
              Loading starred items…
            </div>
          ) : totalStarred === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D8D5CE] bg-white p-12 text-center space-y-3">
              <div className="mx-auto w-12 h-12 rounded-full bg-[#FBF3DC] text-[#C99124] flex items-center justify-center">
                <Star className="w-6 h-6" />
              </div>
              <h2 className="font-heading text-xl font-bold text-[#222222]">
                No starred items yet
              </h2>
              <p className="text-sm text-[#6B6B65] max-w-md mx-auto">
                Click the star icon on any board to pin it here for quick
                access.
              </p>
              <Link
                to="/boards"
                className="inline-flex items-center gap-2 rounded-lg bg-[#1F4D3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16382A]"
              >
                Browse Boards
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {showWs && starredWorkspaces.length > 0 && (
                <section className="space-y-3">
                  <h2 className="font-heading text-base font-bold text-[#222222] inline-flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#1F4D3A]" />
                    <span>Starred Workspaces ({starredWorkspaces.length})</span>
                  </h2>
                  <div
                    className={
                      viewMode === 'grid'
                        ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                        : 'space-y-3'
                    }
                  >
                    {starredWorkspaces.map((ws) => (
                      <div
                        key={ws.id}
                        className="rounded-2xl border border-[#E8E6E0] bg-white p-4 flex items-center justify-between gap-3 hover:border-[#1F4D3A]/45"
                      >
                        <Link
                          to={`/workspaces/${ws.id}`}
                          className="flex items-center gap-3.5 min-w-0 flex-1"
                        >
                          <span className="w-11 h-11 rounded-xl bg-[#EEF5EC] text-[#1F4D3A] flex items-center justify-center shrink-0">
                            <Users className="w-5 h-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-heading text-sm font-bold text-[#222222] truncate">
                              {ws.name}
                            </p>
                            <p className="text-xs text-[#6B6B65] capitalize">
                              {ws.board_count || 0} boards • {ws.my_role}
                            </p>
                          </div>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleUnstarWorkspace(ws.id)}
                          aria-label="Unstar workspace"
                          className="p-1.5 rounded-lg hover:bg-[#FAF8F4] cursor-pointer"
                        >
                          <Star className="w-4 h-4 fill-[#D49A2A] text-[#D49A2A]" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {showBoards && starredBoards.length > 0 && (
                <section className="space-y-3">
                  <h2 className="font-heading text-base font-bold text-[#222222] inline-flex items-center gap-2">
                    <Monitor className="w-4 h-4 text-[#1F4D3A]" />
                    <span>Starred Boards ({starredBoards.length})</span>
                  </h2>
                  <div
                    className={
                      viewMode === 'grid'
                        ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                        : 'space-y-3'
                    }
                  >
                    {starredBoards.map((board) => {
                      const tag =
                        templateBadge[board.template] || templateBadge.blank
                      return (
                        <div
                          key={board.id}
                          className="rounded-2xl border border-[#E8E6E0] bg-white p-4 flex items-start justify-between gap-3 hover:border-[#1F4D3A]/45"
                        >
                          <Link
                            to={`/boards/${board.id}`}
                            className="flex items-start gap-3.5 min-w-0 flex-1"
                          >
                            <span className="w-11 h-11 rounded-xl bg-[#EEF4F8] text-[#2E6F95] flex items-center justify-center shrink-0">
                              <Monitor className="w-5 h-5" />
                            </span>
                            <div className="min-w-0">
                              <p className="font-heading text-sm font-bold text-[#222222] truncate">
                                {board.title}
                              </p>
                              <p className="text-xs text-[#6B6B65] truncate mt-0.5">
                                in {board.workspace_name} •{' '}
                                {formatRelativeTime(
                                  board.updated_at || board.created_at
                                )}
                              </p>
                              <span
                                className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tag.bg}`}
                              >
                                {tag.label}
                              </span>
                            </div>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleUnstarBoard(board)}
                            aria-label="Unstar board"
                            title="Remove from Starred"
                            className="p-1.5 rounded-lg hover:bg-[#FAF8F4] cursor-pointer shrink-0"
                          >
                            <Star className="w-4 h-4 fill-[#D49A2A] text-[#D49A2A]" />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </main>
      </div>

      <PageTour tutorialId="starred" steps={STARRED_TOUR_STEPS} />
    </div>
  )
}

export default StarredPage
