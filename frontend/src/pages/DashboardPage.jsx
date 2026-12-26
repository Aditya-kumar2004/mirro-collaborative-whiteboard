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
import WelcomeTourModal from '../components/onboarding/WelcomeTourModal'
import ContextualTourCard from '../components/onboarding/ContextualTourCard'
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
      viewBox="0 0 420 230"
      fill="none"
      className="hidden md:block w-full max-w-[400px] h-auto shrink-0 select-none"
      aria-hidden="true"
    >
      {/* Soft sage background blobs */}
      <path d="M55 210C18 175 18 110 68 74C115 40 198 18 282 32C358 44 405 106 392 178C384 205 360 214 330 214H55Z" fill="#DFECDA" />
      {/* Left leafy plant */}
      <path d="M40 208C22 172 16 128 24 98C44 124 49 164 42 208Z" fill="#8DC08E" opacity="0.85" />
      <path d="M46 208C34 176 42 138 56 116C66 146 60 180 48 208Z" fill="#6FA774" opacity="0.85" />
      {/* Right leafy plants */}
      <path d="M368 208C362 158 378 106 402 82C412 118 400 168 372 208Z" fill="#7AB37D" opacity="0.9" />
      <path d="M352 208C340 162 346 114 366 84C380 116 376 168 356 208Z" fill="#9BC99B" opacity="0.9" />

      {/* Accent burst lines top-right */}
      <line x1="334" y1="22" x2="338" y2="9" stroke="#B5563A" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="344" y1="28" x2="356" y2="17" stroke="#1F4D3A" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="349" y1="39" x2="362" y2="35" stroke="#B5563A" strokeWidth="2.4" strokeLinecap="round" />

      {/* Main digital whiteboard */}
      <rect x="64" y="34" width="266" height="148" rx="14" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="2.2" />
      {/* Left tool rail */}
      <line x1="94" y1="36" x2="94" y2="180" stroke="#E5EAE2" strokeWidth="1.4" />
      <path d="M76 54L84 62L79.8 62.6L78 66.5L76 54Z" fill="#1F4D3A" />
      <rect x="73" y="76" width="12" height="12" rx="2.5" stroke="#1F4D3A" strokeWidth="1.7" />
      <circle cx="79" cy="106" r="6" stroke="#1F4D3A" strokeWidth="1.7" />
      <text x="79" y="133" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1F4D3A">T</text>
      <path d="M73 158L85 146M85 146H78M85 146V153" stroke="#1F4D3A" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />

      {/* Sticky notes */}
      <rect x="114" y="72" width="46" height="44" rx="5" fill="#FBE38E" />
      <rect x="170" y="78" width="46" height="44" rx="5" fill="#F6BFB2" />

      {/* 3-node flowchart */}
      <rect x="255" y="56" width="38" height="20" rx="5" fill="#D4E8CE" stroke="#1F4D3A" strokeWidth="1.6" />
      <path d="M274 76V90M274 90H244V102M274 90H304V102" stroke="#1F4D3A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="225" y="102" width="38" height="20" rx="5" fill="#D4E8CE" stroke="#1F4D3A" strokeWidth="1.6" />
      <rect x="285" y="102" width="38" height="20" rx="5" fill="#D4E8CE" stroke="#1F4D3A" strokeWidth="1.6" />

      {/* Center potted plant */}
      <path d="M250 184C244 166 232 156 226 146C240 144 250 156 254 184Z" fill="#6DA671" />
      <path d="M258 184C264 162 276 152 284 146C282 162 272 174 260 184Z" fill="#89BF8B" />
      <path d="M254 184C252 162 254 142 258 134C264 148 262 168 256 184Z" fill="#4E8A55" />
      <path d="M244 182H268L264 208H248L244 182Z" fill="#DCE9D9" stroke="#1F4D3A" strokeWidth="1.6" strokeLinejoin="round" />

      {/* Standing teammate pointing at board */}
      <path d="M126 142C126 124 156 124 156 142L160 208H122L126 142Z" fill="#1F4D3A" />
      <path d="M150 142L180 124" stroke="#1F4D3A" strokeWidth="13" strokeLinecap="round" />
      <circle cx="182" cy="122" r="5.5" fill="#F2C9A8" />
      <line x1="183" y1="121" x2="192" y2="112" stroke="#1F4D3A" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="141" cy="112" r="14" fill="#F2C9A8" />
      <path d="M127 112C126 96 155 94 155 110C147 104 137 104 127 112Z" fill="#1E2421" />

      {/* Seated woman on laptop (left) */}
      <path d="M74 166C68 182 64 196 68 208H92C96 186 94 170 86 160Z" fill="#1E2421" />
      <path d="M84 166C84 156 108 156 112 174L118 208H82L84 166Z" fill="#FBF5EC" stroke="#E4DACB" strokeWidth="1.4" />
      <circle cx="96" cy="148" r="13" fill="#F2C9A8" />
      <path d="M83 148C82 134 109 133 108 148C101 142 92 142 83 148Z" fill="#1E2421" />
      <path d="M110 208L118 184H146L138 208H110Z" fill="#0F4A2E" />
      <rect x="98" y="205" width="46" height="4" rx="2" fill="#1F4D3A" />

      {/* Seated man with glasses thinking (right) */}
      <path d="M312 162C312 144 352 144 356 168L360 208H306L312 162Z" fill="#B5563A" />
      <circle cx="332" cy="134" r="14" fill="#F2C9A8" />
      <path d="M318 134C317 116 348 114 347 132C338 126 326 126 318 134Z" fill="#1E2421" />
      <circle cx="326" cy="135" r="3.4" stroke="#1E2421" strokeWidth="1.4" />
      <circle cx="335" cy="135" r="3.4" stroke="#1E2421" strokeWidth="1.4" />
      <line x1="329.4" y1="135" x2="331.6" y2="135" stroke="#1E2421" strokeWidth="1.4" />
      <path d="M276 208L284 184H314L306 208H276Z" fill="#0F4A2E" />
      <rect x="276" y="205" width="52" height="4" rx="2" fill="#1F4D3A" />

      {/* Ground baseline */}
      <line x1="16" y1="209" x2="404" y2="209" stroke="#1F4D3A" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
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
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [aiActionCount, setAiActionCount] = useState(0)
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true)
  const [toast, setToast] = useState(
    location.state?.deleted ? 'Workspace deleted successfully.' : ''
  )
  const [modal, setModal] = useState(null) // 'create' | 'edit' | 'delete' | 'invite' | null
  const [targetWorkspace, setTargetWorkspace] = useState(null)
  const [tourMode, setTourMode] = useState(null) // 'welcome' | 'dashboard' | null
  const [tourStep, setTourStep] = useState(0)

  const dashboardTourSteps = [
    {
      target: 'create-workspace',
      title: 'Create Your Workspace',
      description:
        'Start here to create a workspace and organize your boards and teammates.',
    },
    {
      target: 'workspaces-section',
      title: 'My Workspaces',
      description:
        'Quickly jump into any workspace you own or share with your team.',
    },
    {
      target: 'recent-boards',
      title: 'Recent Boards',
      description:
        'Pick up right where you left off on your latest whiteboards.',
    },
    {
      target: 'notifications-panel',
      title: 'Live Notifications',
      description:
        'See new comments, mentions, and workspace invites right from your dashboard.',
    },
    {
      target: 'ai-promo',
      title: 'AI Facilitator',
      description:
        'Click Explore AI anytime to cluster ideas, generate diagrams, and summarize boards.',
    },
  ]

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

    api
      .get('/notifications', { params: { page: 1, limit: 4 } })
      .then((res) => {
        setNotifications(res.data.notifications || [])
        setUnreadCount(Number(res.data.unread_count || 0))
      })
      .catch(() => {})

    api
      .get('/boards/ai/summary-stats')
      .then((res) => setAiActionCount(Number(res.data.total_ai_actions || 0)))
      .catch(() => {})

    // Load user-specific onboarding progress from PostgreSQL
    api
      .get('/onboarding')
      .then((res) => {
        const list = res.data.tutorials || []
        const byId = new Map(list.map((t) => [t.tutorial_id, t]))
        const welcome = byId.get('welcome')
        const dash = byId.get('dashboard')
        if (!welcome || (!welcome.completed && !welcome.skipped)) {
          setTourStep(welcome?.current_step || 0)
          setTourMode('welcome')
        } else if (!dash || (!dash.completed && !dash.skipped)) {
          setTourStep(dash?.current_step || 0)
          setTourMode('dashboard')
        }
      })
      .catch(() => {})
  }, [dispatch, navigate, user])

  const saveTourProgress = (tutorialId, payload) => {
    api.put(`/onboarding/${tutorialId}`, payload).catch(() => {})
  }

  const handleWelcomeStep = (nextStep) => {
    setTourStep(nextStep)
    saveTourProgress('welcome', {
      current_step: nextStep,
      completed: false,
      skipped: false,
    })
  }

  const handleWelcomeSkip = () => {
    saveTourProgress('welcome', {
      current_step: tourStep,
      completed: false,
      skipped: true,
    })
    setTourMode(null)
    setTourStep(0)
  }

  const handleWelcomeFinish = () => {
    saveTourProgress('welcome', {
      current_step: 4,
      completed: true,
      skipped: false,
    })
    setTourStep(0)
    setTourMode('dashboard')
  }

  const handleDashboardStep = (nextStep) => {
    setTourStep(nextStep)
    saveTourProgress('dashboard', {
      current_step: nextStep,
      completed: false,
      skipped: false,
    })
  }

  const handleDashboardSkip = () => {
    saveTourProgress('dashboard', {
      current_step: tourStep,
      completed: false,
      skipped: true,
    })
    setTourMode(null)
    setTourStep(0)
  }

  const handleDashboardFinish = () => {
    saveTourProgress('dashboard', {
      current_step: dashboardTourSteps.length - 1,
      completed: true,
      skipped: false,
    })
    setTourMode(null)
    setTourStep(0)
    showToast('Tour completed! You can replay it anytime from Help & Support.')
  }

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
    { label: 'AI Actions Used', value: aiActionCount, icon: Sparkles },
  ]

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#222222] flex">
      <DashboardSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadCount={unreadCount}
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
              onClick={() => navigate('/notifications')}
              className="relative p-2 rounded-lg text-[#222222] hover:bg-[#ECEAE4] transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" strokeWidth={1.8} />
              {unreadCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-[#B5563A] absolute top-1.5 right-1.5" />
              )}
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
                <div className="rounded-2xl border border-[#DCE5D8] bg-[#EDF4EB] px-6 sm:px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-6 overflow-hidden relative">
                  <div className="min-w-0 z-10 md:max-w-[54%]">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#4C6658]">
                      Welcome back,
                    </p>
                    <div className="flex items-end gap-2 mt-1">
                      <h1 className="font-heading text-[2rem] sm:text-[2.45rem] font-bold leading-none text-[#0F4A2E]">
                        {firstName}
                      </h1>
                      <span className="mb-1.5 h-[3px] w-11 rounded-full bg-[#6DA872] -rotate-3 shrink-0" />
                    </div>
                    <p className="mt-2.5 text-[14px] sm:text-[15px] leading-relaxed text-[#3D4B43] max-w-[340px]">
                      Turn your ideas into action with real-time collaboration
                      and AI.
                    </p>

                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-[400px]">
                      <button
                        type="button"
                        data-tour="create-workspace"
                        onClick={() => setModal('create')}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F4A2E] px-4 py-2.5 text-[13.5px] font-semibold text-[#FAF8F4] hover:bg-[#16382A] transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4 shrink-0" />
                        <span>Create Workspace</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('workspaces')}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4DCD2] bg-white px-4 py-2.5 text-[13.5px] font-semibold text-[#1E2E24] hover:border-[#0F4A2E] hover:text-[#0F4A2E] transition-colors cursor-pointer"
                      >
                        <FolderKanban className="w-4 h-4 shrink-0 text-[#0F4A2E]" />
                        <span>View Workspaces</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (workspaces.length > 0) {
                            navigate(`/workspaces/${workspaces[0].id}`)
                          } else {
                            setModal('create')
                          }
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4DCD2] bg-white px-4 py-2.5 text-[13.5px] font-semibold text-[#1E2E24] hover:border-[#0F4A2E] hover:text-[#0F4A2E] transition-colors cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4 shrink-0 text-[#0F4A2E]" />
                        <span>Invite Members</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => navigate('/ai')}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4DCD2] bg-white px-4 py-2.5 text-[13.5px] font-semibold text-[#1E2E24] hover:border-[#0F4A2E] hover:text-[#0F4A2E] transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 shrink-0 text-[#0F4A2E]" />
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
                <section data-tour="workspaces-section">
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
                <section data-tour="recent-boards">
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
                <section
                  data-tour="notifications-panel"
                  className="rounded-xl border border-[#E8E6E0] bg-white p-5"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h2 className="font-heading text-lg font-bold text-[#222222]">
                      Notifications
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigate('/notifications')}
                      className="text-xs font-semibold text-[#1F4D3A] hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-sm text-[#6B6B65]">
                      No notifications yet. Comments, mentions, and invites will
                      show up here.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {notifications.slice(0, 4).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => navigate(n.link || '/notifications')}
                          className={`w-full text-left rounded-lg px-2.5 py-2 border transition-colors cursor-pointer ${
                            !n.is_read
                              ? 'border-[#C9DCC5] bg-[#F2F7F0]'
                              : 'border-[#F0EEE9] hover:bg-[#FAF8F4]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#222222] truncate">
                              {n.title}
                            </p>
                            {!n.is_read && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#B5563A] shrink-0" />
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#5E5E57] line-clamp-2">
                            {n.message}
                          </p>
                          <p className="mt-1 text-[10px] text-[#7A7A72]">
                            {formatRelativeTime(n.created_at)}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                <section className="rounded-xl border border-[#E8E6E0] bg-white p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-[#1F4D3A]" />
                    <h2 className="font-heading text-lg font-bold text-[#222222]">
                      Recently Opened
                    </h2>
                  </div>
                  {boards.length === 0 && workspaces.length === 0 ? (
                    <p className="text-sm text-[#6B6B65]">
                      Your recent boards will appear here.
                    </p>
                  ) : (
                    <div className="space-y-1.5 mt-3">
                      {boards.slice(0, 4).map((board) => (
                        <button
                          key={`brd-${board.id}`}
                          type="button"
                          onClick={() => navigate(`/boards/${board.id}`)}
                          className="w-full flex items-center justify-between gap-2.5 text-[13.5px] py-1.5 text-left text-[#222222] hover:text-[#1F4D3A] border-b border-[#F0EEE9] last:border-b-0 cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Monitor className="w-4 h-4 text-[#1F4D3A] shrink-0" />
                            <span className="truncate font-medium">
                              {board.title}
                            </span>
                          </span>
                          <span className="text-[11px] text-[#7A7A72] shrink-0">
                            {formatRelativeTime(board.updated_at)}
                          </span>
                        </button>
                      ))}
                      {workspaces.slice(0, 2).map((ws) => (
                        <button
                          key={`ws-${ws.id}`}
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

      {/* First-Time Welcome Tutorial Modal */}
      {activeTab === 'dashboard' && tourMode === 'welcome' && (
        <WelcomeTourModal
          step={tourStep}
          onStepChange={handleWelcomeStep}
          onSkip={handleWelcomeSkip}
          onFinish={handleWelcomeFinish}
        />
      )}

      {/* Contextual Dashboard Tour */}
      {activeTab === 'dashboard' && tourMode === 'dashboard' && (
        <ContextualTourCard
          steps={dashboardTourSteps}
          stepIndex={tourStep}
          onStepChange={handleDashboardStep}
          onSkip={handleDashboardSkip}
          onFinish={handleDashboardFinish}
        />
      )}
    </div>
  )
}

export default DashboardPage
