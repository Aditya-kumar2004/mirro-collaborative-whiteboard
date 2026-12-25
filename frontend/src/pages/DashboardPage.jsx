import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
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
  MessageSquare,
  Monitor,
  MoreVertical,
  Plus,
  Search,
  Sparkles,
  Star,
  UserPlus,
  Users,
} from 'lucide-react'
import { logout } from '../store/authSlice'
import DashboardSidebar from '../components/dashboard/DashboardSidebar'
import BoardThumbnail from '../components/dashboard/BoardThumbnail'
import {
  CreateBoardModal,
  CreateWorkspaceModal,
  InviteMembersModal,
} from '../components/dashboard/DashboardModals'

const initialWorkspaces = [
  { id: 'ws-1', name: 'Final Year Project', members: 4, tone: 'sage' },
  { id: 'ws-2', name: 'Product Design', members: 3, tone: 'sand' },
  { id: 'ws-3', name: 'Team Brainstorming', members: 5, tone: 'terracotta' },
]

const initialBoards = [
  {
    id: 'b-1',
    workspaceId: 'ws-1',
    title: 'System Architecture',
    edited: 'Edited 2h ago',
    shortTime: '2h ago',
    type: 'architecture',
    starred: true,
    shared: true,
  },
  {
    id: 'b-2',
    workspaceId: 'ws-3',
    title: 'Brainstorming',
    edited: 'Edited 5h ago',
    shortTime: '5h ago',
    type: 'brainstorm',
    starred: false,
    shared: true,
  },
  {
    id: 'b-3',
    workspaceId: 'ws-2',
    title: 'UI/UX Design',
    edited: 'Edited 1d ago',
    shortTime: '1d ago',
    type: 'wireframe',
    starred: true,
    shared: true,
  },
  {
    id: 'b-4',
    workspaceId: 'ws-1',
    title: 'Database Design',
    edited: 'Edited 2d ago',
    shortTime: '2d ago',
    type: 'database',
    starred: false,
    shared: false,
  },
]

const initialNotifications = [
  {
    id: 'n-1',
    text: 'Rahul mentioned you in “System Architecture”',
    time: '10 min ago',
    unread: true,
    kind: 'comment',
  },
  {
    id: 'n-2',
    text: 'Priya replied to your comment',
    time: '45 min ago',
    unread: true,
    kind: 'comment',
  },
  {
    id: 'n-3',
    text: 'Board “UI/UX Design” was shared with you',
    time: '2 hours ago',
    unread: true,
    kind: 'share',
  },
]

const folderTones = {
  sage: 'bg-[#E5EFE2] text-[#1F4D3A]',
  sand: 'bg-[#F5ECD4] text-[#8B6A21]',
  terracotta: 'bg-[#F4DDD3] text-[#B5563A]',
}

function WelcomeIllustration() {
  return (
    <svg
      viewBox="0 0 280 128"
      fill="none"
      className="hidden md:block w-[250px] xl:w-[290px] h-auto shrink-0 select-none"
      aria-hidden="true"
    >
      {/* Background board */}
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
      {/* Sticky notes on board */}
      <rect x="92" y="28" width="22" height="20" rx="2" fill="#FBEBA4" stroke="#E5CF74" strokeWidth="1" />
      <rect x="128" y="24" width="22" height="20" rx="2" fill="#F4DDD3" stroke="#E2BFB0" strokeWidth="1" />
      <rect x="164" y="32" width="22" height="20" rx="2" fill="#DCE9D9" stroke="#BBD0B6" strokeWidth="1" />
      <rect x="122" y="56" width="26" height="20" rx="2" fill="#EFECE5" stroke="#D8D2C5" strokeWidth="1" />
      {/* Leaves left & right */}
      <path d="M26 116C8 94 6 62 16 44C30 58 34 90 26 116Z" fill="#DCE9D9" stroke="#1F4D3A" strokeWidth="1.3" />
      <path d="M242 116C260 94 264 62 254 44C240 58 236 90 242 116Z" fill="#DCE9D9" stroke="#1F4D3A" strokeWidth="1.3" />
      {/* Presenter figure */}
      <circle cx="62" cy="34" r="9" fill="#FAF8F4" stroke="#1F4D3A" strokeWidth="1.6" />
      <path d="M44 116V70C44 58 52 50 62 50C72 50 78 56 84 62L98 52" stroke="#1F4D3A" strokeWidth="1.6" strokeLinecap="round" fill="#DCE9D9" />
      {/* Seated teammate 1 */}
      <circle cx="116" cy="74" r="8" fill="#FAF8F4" stroke="#1F4D3A" strokeWidth="1.6" />
      <path d="M98 116V102C98 92 106 86 116 86C126 86 134 92 134 102V116" stroke="#1F4D3A" strokeWidth="1.6" fill="#FAF8F4" />
      {/* Seated teammate 2 */}
      <circle cx="192" cy="74" r="8" fill="#FAF8F4" stroke="#1F4D3A" strokeWidth="1.6" />
      <path d="M174 116V102C174 92 182 86 192 86C202 86 210 92 210 102V116" stroke="#1F4D3A" strokeWidth="1.6" fill="#DCE9D9" />
      {/* Laptop */}
      <path d="M150 116H186L180 96H148L150 116Z" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="1.5" />
      {/* Baseline */}
      <line x1="8" y1="116" x2="272" y2="116" stroke="#1F4D3A" strokeWidth="1.5" strokeOpacity="0.45" />
    </svg>
  )
}

function DashboardPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector((state) => state.auth.user)
  const searchRef = useRef(null)

  const displayName = user
    ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Aditya Kumar'
    : 'Aditya Kumar'
  const firstName = displayName.split(' ')[0] || 'Aditya'
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const [activeTab, setActiveTab] = useState('dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [workspaces, setWorkspaces] = useState(initialWorkspaces)
  const [boards, setBoards] = useState(initialBoards)
  const [notifications, setNotifications] = useState(initialNotifications)
  const [memberCount, setMemberCount] = useState(8)
  const [toast, setToast] = useState('')
  const [modal, setModal] = useState(null) // 'workspace' | 'board' | 'invite' | null

  const unreadCount = notifications.filter((n) => n.unread).length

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

  function showToast(msg) {
    setToast(msg)
    setTimeout(() => setToast(''), 2800)
  }

  function handleCreateWorkspace({ name }) {
    const tones = ['sage', 'sand', 'terracotta']
    const nextWs = {
      id: `ws-${Date.now()}`,
      name,
      members: 1,
      tone: tones[workspaces.length % tones.length],
    }
    setWorkspaces((prev) => [nextWs, ...prev])
    showToast(`Workspace “${name}” created.`)
  }

  function handleCreateBoard({ title, workspaceId, type }) {
    const nextBoard = {
      id: `b-${Date.now()}`,
      workspaceId,
      title,
      edited: 'Edited just now',
      shortTime: 'now',
      type,
      starred: false,
      shared: false,
    }
    setBoards((prev) => [nextBoard, ...prev])
    showToast(`Board “${title}” created.`)
  }

  function handleInvite({ email, role }) {
    setMemberCount((c) => c + 1)
    setNotifications((prev) => [
      {
        id: `n-${Date.now()}`,
        text: `Invited ${email} as ${role}`,
        time: 'Just now',
        unread: true,
        kind: 'share',
      },
      ...prev,
    ])
    showToast(`Invitation sent to ${email} (${role}).`)
  }

  function toggleStar(id) {
    setBoards((prev) =>
      prev.map((b) => (b.id === id ? { ...b, starred: !b.starred } : b))
    )
  }

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
  }

  function handleLogout() {
    dispatch(logout())
    navigate('/login')
  }

  const query = searchQuery.trim().toLowerCase()
  const filteredWorkspaces = workspaces.filter((w) =>
    w.name.toLowerCase().includes(query)
  )
  const filteredBoards = boards.filter((b) =>
    b.title.toLowerCase().includes(query)
  )

  const stats = [
    { label: 'Workspaces', value: workspaces.length, icon: FolderKanban },
    { label: 'Boards', value: boards.length, icon: Monitor },
    { label: 'Team Members', value: memberCount, icon: Users },
    { label: 'AI Actions Used', value: 6, icon: Sparkles },
  ]

  const displayedBoards =
    activeTab === 'starred'
      ? filteredBoards.filter((b) => b.starred)
      : activeTab === 'shared'
        ? filteredBoards.filter((b) => b.shared)
        : filteredBoards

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
                placeholder="Search workspaces, boards, or people..."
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

          {/* Right Header Actions */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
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
                  <p className="text-[11px] text-[#6B6B65]">Owner</p>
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

        {/* Main Workspace Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          {toast && (
            <div className="mb-4 rounded-lg border border-[#1F4D3A]/25 bg-[#DCE9D9]/70 px-4 py-2.5 text-sm font-medium text-[#1F4D3A]">
              {toast}
            </div>
          )}

          {activeTab === 'dashboard' ? (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left Primary Column */}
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
                        onClick={() => setModal('workspace')}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#1F4D3A] px-4 py-2.5 text-[13.5px] font-semibold text-[#FAF8F4] hover:bg-[#16382A] transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Create Workspace</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setModal('board')}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#D8D5CE] bg-white px-4 py-2.5 text-[13.5px] font-semibold text-[#222222] hover:border-[#1F4D3A] hover:text-[#1F4D3A] transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Create Board</span>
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

                {/* 4 Stats Cards */}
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

                {/* My Workspaces */}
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredWorkspaces.slice(0, 3).map((ws) => (
                      <div
                        key={ws.id}
                        className="rounded-xl border border-[#E8E6E0] bg-white p-4 flex items-center justify-between gap-3 hover:border-[#1F4D3A]/40 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div
                            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                              folderTones[ws.tone] || folderTones.sage
                            }`}
                          >
                            <Folder className="w-5 h-5" strokeWidth={1.8} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[14.5px] font-bold text-[#222222] truncate">
                              {ws.name}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-[#5E5E57]">
                              <Users className="w-3.5 h-3.5" />
                              <span>{ws.members} members</span>
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="p-1 rounded-md text-[#6B6B65] hover:bg-[#FAF8F4]"
                          aria-label="Workspace options"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Recent Boards */}
                <section>
                  <div className="flex items-center justify-between mb-3.5">
                    <h2 className="font-heading text-xl font-bold text-[#222222]">
                      Recent Boards
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('boards')}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#1F4D3A] hover:underline cursor-pointer"
                    >
                      <span>View All</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {filteredBoards.slice(0, 4).map((board) => (
                      <div
                        key={board.id}
                        className="group rounded-xl border border-[#E8E6E0] bg-white p-3 hover:border-[#1F4D3A]/45 transition-colors"
                      >
                        <BoardThumbnail type={board.type} />
                        <div className="mt-3 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[14.5px] font-bold text-[#222222] truncate">
                              {board.title}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-[#5E5E57]">
                              <Users className="w-3.5 h-3.5" />
                              <span>{board.edited}</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleStar(board.id)}
                            aria-label="Toggle star"
                            className="p-1 rounded-md text-[#6B6B65] hover:bg-[#FAF8F4] cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                board.starred
                                  ? 'fill-[#B5563A] text-[#B5563A]'
                                  : ''
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Right Secondary Rail */}
              <div className="xl:col-span-3 space-y-5">
                {/* Notifications Card */}
                <section className="rounded-xl border border-[#E8E6E0] bg-white p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-heading text-lg font-bold text-[#222222]">
                      Notifications
                    </h2>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F4D3A] hover:underline cursor-pointer"
                    >
                      <span>View All</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    {notifications.slice(0, 4).map((n) => (
                      <div key={n.id} className="flex items-start gap-3">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            n.kind === 'share'
                              ? 'bg-[#E5EFE2] text-[#1F4D3A]'
                              : 'bg-[#F5ECD4] text-[#8B6A21]'
                          }`}
                        >
                          {n.kind === 'share' ? (
                            <Users className="w-4 h-4" />
                          ) : (
                            <MessageSquare className="w-4 h-4" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] leading-snug text-[#222222]">
                            {n.text}
                          </p>
                          <p className="mt-1 text-[11.5px] text-[#6B6B65]">
                            {n.time}
                          </p>
                        </div>
                        {n.unread && (
                          <span className="w-2 h-2 rounded-full bg-[#B5563A] mt-2 shrink-0" />
                        )}
                      </div>
                    ))}
                  </div>
                </section>

                {/* Recently Opened Card */}
                <section className="rounded-xl border border-[#E8E6E0] bg-white p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Clock className="w-4 h-4 text-[#1F4D3A]" />
                    <h2 className="font-heading text-lg font-bold text-[#222222]">
                      Recently Opened
                    </h2>
                  </div>

                  <div className="space-y-3">
                    {boards.slice(0, 4).map((board) => (
                      <div
                        key={board.id}
                        className="flex items-center justify-between gap-2 text-[13.5px] py-1 border-b border-[#F0EEE9] last:border-b-0"
                      >
                        <span className="flex items-center gap-2.5 text-[#222222] font-medium truncate">
                          <Monitor className="w-4 h-4 text-[#1F4D3A] shrink-0" />
                          <span className="truncate">{board.title}</span>
                        </span>
                        <span className="text-xs text-[#6B6B65] shrink-0">
                          {board.shortTime}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          ) : (
            /* Secondary Tab Views */
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#222222] capitalize">
                    {activeTab === 'ai' ? 'AI Facilitator' : activeTab}
                  </h1>
                  <p className="mt-1 text-sm text-[#555550]">
                    Manage your Mirro workspaces, boards, and collaboration
                    tools.
                  </p>
                </div>

                {(activeTab === 'workspaces' || activeTab === 'boards') && (
                  <button
                    type="button"
                    onClick={() =>
                      setModal(activeTab === 'workspaces' ? 'workspace' : 'board')
                    }
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1F4D3A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16382A] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>
                      {activeTab === 'workspaces'
                        ? 'Create Workspace'
                        : 'Create Board'}
                    </span>
                  </button>
                )}
              </div>

              {activeTab === 'workspaces' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredWorkspaces.map((ws) => (
                    <div
                      key={ws.id}
                      className="rounded-xl border border-[#E8E6E0] bg-white p-5 flex items-center gap-4"
                    >
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                          folderTones[ws.tone] || folderTones.sage
                        }`}
                      >
                        <Folder className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-bold text-[#222222]">{ws.name}</p>
                        <p className="text-xs text-[#5E5E57]">
                          {ws.members} members
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {(activeTab === 'boards' ||
                activeTab === 'shared' ||
                activeTab === 'starred') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {displayedBoards.length === 0 ? (
                    <p className="text-sm text-[#555550] col-span-full">
                      No boards found here yet.
                    </p>
                  ) : (
                    displayedBoards.map((board) => (
                      <div
                        key={board.id}
                        className="rounded-xl border border-[#E8E6E0] bg-white p-3"
                      >
                        <BoardThumbnail type={board.type} />
                        <div className="mt-3 flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-[#222222]">
                              {board.title}
                            </p>
                            <p className="text-xs text-[#5E5E57]">
                              {board.edited}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleStar(board.id)}
                            className="p-1 text-[#6B6B65] cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                board.starred
                                  ? 'fill-[#B5563A] text-[#B5563A]'
                                  : ''
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'notifications' && (
                <div className="rounded-xl border border-[#E8E6E0] bg-white divide-y divide-[#E8E6E0]">
                  <div className="px-5 py-3 flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#222222]">
                      {unreadCount} unread
                    </span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-xs font-semibold text-[#1F4D3A] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className="px-5 py-4 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm text-[#222222]">{n.text}</p>
                        <p className="text-xs text-[#6B6B65] mt-0.5">
                          {n.time}
                        </p>
                      </div>
                      {n.unread && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#B5563A]" />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'ai' && (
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
              )}

              {(activeTab === 'templates' ||
                activeTab === 'help' ||
                activeTab === 'settings') && (
                <div className="rounded-xl border border-[#E8E6E0] bg-white p-6 text-sm text-[#4F4F49]">
                  {activeTab === 'templates' &&
                    'Starter templates (System Architecture, Brainstorming, UI/UX Wireframe, Database Design) can be created via the “Create Board” button.'}
                  {activeTab === 'help' &&
                    'Need help? Reach us anytime at support@mirro.app.'}
                  {activeTab === 'settings' && (
                    <div className="space-y-3">
                      <p className="font-bold text-[#222222]">
                        Signed in as {displayName}
                      </p>
                      <p>Role: Owner</p>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#B5563A]/40 px-4 py-2 text-sm font-semibold text-[#B5563A] hover:bg-[#B5563A]/10 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Log Out</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      {modal === 'workspace' && (
        <CreateWorkspaceModal
          onClose={() => setModal(null)}
          onCreate={handleCreateWorkspace}
        />
      )}
      {modal === 'board' && (
        <CreateBoardModal
          workspaces={workspaces}
          onClose={() => setModal(null)}
          onCreate={handleCreateBoard}
        />
      )}
      {modal === 'invite' && (
        <InviteMembersModal
          onClose={() => setModal(null)}
          onInvite={handleInvite}
        />
      )}
    </div>
  )
}

export default DashboardPage
