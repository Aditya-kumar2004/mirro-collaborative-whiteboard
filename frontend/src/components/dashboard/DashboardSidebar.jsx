import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  FolderKanban,
  HelpCircle,
  Home,
  LayoutGrid,
  Monitor,
  Settings,
  Star,
  Users,
  Wand2,
  X,
} from 'lucide-react'

const mainItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'workspaces', label: 'Workspaces', icon: FolderKanban },
  { id: 'boards', label: 'Boards', icon: Monitor },
  { id: 'shared', label: 'Shared with Me', icon: Users },
  { id: 'starred', label: 'Starred', icon: Star },
  { id: 'notifications', label: 'Notifications', icon: Bell, badge: true },
  { id: 'templates', label: 'Templates', icon: LayoutGrid },
]

const secondaryItems = [
  { id: 'help', label: 'Help & Support', icon: HelpCircle },
  { id: 'settings', label: 'Settings', icon: Settings },
]

function DashboardSidebar({
  activeTab,
  onSelectTab,
  unreadCount,
  mobileOpen,
  onCloseMobile,
}) {
  const navigate = useNavigate()

  function handleClick(id) {
    onCloseMobile()
    if (id === 'boards') {
      navigate('/boards')
      return
    }
    if (id === 'shared') {
      navigate('/shared')
      return
    }
    if (id === 'starred') {
      navigate('/starred')
      return
    }
    if (id === 'notifications') {
      navigate('/notifications')
      return
    }
    if (id === 'templates') {
      navigate('/templates')
      return
    }
    if (id === 'ai') {
      navigate('/ai')
      return
    }
    if (id === 'help') {
      navigate('/help')
      return
    }
    if (id === 'settings') {
      navigate('/settings')
      return
    }
    onSelectTab(id)
  }

  const content = (
    <div className="flex h-full flex-col bg-[#FAF8F4] border-r border-[#E8E6E0] px-4 py-5">
      {/* Brand */}
      <div className="flex items-center justify-between px-2 mb-6">
        <Link to="/" className="inline-flex items-center">
          <img
            src="/images/mirro-logo.png"
            alt="Mirro logo"
            className="h-8 w-auto object-contain mix-blend-multiply"
          />
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-[#4F4F49] hover:bg-[#E8E6E0]/70"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Nav */}
      <nav className="space-y-1 flex-1 overflow-y-auto">
        {mainItems.map(({ id, label, icon: Icon, badge }) => {
          const isActive = activeTab === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleClick(id)}
              className={`w-full flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-[14.5px] font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#1F4D3A] text-[#FAF8F4]'
                  : 'text-[#2C2C29] hover:bg-[#ECEAE4]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.8} />
                <span className="truncate">{label}</span>
              </span>

              {badge && unreadCount > 0 && (
                <span
                  className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                    isActive
                      ? 'bg-[#FAF8F4] text-[#1F4D3A]'
                      : 'bg-[#B5563A] text-white'
                  }`}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          )
        })}

        <div className="my-4 border-t border-[#E8E6E0]" />

        {secondaryItems.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleClick(id)}
              className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-[14.5px] font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#1F4D3A] text-[#FAF8F4]'
                  : 'text-[#2C2C29] hover:bg-[#ECEAE4]'
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.8} />
              <span>{label}</span>
            </button>
          )
        })}
      </nav>

      {/* Bottom AI Promo Card */}
      <div
        data-tour="ai-promo"
        className={`mt-4 rounded-2xl border bg-white p-3 shadow-[0_4px_16px_rgba(31,77,58,0.06)] transition-colors ${
          activeTab === 'ai' ? 'border-[#1F4D3A]/60' : 'border-[#CFE0CC]'
        }`}
      >
        <div className="w-full h-[108px] rounded-xl overflow-hidden bg-gradient-to-b from-[#EDF6EB] to-[#DCECD8] mb-3">
          <img
            src="/images/mirro-ai-card-banner.jpg"
            alt="Mirro AI Facilitator"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="px-1">
          <p className="font-heading text-[16px] font-bold text-[#14432E] leading-tight">
            Try AI Facilitator
          </p>
          <div className="ml-auto mr-5 -mt-0.5 mb-2 h-[2.5px] w-7 rounded-full bg-[#7DBA82] -rotate-3" />
          <p className="text-[12px] leading-[1.45] text-[#565A55]">
            Cluster ideas, generate diagrams and summarize your boards.
          </p>
          <button
            type="button"
            onClick={() => handleClick('ai')}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F4A2E] px-3 py-2.5 text-[13px] font-semibold text-white shadow-[0_4px_12px_rgba(15,74,46,0.2)] hover:bg-[#16382A] transition-colors cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Explore AI</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#222222]/30"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-64 max-w-[82vw] h-full shadow-xl">
            {content}
          </div>
        </div>
      )}
    </>
  )
}

export default DashboardSidebar
