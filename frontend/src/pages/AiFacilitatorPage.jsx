import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  ChevronDown,
  FileText,
  Layers,
  LogOut,
  Menu,
  Search,
  Sparkles,
  Workflow,
} from 'lucide-react'
import api from '../lib/api'
import { logout, setCredentials } from '../store/authSlice'
import DashboardSidebar from '../components/dashboard/DashboardSidebar'
import Pagination from '../components/common/Pagination'
import PageTour from '../components/onboarding/PageTour'

const AI_TOUR_STEPS = [
  {
    target: 'ai-feature-cards',
    title: 'Choose an AI Mode',
    description:
      'Click Try Now on Smart Clustering, Text-to-Diagram, or Board Summarization to prefill the prompt bar.',
  },
  {
    target: 'ai-prompt-bar',
    title: 'Prompt, Board & Mode',
    description:
      'Describe what you want, pick the target board and mode, and click Generate to run it via the AI Worker.',
  },
  {
    target: 'ai-sessions-list',
    title: 'Recent AI Sessions',
    description:
      'Browse paginated history with clear titles, status pills, and click Open to jump straight to the board preview.',
  },
]

function HeroAiIllustration() {
  return (
    <svg
      viewBox="0 0 280 140"
      className="hidden lg:block w-[250px] h-[126px] shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M34 90C14 58 44 20 96 20C140 20 158 8 206 20C252 32 264 76 232 108C202 138 62 130 34 90Z"
        fill="#DCE9D9"
        opacity="0.7"
      />
      <rect
        x="68"
        y="30"
        width="142"
        height="84"
        rx="10"
        fill="#FAF8F4"
        stroke="#1F4D3A"
        strokeWidth="2.5"
      />
      <path
        d="M68 40C68 34.477 72.477 30 78 30H200C205.523 30 210 34.477 210 40V46H68V40Z"
        fill="#1F4D3A"
      />
      <rect x="84" y="60" width="32" height="20" rx="3" fill="#FBE38E" />
      <rect x="84" y="84" width="32" height="18" rx="3" fill="#F8E9E2" />
      <rect x="128" y="64" width="38" height="28" rx="4" fill="#DCE9D9" />
      <circle cx="206" cy="36" r="22" fill="#1F4D3A" />
      <path
        d="M206 23L209.2 32.8L219 36L209.2 39.2L206 49L202.8 39.2L193 36L202.8 32.8L206 23Z"
        fill="#FAF8F4"
      />
    </svg>
  )
}

function ClusterMini() {
  return (
    <svg viewBox="0 0 220 96" className="w-full h-24" fill="none" aria-hidden="true">
      <rect x="18" y="14" width="84" height="68" rx="8" stroke="#9DBB98" strokeWidth="1.5" strokeDasharray="4 4" fill="#FAF8F4" />
      <rect x="28" y="26" width="28" height="28" rx="4" fill="#FBE38E" />
      <rect x="64" y="26" width="28" height="28" rx="4" fill="#E6F0F7" />
      <rect x="118" y="14" width="84" height="68" rx="8" stroke="#9DBB98" strokeWidth="1.5" strokeDasharray="4 4" fill="#FAF8F4" />
      <rect x="128" y="26" width="28" height="28" rx="4" fill="#BFE4B4" />
      <rect x="164" y="26" width="28" height="28" rx="4" fill="#DCE9D9" />
    </svg>
  )
}

function DiagramMini() {
  return (
    <svg viewBox="0 0 220 96" className="w-full h-24" fill="none" aria-hidden="true">
      <path d="M110 34V46M110 58H62V66M110 58H158V66" stroke="#2E6F95" strokeWidth="2" strokeLinecap="round" />
      <rect x="86" y="12" width="48" height="22" rx="5" fill="#C9DFEE" />
      <polygon points="110,44 128,58 110,72 92,58" fill="#B5563A" opacity="0.22" stroke="#B5563A" strokeWidth="1.8" />
      <rect x="38" y="66" width="48" height="20" rx="5" fill="#DCE9D9" />
      <rect x="134" y="66" width="48" height="20" rx="5" fill="#C9DFEE" />
    </svg>
  )
}

function SummaryMini() {
  return (
    <svg viewBox="0 0 220 96" className="w-full h-24" fill="none" aria-hidden="true">
      <rect x="44" y="14" width="120" height="68" rx="10" fill="#FAF8F4" stroke="#E5DEC9" strokeWidth="2" />
      <rect x="60" y="30" width="52" height="7" rx="3.5" fill="#1F4D3A" opacity="0.7" />
      <rect x="60" y="45" width="76" height="6" rx="3" fill="#B6CCB2" />
      <rect x="60" y="58" width="60" height="6" rx="3" fill="#DCE9D9" />
      <path d="M172 28L175 37L184 40L175 43L172 52L169 43L160 40L169 37L172 28Z" fill="#B5563A" />
      <path d="M185 52L187 57L192 59L187 61L185 66L183 61L178 59L183 57L185 52Z" fill="#D49A2A" />
    </svg>
  )
}

function formatSessionDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function describeSession(s) {
  const type = s.job_type
  const res = s.result_meta
  const prompt = s.input_meta?.prompt

  if (type === 'diagram') {
    const title =
      res?.title ||
      (prompt ? prompt.slice(0, 68) + (prompt.length > 68 ? '…' : '') : 'Diagram')
    const nodeCount = Array.isArray(res?.nodes) ? res.nodes.length : 0
    const edgeCount = Array.isArray(res?.edges) ? res.edges.length : 0
    const detail =
      s.status === 'completed' && nodeCount > 0
        ? `${nodeCount} shapes • ${edgeCount} connectors`
        : s.status === 'failed'
          ? 'Could not generate diagram — check prompt or API key.'
          : s.status === 'cancelled'
            ? 'Cancelled before finishing.'
            : prompt || `Working… ${s.progress || 0}%`
    return { title, typeLabel: 'Diagram', detail }
  }

  if (type === 'cluster') {
    const clusters = Array.isArray(res?.clusters) ? res.clusters : []
    const totalNotes = res?.totalNotes || 0
    const title =
      s.status === 'completed' && clusters.length > 0
        ? `Clustered ${totalNotes || 'notes'} into ${clusters.length} group${clusters.length > 1 ? 's' : ''}`
        : 'Smart Clustering'
    const detail =
      s.status === 'completed' && clusters.length > 0
        ? clusters.map((c) => c.name).join(', ')
        : s.status === 'failed'
          ? s.error_message || 'Add at least 2 sticky notes with text.'
          : s.status === 'cancelled'
            ? 'Cancelled before finishing.'
            : `Grouping sticky notes… ${s.progress || 0}%`
    return { title, typeLabel: 'Smart Cluster', detail }
  }

  const title = res?.mainTopics?.[0]
    ? `Summary: ${res.mainTopics[0]}`
    : 'Board Summary'
  const detail =
    s.status === 'completed' && res?.overview
      ? res.overview
      : s.status === 'failed'
        ? 'Could not summarize — try again with a valid API key.'
        : s.status === 'cancelled'
          ? 'Cancelled before finishing.'
          : `Analyzing board… ${s.progress || 0}%`
  return { title, typeLabel: 'Board Summary', detail }
}

const examples = [
  'Group these ideas by theme',
  'Create a URL shortener system architecture',
  'Summarize this board into action items',
]

function AiFacilitatorPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)

  const [boards, setBoards] = useState([])
  const [selectedBoardId, setSelectedBoardId] = useState('')
  const [jobType, setJobType] = useState('diagram')
  const [prompt, setPrompt] = useState('')
  const [sessions, setSessions] = useState([])
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 5,
    total: 0,
    totalPages: 1,
  })
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const promptSectionRef = useRef(null)
  const promptInputRef = useRef(null)

  const showNotice = (msg) => {
    setNotice(msg)
    setTimeout(() => setNotice(''), 3500)
  }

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
      .get('/boards')
      .then((res) => {
        const editable = (res.data.boards || []).filter(
          (b) => b.my_role === 'owner' || b.my_role === 'editor'
        )
        setBoards(editable)
        if (editable.length > 0) setSelectedBoardId(String(editable[0].id))
      })
      .catch(() => {})
  }, [navigate, dispatch, user])

  // Load paginated AI job history for the selected board (5 per page)
  useEffect(() => {
    if (!selectedBoardId) return
    let cancelled = false
    api
      .get(`/boards/${selectedBoardId}/ai/jobs`, {
        params: { page, limit: 5 },
      })
      .then((res) => {
        if (cancelled) return
        setSessions(res.data.jobs || [])
        if (res.data.pagination) setPagination(res.data.pagination)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [selectedBoardId, page])

  // Poll while any session on the current page is pending/processing
  useEffect(() => {
    if (!selectedBoardId) return
    const hasActive = sessions.some(
      (s) => s.status === 'pending' || s.status === 'processing'
    )
    if (!hasActive) return
    const timer = setInterval(() => {
      api
        .get(`/boards/${selectedBoardId}/ai/jobs`, {
          params: { page, limit: 5 },
        })
        .then((res) => {
          setSessions(res.data.jobs || [])
          if (res.data.pagination) setPagination(res.data.pagination)
        })
        .catch(() => {})
    }, 1500)
    return () => clearInterval(timer)
  }, [selectedBoardId, page, sessions])

  async function handleGenerate(e) {
    e.preventDefault()
    if (!selectedBoardId) {
      showNotice('Create or select a board first.')
      return
    }
    if (jobType === 'diagram' && prompt.trim().length < 5) {
      showNotice('Enter a prompt describing the diagram (at least 5 characters).')
      return
    }
    setSubmitting(true)
    try {
      const payload =
        jobType === 'diagram'
          ? { type: 'diagram', prompt: prompt.trim() }
          : { type: jobType }
      const res = await api.post(`/boards/${selectedBoardId}/ai/jobs`, payload)
      setPage(1)
      setSessions((prev) => [res.data.job, ...prev].slice(0, 5))
      setPagination((prev) => {
        const total = prev.total + 1
        return {
          ...prev,
          page: 1,
          total,
          totalPages: Math.max(1, Math.ceil(total / prev.limit)),
        }
      })
      showNotice('AI job queued! Open the board to preview and apply.')
    } catch (err) {
      showNotice(err.response?.data?.message || 'Unable to queue AI job.')
    } finally {
      setSubmitting(false)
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

  const cards = [
    {
      id: 'cluster',
      title: 'Smart Clustering',
      desc: 'Select sticky notes and let AI group them into labeled frames automatically.',
      bg: 'bg-[#EEF5EC] border-[#D4E2D0]',
      mini: <ClusterMini />,
      sample: 'Group these ideas by theme',
    },
    {
      id: 'diagram',
      title: 'Text-to-Diagram',
      desc: 'Describe an architecture or flow and generate an editable diagram directly on your board.',
      bg: 'bg-[#EEF4F8] border-[#D3E2EC]',
      mini: <DiagramMini />,
      sample: 'Create a URL shortener system architecture',
    },
    {
      id: 'summarize',
      title: 'Board Summarization',
      desc: 'Extract key topics, decisions, and actionable next steps from any brainstorming board.',
      bg: 'bg-[#F7F3E7] border-[#E5DEC9]',
      mini: <SummaryMini />,
      sample: 'Summarize this board into action items',
    },
  ]

  return (
    <div className="min-h-screen bg-[#FAF8F4] flex text-[#222222]">
      <DashboardSidebar
        activeTab="ai"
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
                readOnly
                onClick={() => navigate('/boards')}
                placeholder="Search workspaces, boards and more..."
                className="w-full rounded-xl border border-[#E2DFD7] bg-white pl-9 pr-14 py-2 text-sm text-[#222222] outline-none cursor-pointer"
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

        {notice && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#1F4D3A] px-4 py-1.5 text-xs font-semibold text-[#FAF8F4] shadow-md max-w-[90vw] text-center">
            {notice}
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 py-7 space-y-7">
          {/* Hero */}
          <div className="flex items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h1 className="font-heading text-3xl sm:text-[34px] font-bold text-[#222222] tracking-tight inline-flex items-center gap-3">
                <img
                  src="/images/mirro-ai-logo.jpg"
                  alt="Mirro AI Facilitator"
                  className="w-11 h-11 rounded-xl object-contain mix-blend-multiply shrink-0"
                />
                <span>AI Facilitator</span>
              </h1>
              <p className="text-sm sm:text-[15px] text-[#555550] leading-relaxed">
                Use AI to organize ideas, turn text into visual diagrams, and
                get quick, actionable summaries from your boards.
              </p>
            </div>
            <HeroAiIllustration />
          </div>

          {/* 3 Feature Cards */}
          <div
            data-tour="ai-feature-cards"
            className="grid grid-cols-1 md:grid-cols-3 gap-5"
          >
            {cards.map((c) => {
              const isSelected = jobType === c.id
              return (
              <div
                key={c.id}
                className={`rounded-2xl border p-5 flex flex-col gap-4 transition-all ${c.bg} ${
                  isSelected ? 'ring-2 ring-[#1F4D3A] shadow-sm' : ''
                }`}
              >
                <div>{c.mini}</div>
                <div className="flex-1">
                  <h2 className="font-heading text-lg font-bold text-[#222222]">
                    {c.title}
                  </h2>
                  <p className="mt-1 text-xs sm:text-[13px] text-[#4F4F49] leading-relaxed">
                    {c.desc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setJobType(c.id)
                    setPrompt(c.sample)
                    showNotice(
                      `${c.title} selected — click Generate below to run it on your board.`
                    )
                    promptSectionRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    })
                    setTimeout(() => promptInputRef.current?.focus(), 250)
                  }}
                  className={`self-start inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#1F4D3A] bg-[#1F4D3A] text-white'
                      : 'border-[#1F4D3A] bg-white text-[#1F4D3A] hover:bg-[#1F4D3A] hover:text-white'
                  }`}
                >
                  <span>Try Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              )
            })}
          </div>

          {/* Try It Now Prompt Bar */}
          <section
            ref={promptSectionRef}
            data-tour="ai-prompt-bar"
            className="space-y-3"
          >
            <h2 className="font-heading text-lg font-bold text-[#222222]">
              Try It Now
            </h2>
            <form
              onSubmit={handleGenerate}
              className="rounded-2xl border border-[#E2DFD7] bg-white p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shadow-[0_2px_10px_rgba(34,34,34,0.03)]"
            >
              <div className="flex items-center gap-2.5 flex-1 px-2">
                <Sparkles className="w-4 h-4 text-[#1F4D3A] shrink-0" />
                <input
                  ref={promptInputRef}
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder='e.g. "Group these ideas by theme", "Create a system architecture diagram", or "Summarize this board"'
                  className="w-full text-sm text-[#222222] outline-none bg-transparent py-1.5"
                />
              </div>

              {boards.length > 0 && (
                <select
                  value={selectedBoardId}
                  onChange={(e) => {
                    setSelectedBoardId(e.target.value)
                    setPage(1)
                  }}
                  aria-label="Target board"
                  className="rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-3 py-2 text-xs font-semibold text-[#222222] outline-none focus:border-[#1F4D3A]"
                >
                  {boards.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                aria-label="AI task type"
                className="rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-3 py-2 text-xs font-semibold text-[#222222] outline-none focus:border-[#1F4D3A]"
              >
                <option value="cluster">Cluster</option>
                <option value="diagram">Diagram</option>
                <option value="summarize">Summarize</option>
              </select>

              <button
                type="submit"
                disabled={submitting || !selectedBoardId}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1F4D3A] px-5 py-2.5 text-sm font-semibold text-[#FAF8F4] hover:bg-[#16382A] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span>{submitting ? 'Queuing…' : 'Generate'}</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              {examples.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setPrompt(ex)}
                  className="rounded-full border border-[#E2DFD7] bg-white px-3 py-1 text-xs font-medium text-[#4F4F49] hover:border-[#1F4D3A] hover:text-[#1F4D3A] cursor-pointer"
                >
                  {ex}
                </button>
              ))}
            </div>
          </section>

          {/* Recent AI Sessions (Human-Friendly DB History) */}
          <section data-tour="ai-sessions-list" className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-lg font-bold text-[#222222]">
                  Recent AI Sessions
                </h2>
                {pagination.total > 0 && (
                  <span className="rounded-full bg-[#ECEAE4] px-2 py-0.5 text-[11px] font-semibold text-[#555550]">
                    {pagination.total}
                  </span>
                )}
              </div>
              <Link
                to={selectedBoardId ? `/boards/${selectedBoardId}` : '/boards'}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F4D3A] hover:underline"
              >
                <span>Open Board</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {sessions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D8D5CE] bg-white p-8 text-center space-y-1.5">
                <p className="text-sm font-semibold text-[#222222]">
                  No AI sessions yet for this board
                </p>
                <p className="text-xs text-[#6B6B65]">
                  Run a clustering, diagram, or summary job above or from the
                  board editor AI sidebar.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#E8E6E0] bg-white divide-y divide-[#F0EEE9] overflow-hidden">
                {sessions.map((s) => {
                  const info = describeSession(s)
                  const boardTitle =
                    boards.find((b) => Number(b.id) === Number(s.board_id))
                      ?.title || `Board #${s.board_id}`
                  const isCluster = s.job_type === 'cluster'
                  const isDiagram = s.job_type === 'diagram'
                  const RunIcon = isCluster
                    ? Layers
                    : isDiagram
                      ? Workflow
                      : FileText
                  const iconBox = isCluster
                    ? 'bg-[#E5EFE2] text-[#1F4D3A]'
                    : isDiagram
                      ? 'bg-[#E6F0F7] text-[#2E6F95]'
                      : 'bg-[#F7F0DC] text-[#8A6213]'
                  const statusStyle =
                    s.status === 'completed'
                      ? 'bg-[#DCE9D9] text-[#1F4D3A]'
                      : s.status === 'failed' || s.status === 'cancelled'
                        ? 'bg-[#FCF2EE] text-[#B5563A]'
                        : 'bg-[#F7F0DC] text-[#8A6213]'
                  const dotStyle =
                    s.status === 'completed'
                      ? 'bg-[#1F4D3A]'
                      : s.status === 'failed' || s.status === 'cancelled'
                        ? 'bg-[#B5563A]'
                        : 'bg-[#B0831F] animate-pulse'

                  return (
                    <div
                      key={s.id}
                      className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8F4]/70 transition-colors"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${iconBox}`}
                        >
                          <RunIcon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-[14px] font-semibold text-[#222222] truncate">
                            {info.title}
                          </p>
                          <p className="text-xs text-[#555550] line-clamp-1">
                            {info.detail}
                          </p>
                          <p className="text-[11px] text-[#7A7A72] flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="font-semibold text-[#4F4F49]">
                              {info.typeLabel}
                            </span>
                            <span>•</span>
                            <span>Board: {boardTitle}</span>
                            {s.created_at && (
                              <>
                                <span>•</span>
                                <span>{formatSessionDate(s.created_at)}</span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 sm:pl-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusStyle}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${dotStyle}`}
                          />
                          {s.status}
                        </span>
                        <Link
                          to={`/boards/${s.board_id}?aiJob=${s.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D8D5CE] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F4D3A] hover:border-[#1F4D3A] hover:bg-[#F4F8F2] transition-colors"
                        >
                          <span>Open</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Pagination Footer */}
            <Pagination
              page={page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              label="sessions"
              onPageChange={setPage}
            />
          </section>
        </main>
      </div>

      <PageTour tutorialId="ai" steps={AI_TOUR_STEPS} />
    </div>
  )
}

export default AiFacilitatorPage
