import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar,
  ChevronDown,
  Folder,
  LayoutGrid,
  List,
  LogOut,
  Menu,
  Monitor,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import api from '../lib/api'
import { logout, setCredentials } from '../store/authSlice'
import {
  formatDate,
  formatRelativeTime,
  roleBadgeStyles,
  workspaceColorStyles,
} from '../lib/workspaceStyles'
import DashboardSidebar from '../components/dashboard/DashboardSidebar'
import BoardThumbnail from '../components/dashboard/BoardThumbnail'
import { CreateBoardModal } from '../components/boards/BoardModals'
import {
  DeleteWorkspaceModal,
  EditWorkspaceModal,
} from '../components/dashboard/DashboardModals'

function WorkspaceDetailsPage() {
  const { workspaceId } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)

  const [workspace, setWorkspace] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [activeTab, setActiveTab] = useState('boards') // 'boards' | 'members' | 'settings'
  const [viewMode, setViewMode] = useState('grid') // 'grid' | 'list'
  const [boardSearch, setBoardSearch] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [modal, setModal] = useState(null) // 'edit' | 'delete' | null

  const showNotice = (msg) => {
    setNotice(msg)
    setTimeout(() => setNotice(''), 3000)
  }

  const fetchDetails = useCallback(async () => {
    try {
      const res = await api.get(`/workspaces/${workspaceId}`)
      setWorkspace(res.data.workspace)
      setError('')
    } catch (err) {
      if (err.response?.status === 401) {
        dispatch(logout())
        navigate('/login')
        return
      }
      setError(err.response?.data?.message || 'Unable to load this workspace.')
    } finally {
      setLoading(false)
    }
  }, [workspaceId, navigate, dispatch])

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
      .get(`/workspaces/${workspaceId}`)
      .then((res) => {
        if (!cancelled) {
          setWorkspace(res.data.workspace)
          setError('')
        }
      })
      .catch((err) => {
        if (cancelled) return
        if (err.response?.status === 401) {
          dispatch(logout())
          navigate('/login')
          return
        }
        setError(err.response?.data?.message || 'Unable to load this workspace.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [workspaceId, navigate, dispatch, user])

  async function handleSave(id, payload) {
    await api.patch(`/workspaces/${id}`, payload)
    await fetchDetails()
    showNotice('Workspace updated successfully.')
  }

  async function handleDelete(id) {
    await api.delete(`/workspaces/${id}`)
    navigate('/dashboard', { state: { tab: 'workspaces', deleted: true } })
  }

  async function handleCreateBoard(payload) {
    const res = await api.post('/boards', payload)
    navigate(`/boards/${res.data.board.id}`)
  }

  function handleSidebarSelect(tabId) {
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

  const colorStyle =
    workspaceColorStyles[workspace?.color] || workspaceColorStyles.sky

  const filteredMembers = (workspace?.members || []).filter((m) => {
    if (!boardSearch.trim()) return true
    const q = boardSearch.toLowerCase()
    return (
      `${m.first_name} ${m.last_name}`.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q)
    )
  })

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#222222] flex">
      <DashboardSidebar
        activeTab="workspaces"
        onSelectTab={handleSidebarSelect}
        unreadCount={0}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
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
                type="text"
                value={boardSearch}
                onChange={(e) => setBoardSearch(e.target.value)}
                placeholder="Search boards, members, or content..."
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
                  <p className="text-[11px] text-[#6B6B65] capitalize">
                    {workspace?.my_role || 'Member'}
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
                      handleSidebarSelect('settings')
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
          {loading ? (
            <div className="rounded-2xl border border-[#E8E6E0] bg-white p-12 text-center text-sm text-[#555550]">
              Loading workspace details...
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-[#B5563A]/40 bg-[#B5563A]/10 p-8 text-center space-y-3">
              <p className="font-heading text-xl font-bold text-[#8B3E28]">
                {error}
              </p>
              <Link
                to="/dashboard"
                state={{ tab: 'workspaces' }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1F4D3A] px-4 py-2 text-sm font-semibold text-white"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Workspaces</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left Primary Column */}
              <div className="xl:col-span-8 space-y-5">
                <Link
                  to="/dashboard"
                  state={{ tab: 'workspaces' }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3F3F3A] hover:text-[#1F4D3A]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Workspaces</span>
                </Link>

                {notice && (
                  <div className="rounded-lg border border-[#1F4D3A]/25 bg-[#DCE9D9]/70 px-4 py-2.5 text-sm font-medium text-[#1F4D3A]">
                    {notice}
                  </div>
                )}

                {/* Workspace Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <div
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border border-[#D8E2EC]/60 ${colorStyle.bg} ${colorStyle.text}`}
                    >
                      <Folder className="w-7 h-7" strokeWidth={1.8} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#222222]">
                          {workspace.name}
                        </h1>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            roleBadgeStyles[workspace.my_role] ||
                            roleBadgeStyles.viewer
                          }`}
                        >
                          {workspace.my_role}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#4F4F49] max-w-xl">
                        {workspace.description ||
                          'A workspace for brainstorming, design, and project collaboration.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        showNotice(
                          'Member invitation API will be connected in the RBAC module.'
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-lg border border-[#D8D5CE] bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#222222] hover:border-[#1F4D3A] hover:text-[#1F4D3A] cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Invite Members</span>
                    </button>

                    {workspace.is_owner && (
                      <button
                        type="button"
                        onClick={() => setModal('edit')}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#D8D5CE] bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#222222] hover:border-[#1F4D3A] hover:text-[#1F4D3A] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                        <span>Edit Workspace</span>
                      </button>
                    )}

                    {workspace.is_owner && (
                      <button
                        type="button"
                        onClick={() => setModal('delete')}
                        title="Delete Workspace"
                        className="p-2 rounded-lg border border-[#D8D5CE] bg-white text-[#6B6B65] hover:border-[#B5563A] hover:text-[#B5563A] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Underline Tabs */}
                <div className="flex items-center gap-6 border-b border-[#E8E6E0] overflow-x-auto">
                  {[
                    {
                      id: 'boards',
                      label: `Boards (${workspace.board_count})`,
                      icon: Monitor,
                    },
                    {
                      id: 'members',
                      label: `Members (${workspace.member_count})`,
                      icon: Users,
                    },
                    {
                      id: 'settings',
                      label: 'Settings',
                      icon: Settings,
                    },
                  ].map(({ id, label, icon: Icon }) => {
                    const active = activeTab === id
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActiveTab(id)}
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

                {/* Tab: Boards */}
                {activeTab === 'boards' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 rounded-lg border border-[#E2DFD7] bg-white px-3 py-2 text-sm font-medium text-[#222222]">
                        All Boards
                        <ChevronDown className="w-4 h-4 text-[#6B6B65]" />
                      </span>

                      <div className="flex items-center gap-2">
                        <div className="inline-flex rounded-lg border border-[#E2DFD7] bg-white p-0.5">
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

                    <div
                      className={
                        viewMode === 'grid'
                          ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
                          : 'space-y-3'
                      }
                    >
                      {/* Create Board Action Card */}
                      <button
                        type="button"
                        onClick={() => setModal('create-board')}
                        className="min-h-[196px] rounded-2xl border-2 border-dashed border-[#D2CFC6] bg-white/60 hover:bg-white hover:border-[#1F4D3A] transition-colors flex flex-col items-center justify-center p-6 text-center cursor-pointer"
                      >
                        <span className="w-11 h-11 rounded-full bg-[#1F4D3A] text-white flex items-center justify-center mb-3">
                          <Plus className="w-5 h-5" />
                        </span>
                        <p className="font-body text-[15px] font-bold text-[#222222]">
                          Create Board
                        </p>
                        <p className="mt-1 text-xs text-[#6B6B65]">
                          Start a new whiteboard in this workspace
                        </p>
                      </button>

                      {(workspace.boards || []).length === 0 ? (
                        <div className="sm:col-span-1 lg:col-span-2 min-h-[196px] rounded-2xl border border-[#E8E6E0] bg-white p-6 flex flex-col items-center justify-center text-center">
                          <div className="w-11 h-11 rounded-xl bg-[#E5EFE2] text-[#1F4D3A] flex items-center justify-center mb-3">
                            <Monitor className="w-5 h-5" />
                          </div>
                          <p className="font-heading text-lg font-bold text-[#222222]">
                            No boards in this workspace yet
                          </p>
                          <p className="mt-1 text-sm text-[#6B6B65] max-w-sm">
                            Click Create Board to start turning your ideas into
                            something real.
                          </p>
                        </div>
                      ) : (
                        workspace.boards.map((board) => (
                          <button
                            key={board.id}
                            type="button"
                            onClick={() => navigate(`/boards/${board.id}`)}
                            className="min-h-[196px] rounded-2xl border border-[#E8E6E0] bg-white p-3.5 text-left hover:border-[#1F4D3A]/45 transition-colors cursor-pointer"
                          >
                            <BoardThumbnail type={board.template} />
                            <p className="mt-2.5 text-sm font-bold text-[#222222] truncate">
                              {board.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[#5E5E57]">
                              Edited {formatRelativeTime(board.updated_at)}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* Tab: Members */}
                {activeTab === 'members' && (
                  <div className="rounded-2xl border border-[#E8E6E0] bg-white divide-y divide-[#F0EEE9]">
                    {filteredMembers.map((m) => {
                      const mInitials = `${m.first_name?.[0] || ''}${m.last_name?.[0] || ''}`.toUpperCase()
                      return (
                        <div
                          key={m.id}
                          className="p-4 sm:p-5 flex items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span className="w-10 h-10 rounded-full bg-[#1F4D3A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {mInitials}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#222222] truncate">
                                {m.first_name} {m.last_name}
                              </p>
                              <p className="text-xs text-[#6B6B65] truncate">
                                {m.email}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="hidden sm:inline text-xs text-[#6B6B65]">
                              Joined {formatDate(m.joined_at)}
                            </span>
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                                roleBadgeStyles[m.role] ||
                                roleBadgeStyles.viewer
                              }`}
                            >
                              {m.role}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Tab: Settings */}
                {activeTab === 'settings' && (
                  <div className="rounded-2xl border border-[#E8E6E0] bg-white p-6 space-y-5">
                    <div>
                      <h2 className="font-heading text-xl font-bold text-[#222222]">
                        Workspace Settings
                      </h2>
                      <p className="mt-1 text-sm text-[#555550]">
                        {workspace.is_owner
                          ? 'Manage your workspace details or permanently delete it.'
                          : 'Only the workspace owner can modify or delete this workspace.'}
                      </p>
                    </div>

                    {workspace.is_owner && (
                      <div className="flex flex-wrap gap-3 pt-2 border-t border-[#E8E6E0]">
                        <button
                          type="button"
                          onClick={() => setModal('edit')}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#1F4D3A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16382A] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                          <span>Edit Workspace</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setModal('delete')}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#B5563A]/40 px-4 py-2.5 text-sm font-semibold text-[#B5563A] hover:bg-[#B5563A]/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Delete Workspace</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Rail */}
              <div className="xl:col-span-4 space-y-5">
                {/* Workspace Overview */}
                <section className="rounded-2xl border border-[#E8E6E0] bg-white p-5">
                  <h2 className="font-heading text-lg font-bold text-[#222222] mb-4">
                    Workspace Overview
                  </h2>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-[#1F4D3A]">
                        <Monitor className="w-4 h-4" />
                        <span className="font-heading text-lg font-bold text-[#222222]">
                          {workspace.board_count}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#6B6B65] mt-0.5">
                        Boards
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 text-[#1F4D3A]">
                        <Users className="w-4 h-4" />
                        <span className="font-heading text-lg font-bold text-[#222222]">
                          {workspace.member_count}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#6B6B65] mt-0.5">
                        Members
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 text-[#1F4D3A]">
                        <Calendar className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-bold text-[#222222] leading-tight">
                          {formatDate(workspace.created_at)}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#6B6B65] mt-0.5">
                        Created
                      </p>
                    </div>
                  </div>
                </section>

                {/* Team Members */}
                <section className="rounded-2xl border border-[#E8E6E0] bg-white p-5">
                  <div className="flex items-center justify-between mb-3.5">
                    <h2 className="font-heading text-lg font-bold text-[#222222]">
                      Team Members
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('members')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F4D3A] hover:underline cursor-pointer"
                    >
                      <span>View All</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="divide-y divide-[#F0EEE9]">
                    {workspace.members.slice(0, 4).map((m) => {
                      const mInitials = `${m.first_name?.[0] || ''}${m.last_name?.[0] || ''}`.toUpperCase()
                      return (
                        <div
                          key={m.id}
                          className="py-2.5 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-8 h-8 rounded-full bg-[#1F4D3A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {mInitials}
                            </span>
                            <div className="min-w-0 leading-tight">
                              <p className="text-[13px] font-semibold text-[#222222] truncate">
                                {m.first_name} {m.last_name}
                              </p>
                              <p className="text-[11px] text-[#6B6B65] truncate">
                                {m.email}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize shrink-0 ${
                              roleBadgeStyles[m.role] || roleBadgeStyles.viewer
                            }`}
                          >
                            {m.role}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </section>

                {/* Recent Activity (Real Event Only) */}
                <section className="rounded-2xl border border-[#E8E6E0] bg-white p-5">
                  <h2 className="font-heading text-lg font-bold text-[#222222] mb-3.5">
                    Recent Activity
                  </h2>
                  <div className="flex items-start gap-2.5 text-[13px] text-[#3F3F3A]">
                    <Folder className="w-4 h-4 text-[#1F4D3A] shrink-0 mt-0.5" />
                    <div>
                      <p>
                        Workspace <strong>“{workspace.name}”</strong> was
                        created by{' '}
                        <strong>
                          {workspace.owner?.first_name}{' '}
                          {workspace.owner?.last_name}
                        </strong>
                        .
                      </p>
                      <p className="text-[11.5px] text-[#6B6B65] mt-0.5">
                        {formatDate(workspace.created_at)}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Quick Actions */}
                <section className="rounded-2xl border border-[#E8E6E0] bg-white p-5 space-y-2.5">
                  <h2 className="font-heading text-lg font-bold text-[#222222] mb-2">
                    Quick Actions
                  </h2>
                  <button
                    type="button"
                    onClick={() => setModal('create-board')}
                    className="w-full inline-flex items-center gap-2.5 rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-semibold text-[#222222] hover:border-[#1F4D3A] hover:text-[#1F4D3A] cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[#1F4D3A]" />
                    <span>Create Board</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      showNotice(
                        'Member invitation API will be connected in the RBAC module.'
                      )
                    }
                    className="w-full inline-flex items-center gap-2.5 rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-semibold text-[#222222] hover:border-[#1F4D3A] hover:text-[#1F4D3A] cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4 text-[#1F4D3A]" />
                    <span>Invite Members</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className="w-full inline-flex items-center gap-2.5 rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-semibold text-[#222222] hover:border-[#1F4D3A] hover:text-[#1F4D3A] cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-[#1F4D3A]" />
                    <span>Workspace Settings</span>
                  </button>
                </section>
              </div>
            </div>
          )}
        </main>
      </div>

      {modal === 'create-board' && workspace && (
        <CreateBoardModal
          workspaces={[workspace]}
          defaultWorkspaceId={workspace.id}
          onClose={() => setModal(null)}
          onCreate={handleCreateBoard}
        />
      )}
      {modal === 'edit' && workspace && (
        <EditWorkspaceModal
          workspace={workspace}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
      {modal === 'delete' && workspace && (
        <DeleteWorkspaceModal
          workspace={workspace}
          onClose={() => setModal(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  )
}

export default WorkspaceDetailsPage
