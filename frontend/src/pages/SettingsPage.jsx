import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import {
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Globe,
  Info,
  KeyRound,
  LayoutGrid,
  Lock,
  LogOut,
  Menu,
  Monitor,
  Plug,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Smartphone,
  User,
  Users,
} from 'lucide-react'
import api from '../lib/api'
import { logout, setCredentials } from '../store/authSlice'
import DashboardSidebar from '../components/dashboard/DashboardSidebar'
import PageTour from '../components/onboarding/PageTour'

const SETTINGS_TOUR_STEPS = [
  {
    target: 'settings-prefs',
    title: 'Display & Workspace Preferences',
    description:
      'Choose your theme, language, and default board view (Grid or List).',
  },
  {
    target: 'settings-logout',
    title: 'Sign Out Safely',
    description:
      'Log out of your Mirro account anytime from this card or the profile menu.',
  },
]

const SETTINGS_PREFS_KEY = 'mirro_ui_preferences'

function loadPrefs() {
  try {
    const raw = localStorage.getItem(SETTINGS_PREFS_KEY)
    return raw
      ? { theme: 'light', language: 'en-US', defaultView: 'grid', ...JSON.parse(raw) }
      : { theme: 'light', language: 'en-US', defaultView: 'grid' }
  } catch {
    return { theme: 'light', language: 'en-US', defaultView: 'grid' }
  }
}

function SettingsIllustration() {
  return (
    <svg
      viewBox="0 0 280 140"
      className="hidden lg:block w-[250px] h-[126px] shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M34 96C16 62 46 22 98 22C142 22 158 8 206 20C252 32 264 76 232 110C202 140 62 132 34 96Z"
        fill="#DCE9D9"
        opacity="0.7"
      />
      <rect x="86" y="34" width="114" height="68" rx="7" fill="#FAF8F4" stroke="#1F4D3A" strokeWidth="2.5" />
      <rect x="76" y="102" width="134" height="8" rx="4" fill="#1F4D3A" />
      <circle cx="143" cy="68" r="14" stroke="#1F4D3A" strokeWidth="3.5" strokeDasharray="6 4" />
      <circle cx="143" cy="68" r="6" fill="#DCE9D9" stroke="#1F4D3A" strokeWidth="2" />
      <rect x="218" y="84" width="22" height="26" rx="4" fill="#FAF8F4" stroke="#1F4D3A" strokeWidth="2" />
      <path d="M229 84C229 68 216 60 216 52C226 52 232 60 229 84Z" fill="#1F4D3A" opacity="0.85" />
      <path d="M229 84C229 70 242 62 244 50C234 52 228 64 229 84Z" fill="#63986F" />
    </svg>
  )
}

const navItems = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'preferences', label: 'Preferences', icon: SlidersHorizontal },
  { id: 'workspaces', label: 'Workspace Settings', icon: Users },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'about', label: 'About', icon: Info },
]

function SettingsPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)

  const [section, setSection] = useState('profile')
  const [firstName, setFirstName] = useState(user?.first_name || '')
  const [lastName, setLastName] = useState(user?.last_name || '')
  const [prefs, setPrefs] = useState(loadPrefs)
  const [notice, setNotice] = useState('')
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
        .then((res) => {
          dispatch(setCredentials({ user: res.data.user, token }))
          setFirstName(res.data.user.first_name || '')
          setLastName(res.data.user.last_name || '')
        })
        .catch(() => {
          dispatch(logout())
          navigate('/login')
        })
    }
  }, [navigate, dispatch, user])

  function handleSavePreferences(key, value) {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value }
      try {
        localStorage.setItem(SETTINGS_PREFS_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
    showNotice('Preferences saved.')
  }

  function handleNavClick(id) {
    if (id === 'notifications') {
      navigate('/notifications')
      return
    }
    if (id === 'workspaces') {
      navigate('/dashboard', { state: { tab: 'workspaces' } })
      return
    }
    setSection(id)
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
        activeTab="settings"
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
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#1F4D3A] px-4 py-1.5 text-xs font-semibold text-[#FAF8F4] shadow-md">
            {notice}
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 py-7 space-y-6">
          {/* Hero */}
          <div className="flex items-center justify-between gap-6">
            <div className="space-y-1.5">
              <h1 className="font-heading text-3xl sm:text-[34px] font-bold text-[#222222] tracking-tight inline-flex items-center gap-2.5">
                <Settings className="w-7 h-7 text-[#1F4D3A]" />
                <span>Settings</span>
              </h1>
              <p className="text-sm text-[#555550]">
                Manage your account, security, preferences and more.
              </p>
            </div>
            <SettingsIllustration />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Sub Navigation */}
            <nav className="lg:col-span-3 rounded-2xl border border-[#E8E6E0] bg-white p-2.5 space-y-1">
              {navItems.map(({ id, label, icon: Icon }) => {
                const active = section === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleNavClick(id)}
                    className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EEF5EC] text-[#1F4D3A]'
                        : 'text-[#3F3F3A] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                )
              })}
            </nav>

            {/* Right Panels */}
            <div className="lg:col-span-9 space-y-5">
              {/* Profile Information */}
              <section className="rounded-2xl border border-[#E8E6E0] bg-white p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <User className="w-5 h-5 text-[#1F4D3A] mt-0.5 shrink-0" />
                    <div>
                      <h2 className="font-heading text-lg font-bold text-[#222222]">
                        Profile Information
                      </h2>
                      <p className="text-xs text-[#6B6B65]">
                        View and update your account details.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      showNotice(
                        'Profile update API will be connected in a future update.'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4D3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16382A] cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                  <span className="w-16 h-16 rounded-full bg-[#1F4D3A] text-white text-xl font-bold flex items-center justify-center shrink-0">
                    {initials}
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 w-full">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="settings-name"
                        className="block text-xs font-semibold text-[#222222]"
                      >
                        Full Name
                      </label>
                      <input
                        id="settings-name"
                        type="text"
                        value={`${firstName} ${lastName}`.trim()}
                        onChange={(e) => {
                          const parts = e.target.value.split(' ')
                          setFirstName(parts[0] || '')
                          setLastName(parts.slice(1).join(' '))
                        }}
                        className="w-full rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-3 py-2 text-sm text-[#222222] outline-none focus:border-[#1F4D3A]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="settings-email"
                        className="block text-xs font-semibold text-[#222222]"
                      >
                        Email Address
                      </label>
                      <div className="relative">
                        <input
                          id="settings-email"
                          type="email"
                          readOnly
                          value={user?.email || ''}
                          className="w-full rounded-lg border border-[#E2DFD7] bg-[#F5F3EE] pl-3 pr-9 py-2 text-sm text-[#555550] outline-none cursor-not-allowed"
                        />
                        <Lock className="w-4 h-4 text-[#7A7A72] absolute right-3 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Account Security */}
              <section className="rounded-2xl border border-[#E8E6E0] bg-white p-5 sm:p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-[#1F4D3A] mt-0.5 shrink-0" />
                  <div>
                    <h2 className="font-heading text-lg font-bold text-[#222222]">
                      Account Security
                    </h2>
                    <p className="text-xs text-[#6B6B65]">
                      Keep your Mirro account safe and secure.
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-[#F0EEE9]">
                  <Link
                    to="/forgot-password"
                    className="py-3.5 flex items-center justify-between gap-3 hover:opacity-80"
                  >
                    <span className="flex items-center gap-3">
                      <KeyRound className="w-4 h-4 text-[#1F4D3A]" />
                      <span>
                        <p className="text-sm font-semibold text-[#222222]">
                          Change Password
                        </p>
                        <p className="text-xs text-[#6B6B65]">
                          Reset your password securely via email OTP.
                        </p>
                      </span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#7A7A72]" />
                  </Link>

                  <div className="py-3.5 flex items-center justify-between gap-3">
                    <span className="flex items-center gap-3">
                      <Smartphone className="w-4 h-4 text-[#1F4D3A]" />
                      <span>
                        <p className="text-sm font-semibold text-[#222222]">
                          Two-Factor Authentication (2FA)
                        </p>
                        <p className="text-xs text-[#6B6B65]">
                          Optional TOTP 2FA will be added in a future security
                          update.
                        </p>
                      </span>
                    </span>
                    <span className="rounded-full bg-[#ECEAE4] px-2.5 py-0.5 text-[11px] font-semibold text-[#5A5A54]">
                      Coming soon
                    </span>
                  </div>
                </div>
              </section>

              {/* Preferences */}
              <section
                data-tour="settings-prefs"
                className="rounded-2xl border border-[#E8E6E0] bg-white p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-start gap-3">
                  <SlidersHorizontal className="w-5 h-5 text-[#1F4D3A] mt-0.5 shrink-0" />
                  <div>
                    <h2 className="font-heading text-lg font-bold text-[#222222]">
                      Preferences
                    </h2>
                    <p className="text-xs text-[#6B6B65]">
                      Customize your Mirro experience.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-[#222222]">
                      <Monitor className="w-3.5 h-3.5 text-[#6B6B65]" />
                      Theme
                    </label>
                    <select
                      value={prefs.theme}
                      onChange={(e) =>
                        handleSavePreferences('theme', e.target.value)
                      }
                      className="w-full rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-3 py-2 text-sm text-[#222222] outline-none focus:border-[#1F4D3A]"
                    >
                      <option value="light">Light (Warm White)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-[#222222]">
                      <Globe className="w-3.5 h-3.5 text-[#6B6B65]" />
                      Language
                    </label>
                    <select
                      value={prefs.language}
                      onChange={(e) =>
                        handleSavePreferences('language', e.target.value)
                      }
                      className="w-full rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-3 py-2 text-sm text-[#222222] outline-none focus:border-[#1F4D3A]"
                    >
                      <option value="en-US">English (US)</option>
                      <option value="en-GB">English (UK)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-[#222222]">
                      <LayoutGrid className="w-3.5 h-3.5 text-[#6B6B65]" />
                      Default View
                    </label>
                    <select
                      value={prefs.defaultView}
                      onChange={(e) =>
                        handleSavePreferences('defaultView', e.target.value)
                      }
                      className="w-full rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-3 py-2 text-sm text-[#222222] outline-none focus:border-[#1F4D3A]"
                    >
                      <option value="grid">Grid</option>
                      <option value="list">List</option>
                    </select>
                  </div>
                </div>
              </section>

              {/* Log Out Card */}
              <section
                data-tour="settings-logout"
                className="rounded-2xl border border-[#EBCFC4] bg-[#FCF2EE] p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5">
                  <span className="w-10 h-10 rounded-xl bg-white text-[#B5563A] flex items-center justify-center shrink-0">
                    <LogOut className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="font-heading text-base font-bold text-[#B5563A]">
                      Log Out
                    </h2>
                    <p className="text-xs text-[#6B4A3E]">
                      Sign out from your Mirro account on this device.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-[#B5563A]/45 bg-white px-4 py-2 text-xs font-semibold text-[#B5563A] hover:bg-[#B5563A] hover:text-white transition-colors cursor-pointer"
                >
                  Log Out
                </button>
              </section>
            </div>
          </div>
        </main>
      </div>

      <PageTour tutorialId="settings" steps={SETTINGS_TOUR_STEPS} />
    </div>
  )
}

export default SettingsPage
