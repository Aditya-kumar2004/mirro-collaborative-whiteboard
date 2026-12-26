import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  AtSign,
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  Info,
  LogOut,
  Mail,
  Menu,
  Monitor,
  RefreshCw,
  Search,
  Settings,
  Users,
} from 'lucide-react'
import api from '../lib/api'
import { logout, setCredentials } from '../store/authSlice'
import { formatRelativeTime } from '../lib/workspaceStyles'
import DashboardSidebar from '../components/dashboard/DashboardSidebar'
import PageTour from '../components/onboarding/PageTour'

const NOTIFICATIONS_TOUR_STEPS = [
  {
    target: 'notif-tabs',
    title: 'Filter Activity',
    description:
      'Switch between All, Mentions, Invites, Updates, and System notifications.',
  },
  {
    target: 'notif-mark-read',
    title: 'Mark All as Read',
    description:
      'Clear unread badges across your entire notification feed in one click.',
  },
  {
    target: 'notif-prefs',
    title: 'Notification Preferences',
    description:
      'Saved to your account across devices — control your email, in-app, mention, invite, and board update alerts anytime.',
  },
]

const defaultPrefs = {
  email_enabled: true,
  in_app_enabled: true,
  mentions_enabled: true,
  workspace_invites_enabled: true,
  board_updates_enabled: true,
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
        checked ? 'bg-[#1F4D3A]' : 'bg-[#D6D3CB]'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

function NotificationsPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)

  const [invitations, setInvitations] = useState([])
  const [notifications, setNotifications] = useState([])
  const [readIds, setReadIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all') // 'all' | 'mentions' | 'invites' | 'updates' | 'system'
  const [search, setSearch] = useState('')
  const [prefs, setPrefs] = useState(defaultPrefs)
  const [savingPrefs, setSavingPrefs] = useState(false)
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const showNotice = (msg) => {
    setNotice(msg)
    setTimeout(() => setNotice(''), 3000)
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

    let cancelled = false
    Promise.all([
      api.get('/invitations/mine').catch(() => ({ data: { invitations: [] } })),
      api.get('/notifications').catch(() => ({ data: { notifications: [] } })),
      api.get('/notifications/preferences').catch(() => ({ data: { preferences: null } })),
    ])
      .then(([invRes, notifRes, prefsRes]) => {
        if (cancelled) return
        setInvitations(invRes.data.invitations || [])
        setNotifications(notifRes.data.notifications || [])
        if (prefsRes.data?.preferences) {
          setPrefs({ ...defaultPrefs, ...prefsRes.data.preferences })
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [navigate, dispatch, user])

  function updatePref(key, value) {
    setPrefs((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSavePreferences() {
    if (savingPrefs) return
    setSavingPrefs(true)
    try {
      const res = await api.patch('/notifications/preferences', {
        email_enabled: Boolean(prefs.email_enabled),
        in_app_enabled: Boolean(prefs.in_app_enabled),
        mentions_enabled: Boolean(prefs.mentions_enabled),
        workspace_invites_enabled: Boolean(prefs.workspace_invites_enabled),
        board_updates_enabled: Boolean(prefs.board_updates_enabled),
      })
      if (res.data?.preferences) {
        setPrefs({ ...defaultPrefs, ...res.data.preferences })
      }
      showNotice('Notification preferences saved.')
    } catch (err) {
      showNotice(
        err.response?.data?.message || 'Unable to save preferences right now.'
      )
    } finally {
      setSavingPrefs(false)
    }
  }

  async function handleAcceptInvite(inv) {
    setBusyId(inv.id)
    try {
      const res = await api.post(`/invitations/by-id/${inv.id}/accept`)
      setInvitations((prev) => prev.filter((item) => item.id !== inv.id))
      showNotice(`Joined "${inv.workspace_name}"!`)
      setTimeout(() => {
        navigate(`/workspaces/${res.data.workspace_id}`)
      }, 600)
    } catch (err) {
      showNotice(err.response?.data?.message || 'Unable to accept invitation.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleDeclineInvite(inv) {
    setBusyId(inv.id)
    try {
      await api.post(`/invitations/by-id/${inv.id}/reject`)
      setInvitations((prev) => prev.filter((item) => item.id !== inv.id))
      showNotice('Invitation declined.')
    } catch (err) {
      showNotice(err.response?.data?.message || 'Unable to decline invitation.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleMarkRead(notif) {
    if (notif.is_read) return
    try {
      await api.patch(`/notifications/${notif.id}/read`)
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
      )
    } catch {
      // Ignore quietly
    }
  }

  async function handleMarkAllRead() {
    setReadIds(invitations.map((i) => i.id))
    try {
      await api.post('/notifications/read-all')
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    } catch {
      // Ignore quietly
    }
    showNotice('All notifications marked as read.')
  }

  function handleLogout() {
    dispatch(logout())
    navigate('/login')
  }

  const filteredInvites = invitations.filter((inv) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      inv.workspace_name.toLowerCase().includes(q) ||
      inv.inviter_name.toLowerCase().includes(q) ||
      inv.role.toLowerCase().includes(q)
    )
  })

  const filteredNotifications = notifications.filter((n) => {
    if (
      activeTab === 'mentions' &&
      n.type !== 'mention' &&
      n.type !== 'comment' &&
      n.type !== 'reply'
    )
      return false
    if (activeTab === 'invites' && n.type !== 'invite') return false
    if (activeTab === 'updates' && n.type !== 'update') return false
    if (activeTab === 'system' && n.type !== 'system') return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      (n.title || '').toLowerCase().includes(q) ||
      (n.message || '').toLowerCase().includes(q)
    )
  })

  const inviteNotifCount = notifications.filter((n) => n.type === 'invite').length
  const mentionNotifCount = notifications.filter(
    (n) => n.type === 'mention' || n.type === 'comment' || n.type === 'reply'
  ).length
  const updateNotifCount = notifications.filter((n) => n.type === 'update').length
  const systemNotifCount = notifications.filter((n) => n.type === 'system').length

  const unreadCount =
    invitations.filter((i) => !readIds.includes(i.id)).length +
    notifications.filter((n) => !n.is_read).length
  const showInvites = activeTab === 'all' || activeTab === 'invites'
  const hasAnyItem =
    (showInvites && filteredInvites.length > 0) ||
    filteredNotifications.length > 0

  const tabs = [
    {
      id: 'all',
      label: `All (${invitations.length + notifications.length})`,
      icon: Bell,
    },
    { id: 'mentions', label: `Mentions (${mentionNotifCount})`, icon: AtSign },
    {
      id: 'invites',
      label: `Invites (${invitations.length + inviteNotifCount})`,
      icon: Users,
    },
    { id: 'updates', label: `Updates (${updateNotifCount})`, icon: RefreshCw },
    { id: 'system', label: `System (${systemNotifCount})`, icon: Info },
  ]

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
        activeTab="notifications"
        onSelectTab={(tabId) => navigate('/dashboard', { state: { tab: tabId } })}
        unreadCount={unreadCount}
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
                placeholder="Search notifications, invites and updates..."
                className="w-full rounded-xl border border-[#E2DFD7] bg-white pl-9 pr-14 py-2 text-sm text-[#222222] outline-none focus:border-[#1F4D3A]"
              />
              <span className="hidden sm:inline-flex items-center gap-0.5 rounded border border-[#E2DFD7] bg-[#FAF8F4] px-1.5 py-0.5 text-[10px] font-semibold text-[#7A7A72] absolute right-2.5 top-1/2 -translate-y-1/2">
                Ctrl K
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative p-2 rounded-lg text-[#1F4D3A] bg-[#EEF5EC]">
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-[#B5563A] absolute top-1.5 right-1.5" />
              )}
            </div>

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
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#1F4D3A] px-4 py-1.5 text-xs font-semibold text-[#FAF8F4] shadow-md">
            {notice}
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 py-7 space-y-6">
          <div>
            <h1 className="font-heading text-3xl sm:text-[34px] font-bold text-[#222222] tracking-tight">
              Notifications
            </h1>
            <p className="mt-1 text-sm text-[#555550]">
              Stay updated on activity across your workspaces and boards.
            </p>
          </div>

          {/* Tabs + Mark all as read */}
          <div
            data-tour="notif-tabs"
            className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8E6E0] pb-2.5"
          >
            <div className="flex flex-wrap items-center gap-5">
              {tabs.map(({ id, label, icon: Icon }) => {
                const isActive = activeTab === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`relative pb-2.5 inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer ${
                      isActive
                        ? 'text-[#1F4D3A]'
                        : 'text-[#5A5A54] hover:text-[#1F4D3A]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                    {isActive && (
                      <span className="absolute left-0 right-0 -bottom-[11px] h-[2.5px] bg-[#1F4D3A] rounded-full" />
                    )}
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              data-tour="notif-mark-read"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D5CE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1F4D3A] hover:bg-[#EEF5EC] disabled:opacity-50 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark all as read</span>
            </button>
          </div>

          {/* 2-Column Body */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Feed */}
            <div className="xl:col-span-8 space-y-4">
              {loading ? (
                <div className="rounded-2xl border border-[#E8E6E0] bg-white p-10 text-center text-sm text-[#6B6B65]">
                  Loading notifications…
                </div>
              ) : hasAnyItem ? (
                <div className="space-y-4">
                  {showInvites && filteredInvites.length > 0 && (
                    <div className="space-y-3">
                      <p className="text-xs font-bold uppercase tracking-wide text-[#7A7A72]">
                        Pending Invitations
                      </p>
                      {filteredInvites.map((inv) => {
                        const isUnread = !readIds.includes(inv.id)
                        const busy = busyId === inv.id
                        return (
                          <div
                            key={`inv-${inv.id}`}
                            className={`rounded-2xl border p-4 sm:p-5 flex items-start justify-between gap-4 transition-colors ${
                              isUnread
                                ? 'border-[#C9DCC5] bg-[#F2F7F0]'
                                : 'border-[#E8E6E0] bg-white'
                            }`}
                          >
                            <div className="flex items-start gap-3.5 min-w-0">
                              <div className="w-11 h-11 rounded-xl bg-[#DCE9D9] text-[#1F4D3A] flex items-center justify-center shrink-0">
                                <Users className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[#222222]">
                                  You were invited to a workspace
                                </p>
                                <p className="text-sm text-[#4F4F49] mt-0.5 leading-relaxed">
                                  <strong>{inv.inviter_name}</strong> invited you to
                                  join <strong>&ldquo;{inv.workspace_name}&rdquo;</strong> as{' '}
                                  <span className="capitalize font-semibold text-[#1F4D3A]">
                                    {inv.role}
                                  </span>
                                  .
                                </p>
                                <div className="flex items-center gap-2 mt-3">
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleAcceptInvite(inv)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4D3A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#16382A] disabled:opacity-60 cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>{busy ? 'Joining…' : 'Accept'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleDeclineInvite(inv)}
                                    className="rounded-lg border border-[#D8D5CE] bg-white px-4 py-1.5 text-xs font-semibold text-[#3F3F3A] hover:bg-[#FAF8F4] disabled:opacity-60 cursor-pointer"
                                  >
                                    Decline
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-xs text-[#6B6B65]">
                                {formatRelativeTime(inv.created_at)}
                              </span>
                              {isUnread && (
                                <span className="w-2.5 h-2.5 rounded-full bg-[#1F4D3A]" />
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {filteredNotifications.length > 0 && (
                    <div className="space-y-3">
                      <p className="text-xs font-bold uppercase tracking-wide text-[#7A7A72]">
                        Activity
                      </p>
                      {filteredNotifications.map((n) => (
                        <div
                          key={`notif-${n.id}`}
                          onClick={() => {
                            void handleMarkRead(n)
                            if (n.link) navigate(n.link)
                          }}
                          className={`rounded-2xl border p-4 sm:p-5 flex items-start justify-between gap-4 transition-colors cursor-pointer ${
                            !n.is_read
                              ? 'border-[#C9DCC5] bg-[#F2F7F0] hover:border-[#1F4D3A]/45'
                              : 'border-[#E8E6E0] bg-white hover:border-[#D8D5CE]'
                          }`}
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            <div className="w-11 h-11 rounded-xl bg-[#DCE9D9] text-[#1F4D3A] flex items-center justify-center shrink-0">
                              {n.type === 'mention' ? (
                                <AtSign className="w-5 h-5" />
                              ) : n.type === 'update' ? (
                                <RefreshCw className="w-5 h-5" />
                              ) : (
                                <Users className="w-5 h-5" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#222222]">
                                {n.title}
                              </p>
                              <p className="text-sm text-[#4F4F49] mt-0.5 leading-relaxed">
                                {n.message}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs text-[#6B6B65]">
                              {formatRelativeTime(n.created_at)}
                            </span>
                            {!n.is_read && (
                              <span className="w-2.5 h-2.5 rounded-full bg-[#1F4D3A]" />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#D8D5CE] bg-white p-12 text-center space-y-2.5">
                  <div className="mx-auto w-12 h-12 rounded-full bg-[#EEF5EC] text-[#1F4D3A] flex items-center justify-center">
                    <Bell className="w-6 h-6" />
                  </div>
                  <h2 className="font-heading text-xl font-bold text-[#222222]">
                    {activeTab === 'invites'
                      ? 'No pending invitations'
                      : activeTab === 'all'
                        ? "You're all caught up"
                        : `No ${activeTab} notifications yet`}
                  </h2>
                  <p className="text-sm text-[#6B6B65] max-w-md mx-auto">
                    {activeTab === 'all' || activeTab === 'invites'
                      ? 'Workspace invites appear here immediately. Mentions, comment replies, and board version alerts will connect in Phase 7.'
                      : 'Real-time mentions, comment threads, and board activity alerts will connect in Phase 7.'}
                  </p>
                </div>
              )}
            </div>

            {/* Right Rail */}
            <div className="xl:col-span-4 space-y-5">
              {/* Stay in the loop promo card */}
              <div className="rounded-2xl border border-[#DCE5D8] bg-[#EEF5EC] p-6 text-center space-y-2.5">
                <div className="mx-auto w-12 h-12 rounded-full bg-white text-[#1F4D3A] border border-[#CFDDCB] flex items-center justify-center">
                  <Bell className="w-6 h-6" />
                </div>
                <h2 className="font-heading text-lg font-bold text-[#222222]">
                  Stay in the loop
                </h2>
                <p className="text-xs text-[#4F4F49] leading-relaxed">
                  Get notified about invites, mentions, board activity and
                  important updates.
                </p>
              </div>

              {/* Notification Preferences */}
              <div
                data-tour="notif-prefs"
                className="rounded-2xl border border-[#E8E6E0] bg-white p-5 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4 text-[#1F4D3A]" />
                  <h2 className="font-heading text-base font-bold text-[#222222]">
                    Notification Preferences
                  </h2>
                </div>

                <div className="space-y-3.5 text-sm">
                  {[
                    {
                      key: 'email_enabled',
                      label: 'Email notifications',
                      icon: Mail,
                    },
                    {
                      key: 'in_app_enabled',
                      label: 'In-app notifications',
                      icon: Monitor,
                    },
                    {
                      key: 'mentions_enabled',
                      label: 'Mentions',
                      icon: AtSign,
                    },
                    {
                      key: 'workspace_invites_enabled',
                      label: 'Workspace invites',
                      icon: Users,
                    },
                    {
                      key: 'board_updates_enabled',
                      label: 'Board updates',
                      icon: RefreshCw,
                    },
                  ].map(({ key, label, icon: Icon }) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="inline-flex items-center gap-2.5 text-[13.5px] font-medium text-[#2C2C29]">
                        <Icon className="w-4 h-4 text-[#6B6B65]" />
                        {label}
                      </span>
                      <Toggle
                        checked={Boolean(prefs[key])}
                        onChange={(v) => updatePref(key, v)}
                        label={label}
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={savingPrefs || loading}
                  onClick={handleSavePreferences}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#1F4D3A] bg-white py-2 text-xs font-semibold text-[#1F4D3A] hover:bg-[#1F4D3A] hover:text-white disabled:opacity-55 transition-colors cursor-pointer"
                >
                  <span>{savingPrefs ? 'Saving…' : 'Save Preferences'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      <PageTour tutorialId="notifications" steps={NOTIFICATIONS_TOUR_STEPS} />
    </div>
  )
}

export default NotificationsPage
