import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  BookOpen,
  ChevronDown,
  Code2,
  ExternalLink,
  Headphones,
  History,
  Keyboard,
  Layers,
  LayoutGrid,
  Lightbulb,
  LogOut,
  Menu,
  MessageSquare,
  Rocket,
  Search,
  Sparkles,
  Users,
} from 'lucide-react'
import api from '../lib/api'
import { logout, setCredentials } from '../store/authSlice'
import DashboardSidebar from '../components/dashboard/DashboardSidebar'

function HelpIllustration() {
  return (
    <svg
      viewBox="0 0 280 140"
      className="hidden lg:block w-[250px] h-[126px] shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M32 96C14 62 46 22 98 22C142 22 160 8 208 20C254 32 266 78 234 112C204 142 60 134 32 96Z"
        fill="#DCE9D9"
        opacity="0.7"
      />
      {/* Books */}
      <rect x="44" y="96" width="44" height="10" rx="3" fill="#FAF8F4" stroke="#1F4D3A" strokeWidth="2" />
      <rect x="48" y="86" width="40" height="10" rx="3" fill="#DCE9D9" stroke="#1F4D3A" strokeWidth="2" />
      {/* Laptop */}
      <rect x="92" y="34" width="110" height="68" rx="7" fill="#FAF8F4" stroke="#1F4D3A" strokeWidth="2.5" />
      <rect x="82" y="102" width="130" height="8" rx="4" fill="#1F4D3A" />
      <circle cx="147" cy="68" r="19" fill="#EEF5EC" stroke="#1F4D3A" strokeWidth="2.2" />
      <text
        x="147"
        y="76"
        textAnchor="middle"
        fill="#1F4D3A"
        fontSize="24"
        fontWeight="700"
        fontFamily="Inter, system-ui, sans-serif"
      >
        ?
      </text>
      {/* Plant */}
      <rect x="218" y="86" width="22" height="24" rx="4" fill="#FAF8F4" stroke="#1F4D3A" strokeWidth="2" />
      <path d="M229 86C229 70 216 62 216 54C226 54 232 62 229 86Z" fill="#1F4D3A" opacity="0.85" />
      <path d="M229 86C229 72 242 64 244 52C234 54 228 66 229 86Z" fill="#63986F" />
    </svg>
  )
}

const TOPICS = [
  {
    id: 'start',
    icon: Rocket,
    title: 'Getting Started with Mirro',
    answer:
      'Create a workspace from the Dashboard, invite your team by email, and create your first board using a blank canvas or template. Everything saves locally and syncs live over WebSockets.',
  },
  {
    id: 'workspaces',
    icon: Layers,
    title: 'Creating and Managing Workspaces',
    answer:
      'Workspaces group related boards and team members. Mirro supports four strict roles enforced on the backend: Owner, Editor, Commenter, and Viewer. Owners can invite members, change roles, or transfer ownership atomically.',
  },
  {
    id: 'realtime',
    icon: Users,
    title: 'Collaborating in Real Time',
    answer:
      'Open the same board in multiple tabs or share the link with workspace members. You will see live cursors, collaborator avatars, instant Yjs CRDT synchronization, and per-user Undo/Redo.',
  },
  {
    id: 'ai',
    icon: Sparkles,
    title: 'Using the AI Facilitator',
    answer:
      'Owners and Editors can access Smart Clustering, Text-to-Diagram, and Board Summarization. Commenters and Viewers have read-only access to AI board modifications. Full async BullMQ + LLM processing connects in Phase 8.',
  },
  {
    id: 'templates',
    icon: LayoutGrid,
    title: 'Templates and Reusable Boards',
    answer:
      'Visit Templates in the sidebar to filter by category and launch Brainstorming, System Architecture, Database Design, Sprint Planning, or Wireframe boards with one click.',
  },
  {
    id: 'versions',
    icon: History,
    title: 'Board Version History & Restore',
    answer:
      'Crash-safe PostgreSQL binary Yjs snapshots, automatic compaction every 50 updates, version restore, and offline y-indexeddb sync are scheduled for Phase 5.',
  },
]

const SHORTCUTS = [
  { keys: 'Ctrl / Cmd + A', action: 'Select all objects' },
  { keys: 'Ctrl / Cmd + C / X / V', action: 'Copy, cut, paste' },
  { keys: 'Ctrl / Cmd + D', action: 'Duplicate selection' },
  { keys: 'Ctrl / Cmd + Z / Shift + Z', action: 'Per-user Undo / Redo' },
  { keys: 'Ctrl / Cmd + G / Shift + G', action: 'Group / Ungroup' },
  { keys: 'Delete / Backspace', action: 'Delete unlocked objects' },
  { keys: 'Escape', action: 'Deselect' },
]

function HelpSupportPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)

  const [query, setQuery] = useState('')
  const [openTopic, setOpenTopic] = useState('start')
  const [showShortcuts, setShowShortcuts] = useState(false)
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
  }, [navigate, dispatch, user])

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return TOPICS
    return TOPICS.filter(
      (t) =>
        t.title.toLowerCase().includes(q) || t.answer.toLowerCase().includes(q)
    )
  }, [query])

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
        activeTab="help"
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
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search workspaces, boards and help..."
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
              <h1 className="font-heading text-3xl sm:text-[34px] font-bold text-[#222222] tracking-tight">
                Help &amp; Support
              </h1>
              <p className="text-sm text-[#555550]">
                Find answers, learn how to use Mirro, or get in touch with our
                support team.
              </p>
            </div>
            <HelpIllustration />
          </div>

          {/* Search Bar */}
          <form
            onSubmit={(e) => e.preventDefault()}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#7A7A72] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for help articles, guides, or topics..."
                className="w-full rounded-xl border border-[#E2DFD7] bg-white pl-10 pr-4 py-3 text-sm text-[#222222] outline-none focus:border-[#1F4D3A]"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#1F4D3A] px-6 py-3 text-sm font-semibold text-[#FAF8F4] hover:bg-[#16382A] cursor-pointer shrink-0"
            >
              Search
            </button>
          </form>

          {/* 4 Quick Category Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => setOpenTopic('start')}
              className="rounded-2xl border border-[#E8E6E0] bg-white p-4 flex items-center gap-3.5 text-left hover:border-[#1F4D3A]/45 cursor-pointer"
            >
              <span className="w-11 h-11 rounded-xl bg-[#EEF5EC] text-[#1F4D3A] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-heading text-sm font-bold text-[#222222]">
                  Documentation
                </p>
                <p className="text-xs text-[#6B6B65] mt-0.5">
                  Guides for every module.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#1F4D3A] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setShowShortcuts((s) => !s)}
              className="rounded-2xl border border-[#E8E6E0] bg-white p-4 flex items-center gap-3.5 text-left hover:border-[#1F4D3A]/45 cursor-pointer"
            >
              <span className="w-11 h-11 rounded-xl bg-[#EEF4F8] text-[#2E6F95] flex items-center justify-center shrink-0">
                <Keyboard className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-heading text-sm font-bold text-[#222222]">
                  Keyboard Shortcuts
                </p>
                <p className="text-xs text-[#6B6B65] mt-0.5">
                  Work faster on canvas.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#2E6F95] shrink-0" />
            </button>

            <button
              type="button"
              onClick={async () => {
                try {
                  await api.post('/onboarding/reset-all')
                } catch {
                  // Navigate anyway so user reaches dashboard
                }
                navigate('/dashboard')
              }}
              className="rounded-2xl border border-[#1F4D3A]/35 bg-[#F2F7F0] p-4 flex items-center gap-3.5 text-left hover:border-[#1F4D3A] cursor-pointer"
            >
              <span className="w-11 h-11 rounded-xl bg-[#1F4D3A] text-white flex items-center justify-center shrink-0">
                <Lightbulb className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-heading text-sm font-bold text-[#1F4D3A]">
                  Take a Tour
                </p>
                <p className="text-xs text-[#4F5B53] mt-0.5">
                  Replay Welcome &amp; all page tours.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#1F4D3A] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setOpenTopic('realtime')}
              className="rounded-2xl border border-[#E8E6E0] bg-white p-4 flex items-center gap-3.5 text-left hover:border-[#1F4D3A]/45 cursor-pointer"
            >
              <span className="w-11 h-11 rounded-xl bg-[#F7F3E7] text-[#8C6A2A] flex items-center justify-center shrink-0">
                <Lightbulb className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-heading text-sm font-bold text-[#222222]">
                  Best Practices
                </p>
                <p className="text-xs text-[#6B6B65] mt-0.5">
                  Tips for team sessions.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#8C6A2A] shrink-0" />
            </button>

            <a
              href="mailto:support@mirro.app"
              className="rounded-2xl border border-[#E8E6E0] bg-white p-4 flex items-center gap-3.5 text-left hover:border-[#1F4D3A]/45"
            >
              <span className="w-11 h-11 rounded-xl bg-[#FBF1EC] text-[#B5563A] flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-heading text-sm font-bold text-[#222222]">
                  Contact Support
                </p>
                <p className="text-xs text-[#6B6B65] mt-0.5">
                  Email our support team.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#B5563A] shrink-0" />
            </a>
          </div>

          {showShortcuts && (
            <section className="rounded-2xl border border-[#E8E6E0] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-[#222222]">
                  Canvas Keyboard Shortcuts
                </h2>
                <button
                  type="button"
                  onClick={() => setShowShortcuts(false)}
                  className="text-xs font-semibold text-[#6B6B65] hover:text-[#222222] cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {SHORTCUTS.map((s) => (
                  <div
                    key={s.keys}
                    className="flex items-center justify-between gap-3 rounded-lg bg-[#FAF8F4] px-3 py-2"
                  >
                    <span className="text-[#4F4F49]">{s.action}</span>
                    <kbd className="rounded border border-[#D8D5CE] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1F4D3A] shrink-0">
                      {s.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 2-Column Body */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Popular Help Topics Accordion */}
            <section className="xl:col-span-8 rounded-2xl border border-[#E8E6E0] bg-white p-5 sm:p-6 space-y-3">
              <h2 className="font-heading text-lg font-bold text-[#222222]">
                Popular Help Topics
              </h2>
              <div className="divide-y divide-[#F0EEE9]">
                {filteredTopics.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#6B6B65]">
                    No topics match &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  filteredTopics.map(({ id, icon: Icon, title, answer }) => {
                    const isOpen = openTopic === id
                    return (
                      <div key={id} className="py-3">
                        <button
                          type="button"
                          onClick={() => setOpenTopic(isOpen ? null : id)}
                          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <span className="w-9 h-9 rounded-lg bg-[#EEF5EC] text-[#1F4D3A] flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" />
                            </span>
                            <span className="text-sm font-semibold text-[#222222]">
                              {title}
                            </span>
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-[#6B6B65] transition-transform shrink-0 ${
                              isOpen ? 'rotate-180 text-[#1F4D3A]' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <p className="mt-2.5 pl-12 pr-4 text-xs sm:text-[13px] text-[#4F4F49] leading-relaxed">
                            {answer}
                          </p>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </section>

            {/* Right Rail */}
            <div className="xl:col-span-4 space-y-5">
              <section className="rounded-2xl border border-[#E8E6E0] bg-white p-5 space-y-3">
                <h2 className="font-heading text-base font-bold text-[#222222]">
                  Quick Resources
                </h2>
                <div className="space-y-1 text-sm">
                  <button
                    type="button"
                    onClick={() => setShowShortcuts(true)}
                    className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-[#2C2C29] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Keyboard className="w-4 h-4 text-[#1F4D3A]" />
                      Keyboard Shortcuts
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#7A7A72]" />
                  </button>
                  <Link
                    to="/terms"
                    className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-[#2C2C29] hover:bg-[#FAF8F4]"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <BookOpen className="w-4 h-4 text-[#1F4D3A]" />
                      Terms &amp; Policies
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#7A7A72]" />
                  </Link>
                  <Link
                    to="/ai"
                    className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-[#2C2C29] hover:bg-[#FAF8F4]"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Code2 className="w-4 h-4 text-[#1F4D3A]" />
                      AI Facilitator Guide
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#7A7A72]" />
                  </Link>
                </div>
              </section>

              <section className="rounded-2xl border border-[#DCE5D8] bg-[#EEF5EC] p-5 flex items-start gap-3.5">
                <span className="w-11 h-11 rounded-xl bg-white text-[#1F4D3A] border border-[#CFDDCB] flex items-center justify-center shrink-0">
                  <Headphones className="w-5 h-5" />
                </span>
                <div className="space-y-2.5">
                  <div>
                    <h2 className="font-heading text-base font-bold text-[#222222]">
                      Still need help?
                    </h2>
                    <p className="text-xs text-[#4F4F49] mt-0.5">
                      Reach our team at <strong>support@mirro.app</strong>.
                    </p>
                  </div>
                  <a
                    href="mailto:support@mirro.app"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4D3A] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#16382A]"
                  >
                    <span>Contact Support</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

export default HelpSupportPage
