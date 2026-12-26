import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  Calendar,
  ChevronDown,
  GraduationCap,
  Layers,
  LayoutGrid,
  Lightbulb,
  LineChart,
  LogOut,
  Menu,
  PenTool,
  Plus,
  Search,
  Star,
  Target,
  Users,
} from 'lucide-react'
import api from '../lib/api'
import { logout, setCredentials } from '../store/authSlice'
import DashboardSidebar from '../components/dashboard/DashboardSidebar'
import PageTour from '../components/onboarding/PageTour'

const TEMPLATES_TOUR_STEPS = [
  {
    target: 'templates-cats',
    title: 'Filter by Category',
    description:
      'Browse templates by brainstorming, architecture diagrams, planning, or workflows.',
  },
  {
    target: 'templates-grid',
    title: 'Launch a Template',
    description:
      'Click Use Template to create a brand-new board preloaded with that layout.',
  },
]
import BoardThumbnail from '../components/dashboard/BoardThumbnail'
import { CreateBoardModal } from '../components/boards/BoardModals'

const categories = [
  { id: 'all', label: 'All Templates', icon: LayoutGrid },
  { id: 'planning', label: 'Planning', icon: Calendar },
  { id: 'brainstorming', label: 'Brainstorming', icon: Lightbulb },
  { id: 'design', label: 'Design', icon: PenTool },
  { id: 'strategy', label: 'Strategy', icon: Target },
  { id: 'research', label: 'Research', icon: LineChart },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'product', label: 'Product', icon: Layers },
]

// Each template maps cleanly to a supported backend template enum value
const TEMPLATES = [
  {
    id: 'brainstorm',
    title: 'Brainstorming',
    desc: 'Generate, organize and refine ideas with your team.',
    category: 'brainstorming',
    audience: 'Team Collaboration',
    backendTemplate: 'brainstorm',
    popular: true,
  },
  {
    id: 'flowchart',
    title: 'System Architecture',
    desc: 'Map services, processes and decisions visually.',
    category: 'product',
    audience: 'Engineering',
    backendTemplate: 'architecture',
    popular: true,
  },
  {
    id: 'database',
    title: 'Database Design',
    desc: 'Model tables, relationships and schema structure.',
    category: 'product',
    audience: 'Backend & Data',
    backendTemplate: 'database',
    popular: true,
  },
  {
    id: 'planning',
    title: 'Sprint Planning',
    desc: 'Visualize work, track progress and stay aligned.',
    category: 'planning',
    audience: 'Project Management',
    backendTemplate: 'planning',
    popular: true,
  },
  {
    id: 'roadmap',
    title: 'Product Roadmap',
    desc: 'Align milestones, features and quarterly timelines.',
    category: 'strategy',
    audience: 'Product Teams',
    backendTemplate: 'planning',
    popular: false,
  },
  {
    id: 'wireframe',
    title: 'UI/UX Wireframe',
    desc: 'Sketch user flows, layouts and interactive screens.',
    category: 'design',
    audience: 'Design Studios',
    backendTemplate: 'wireframe',
    popular: false,
  },
  {
    id: 'retro',
    title: 'Team Retrospective',
    desc: 'Reflect on what worked, blockers and next actions.',
    category: 'brainstorming',
    audience: 'Remote Teams',
    backendTemplate: 'brainstorm',
    popular: false,
  },
  {
    id: 'research',
    title: 'Research Board',
    desc: 'Synthesize interviews, insights and findings.',
    category: 'research',
    audience: 'Research & Study',
    backendTemplate: 'wireframe',
    popular: false,
  },
]

const STARS_KEY = 'mirro_starred_templates'

function loadStarred() {
  try {
    const raw = localStorage.getItem(STARS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function TemplatesPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)

  const [workspaces, setWorkspaces] = useState([])
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [starred, setStarred] = useState(loadStarred)
  const [createOpen, setCreateOpen] = useState(false)
  const [presetTemplate, setPresetTemplate] = useState('blank')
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
    api
      .get('/workspaces')
      .then((res) => {
        const editable = (res.data.workspaces || []).filter(
          (w) => w.my_role === 'owner' || w.my_role === 'editor'
        )
        setWorkspaces(editable)
      })
      .catch(() => {})
  }, [navigate, dispatch, user])

  function toggleStar(id) {
    setStarred((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
      try {
        localStorage.setItem(STARS_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage quota issues
      }
      return next
    })
  }

  function openTemplate(backendTemplate) {
    setPresetTemplate(backendTemplate)
    setCreateOpen(true)
  }

  async function handleCreateBoard(payload) {
    const res = await api.post('/boards', payload)
    navigate(`/boards/${res.data.board.id}`)
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return TEMPLATES.filter((t) => {
      if (category !== 'all' && t.category !== category) return false
      if (!q) return true
      return (
        t.title.toLowerCase().includes(q) ||
        t.desc.toLowerCase().includes(q) ||
        t.audience.toLowerCase().includes(q)
      )
    })
  }, [category, search])

  const popularTemplates = filtered.filter((t) => t.popular)
  const allTemplates = filtered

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
        activeTab="templates"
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
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search templates..."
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
          {/* Heading */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-heading text-3xl sm:text-[34px] font-bold text-[#222222] tracking-tight">
                Templates
              </h1>
              <p className="mt-1 text-sm text-[#555550]">
                Get started quickly with ready-made board templates.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openTemplate('blank')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F4D3A] px-4 py-2.5 text-sm font-semibold text-[#FAF8F4] hover:bg-[#16382A] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create from Blank</span>
            </button>
          </div>

          {/* Category Filter Chips */}
          <div
            data-tour="templates-cats"
            className="flex flex-wrap items-center gap-2"
          >
            {categories.map(({ id, label, icon: Icon }) => {
              const active = category === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCategory(id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#1F4D3A] bg-[#EEF5EC] text-[#1F4D3A]'
                      : 'border-[#E2DFD7] bg-white text-[#3F3F3A] hover:border-[#1F4D3A]/50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              )
            })}
          </div>

          {/* Popular Templates */}
          {popularTemplates.length > 0 && (
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold text-[#222222]">
                  Popular Templates
                </h2>
                <button
                  type="button"
                  onClick={() => setCategory('all')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F4D3A] hover:underline cursor-pointer"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div
            data-tour="templates-grid"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5"
          >
                {popularTemplates.map((t) => {
                  const isStarred = starred.includes(t.id)
                  return (
                    <div
                      key={t.id}
                      className="group rounded-2xl border border-[#E8E6E0] bg-white overflow-hidden flex flex-col hover:border-[#1F4D3A]/45 transition-colors shadow-[0_2px_10px_rgba(34,34,34,0.03)]"
                    >
                      <div className="relative h-36 border-b border-[#F0EEE9]">
                        <BoardThumbnail template={t.backendTemplate} />
                        <button
                          type="button"
                          onClick={() => toggleStar(t.id)}
                          aria-label="Star template"
                          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-white/90 border border-[#E8E6E0] flex items-center justify-center text-[#6B6B65] hover:text-[#D49A2A] cursor-pointer"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              isStarred ? 'fill-[#D49A2A] text-[#D49A2A]' : ''
                            }`}
                          />
                        </button>
                      </div>
                      <div className="p-4 flex-1 flex flex-col gap-3">
                        <div className="flex-1">
                          <h3 className="font-heading text-[15px] font-bold text-[#222222]">
                            {t.title}
                          </h3>
                          <p className="mt-1 text-xs text-[#555550] leading-relaxed">
                            {t.desc}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B6B65]">
                            <Users className="w-3.5 h-3.5" />
                            {t.audience}
                          </span>
                          <button
                            type="button"
                            onClick={() => openTemplate(t.backendTemplate)}
                            title={`Use ${t.title} template`}
                            className="w-8 h-8 rounded-lg border border-[#E2DFD7] flex items-center justify-center text-[#1F4D3A] hover:bg-[#1F4D3A] hover:text-white transition-colors cursor-pointer"
                          >
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* All Templates */}
          <section className="space-y-3.5">
            <h2 className="font-heading text-lg font-bold text-[#222222]">
              All Templates ({allTemplates.length})
            </h2>
            {allTemplates.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D8D5CE] bg-white p-10 text-center text-sm text-[#6B6B65]">
                No templates match your filter. Try clearing the search or
                selecting <strong>All Templates</strong>.
              </div>
            ) : (
              <div
            data-tour="templates-grid"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5"
          >
                {allTemplates.map((t) => {
                  const isStarred = starred.includes(t.id)
                  return (
                    <button
                      key={`all-${t.id}`}
                      type="button"
                      onClick={() => openTemplate(t.backendTemplate)}
                      className="text-left rounded-2xl border border-[#E8E6E0] bg-white overflow-hidden hover:border-[#1F4D3A]/45 transition-colors cursor-pointer"
                    >
                      <div className="relative h-28 border-b border-[#F0EEE9]">
                        <BoardThumbnail template={t.backendTemplate} />
                        <span
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleStar(t.id)
                          }}
                          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white/90 border border-[#E8E6E0] flex items-center justify-center text-[#6B6B65]"
                        >
                          <Star
                            className={`w-3 h-3 ${
                              isStarred ? 'fill-[#D49A2A] text-[#D49A2A]' : ''
                            }`}
                          />
                        </span>
                      </div>
                      <div className="px-4 py-3 flex items-center justify-between gap-2">
                        <span className="font-heading text-sm font-bold text-[#222222] truncate">
                          {t.title}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#1F4D3A] shrink-0" />
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </section>
        </main>
      </div>

      {createOpen && (
        <CreateBoardModal
          workspaces={workspaces}
          defaultWorkspaceId={workspaces[0]?.id}
          defaultTemplate={presetTemplate}
          onClose={() => setCreateOpen(false)}
          onCreate={handleCreateBoard}
        />
      )}

      <PageTour tutorialId="templates" steps={TEMPLATES_TOUR_STEPS} />
    </div>
  )
}

export default TemplatesPage
