import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronDown,
  ChevronLeft,
  Download,
  HelpCircle,
  History,
  Menu,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  Share2,
  Sparkles,
  Star,
  Users,
} from 'lucide-react'
import { roleBadgeStyles } from '../../lib/workspaceStyles'

function EditorTopBar({
  board,
  members,
  remotePeers = [],
  connectionStatus = 'connecting',
  user,
  savingLabel,
  rightTab,
  sidebarOpen,
  onSelectRightTab,
  onToggleSidebar,
  onRename,
  onToggleStar,
  onOpenShare,
  onOpenHistory,
  onExportNote,
}) {
  const [editing, setEditing] = useState(false)
  const [draftTitle, setDraftTitle] = useState(board.title)
  const [menuOpen, setMenuOpen] = useState(false)

  const canEdit = board.my_role === 'owner' || board.my_role === 'editor'

  const displayName = user
    ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'User'
    : 'User'
  const userInitials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  function startEdit() {
    if (!canEdit) return
    setDraftTitle(board.title)
    setEditing(true)
  }

  async function commitTitle() {
    const clean = draftTitle.trim()
    setEditing(false)
    if (!clean || clean === board.title) return
    await onRename(clean)
  }

  const statusDotClass =
    connectionStatus === 'connected'
      ? 'bg-[#2E7D4F]'
      : connectionStatus === 'connecting' || connectionStatus === 'syncing'
        ? 'bg-[#D49A2A] animate-pulse'
        : 'bg-[#B5563A]'

  const statusText =
    connectionStatus === 'connected'
      ? 'Connected'
      : connectionStatus === 'syncing'
        ? 'Syncing…'
        : connectionStatus === 'connecting'
          ? 'Connecting…'
          : 'Offline'

  const onlineAvatars =
    remotePeers.length > 0
      ? remotePeers.map((p) => ({
          key: `peer-${p.clientId}`,
          initials: p.initials || 'U',
          title: `${p.name} (${p.role}) • Online`,
          color: p.color || '#1F4D3A',
        }))
      : members.map((m) => ({
          key: `mem-${m.id}`,
          initials: `${m.first_name?.[0] || ''}${m.last_name?.[0] || ''}`.toUpperCase(),
          title: `${m.first_name} ${m.last_name} (${m.role})`,
          color: '#1F4D3A',
        }))

  return (
    <header className="pointer-events-none absolute top-3 left-3 right-3 z-30 flex items-center justify-between gap-2.5">
      {/* Left Floating Island: Back, Menu, Brand/Board Title, Star, AI Assistant */}
      <div
        data-tour="ed-top-left"
        className="pointer-events-auto relative flex items-center gap-1 rounded-xl border border-[#E2DFD7] bg-white/95 px-1.5 py-1 shadow-[0_6px_20px_rgba(34,34,34,0.08)] min-w-0 max-w-[62%]"
      >
        <Link
          to="/boards"
          title="Back to Boards"
          aria-label="Back to Boards"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#3F3F3A] hover:bg-[#FAF8F4] hover:text-[#1F4D3A] transition-colors shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
        </Link>

        <span className="h-5 w-px bg-[#E8E6E0] shrink-0" />

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            title="Board menu"
            aria-label="Board menu"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#3F3F3A] hover:bg-[#FAF8F4] hover:text-[#1F4D3A] transition-colors cursor-pointer"
          >
            <Menu className="w-4 h-4" />
          </button>
          {menuOpen && (
            <div className="absolute left-0 mt-2 w-48 rounded-xl border border-[#E2DFD7] bg-white shadow-[0_10px_28px_rgba(34,34,34,0.12)] py-1.5 text-xs z-50">
              <Link
                to="/boards"
                onClick={() => setMenuOpen(false)}
                className="block px-3.5 py-2 font-medium text-[#222222] hover:bg-[#FAF8F4]"
              >
                All Boards
              </Link>
              <Link
                to={`/workspaces/${board.workspace_id}`}
                onClick={() => setMenuOpen(false)}
                className="block px-3.5 py-2 font-medium text-[#222222] hover:bg-[#FAF8F4]"
              >
                Workspace Details
              </Link>
              <div className="my-1 border-t border-[#F0EEE9]" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  onExportNote()
                }}
                className="w-full flex items-center gap-2 text-left px-3.5 py-2 font-medium text-[#1F4D3A] hover:bg-[#F2F7F0] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Board (PNG / SVG / PDF)</span>
              </button>
            </div>
          )}
        </div>

        <Link
          to="/boards"
          title="Mirro"
          className="hidden sm:inline-flex items-center pl-1 shrink-0"
        >
          <img
            src="/images/mirro-logo.png"
            alt="Mirro"
            className="h-5 w-auto object-contain mix-blend-multiply"
          />
        </Link>

        {/* Status dot + Board Title */}
        <div className="flex items-center gap-1.5 pl-1.5 pr-1 min-w-0">
          <span
            title={`${statusText} • ${savingLabel}`}
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusDotClass}`}
          />
          {editing ? (
            <input
              type="text"
              autoFocus
              value={draftTitle}
              maxLength={160}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitTitle()
                if (e.key === 'Escape') setEditing(false)
              }}
              className="rounded-md border border-[#1F4D3A] bg-[#FAF8F4] px-2 py-0.5 text-[13px] font-bold text-[#222222] outline-none w-36 sm:w-48"
            />
          ) : (
            <button
              type="button"
              onClick={startEdit}
              title={canEdit ? 'Click to rename board' : board.title}
              className={`inline-flex items-center gap-1 text-[13px] font-bold text-[#222222] truncate max-w-[130px] sm:max-w-[200px] ${
                canEdit ? 'hover:text-[#1F4D3A] cursor-text' : 'cursor-default'
              }`}
            >
              <span className="truncate">{board.title}</span>
              {canEdit && (
                <ChevronDown className="w-3.5 h-3.5 text-[#7A7A72] shrink-0" />
              )}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleStar}
          title={board.is_starred ? 'Unstar board' : 'Star board'}
          aria-label="Toggle star"
          className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#6B6B65] hover:bg-[#FAF8F4] cursor-pointer shrink-0"
        >
          <Star
            className={`w-3.5 h-3.5 ${
              board.is_starred ? 'fill-[#D49A2A] text-[#D49A2A]' : ''
            }`}
          />
        </button>

        <span
          className={`hidden md:inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-semibold capitalize shrink-0 ${
            roleBadgeStyles[board.my_role] || roleBadgeStyles.viewer
          }`}
        >
          {board.my_role}
        </span>

        <span className="hidden sm:block h-5 w-px bg-[#E8E6E0] mx-0.5 shrink-0" />

        <button
          type="button"
          onClick={() => onSelectRightTab('ai')}
          title="Open AI Facilitator"
          className={`hidden sm:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer shrink-0 ${
            sidebarOpen && rightTab === 'ai'
              ? 'bg-[#DCE9D9] text-[#1F4D3A]'
              : 'text-[#222222] hover:bg-[#FAF8F4]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-[#B5563A]" />
          <span>AI Assistant</span>
        </button>
      </div>

      {/* Right Floating Island: Tools, Collaborators, Profile, Share, Status */}
      <div
        data-tour="ed-top-right"
        className="pointer-events-auto flex items-center gap-1 rounded-xl border border-[#E2DFD7] bg-white/95 px-2 py-1 shadow-[0_6px_20px_rgba(34,34,34,0.08)] shrink-0"
      >
        <button
          type="button"
          onClick={onOpenHistory}
          title="Version history"
          aria-label="Version history"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#3F3F3A] hover:bg-[#FAF8F4] hover:text-[#1F4D3A] transition-colors cursor-pointer"
        >
          <History className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onSelectRightTab('comments')}
          title="Comments"
          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors cursor-pointer ${
            sidebarOpen && rightTab === 'comments'
              ? 'bg-[#DCE9D9] text-[#1F4D3A]'
              : 'text-[#3F3F3A] hover:bg-[#FAF8F4]'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onSelectRightTab('people')}
          title="People"
          className={`hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors cursor-pointer ${
            sidebarOpen && rightTab === 'people'
              ? 'bg-[#DCE9D9] text-[#1F4D3A]'
              : 'text-[#3F3F3A] hover:bg-[#FAF8F4]'
          }`}
        >
          <Users className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? 'Hide side panel' : 'Show side panel'}
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#3F3F3A] hover:bg-[#FAF8F4] cursor-pointer"
        >
          {sidebarOpen ? (
            <PanelRightClose className="w-4 h-4" />
          ) : (
            <PanelRightOpen className="w-4 h-4" />
          )}
        </button>

        {onlineAvatars.length > 0 && (
          <>
            <span className="hidden lg:block h-5 w-px bg-[#E8E6E0] mx-0.5 shrink-0" />
            <div className="hidden lg:flex items-center -space-x-1.5 pr-1">
              {onlineAvatars.slice(0, 4).map((a) => (
                <span
                  key={a.key}
                  title={a.title}
                  className="w-7 h-7 rounded-full text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white"
                  style={{ backgroundColor: a.color }}
                >
                  {a.initials}
                </span>
              ))}
              {onlineAvatars.length > 4 && (
                <span className="w-7 h-7 rounded-full bg-[#ECEAE4] text-[#222222] text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                  +{onlineAvatars.length - 4}
                </span>
              )}
            </div>
          </>
        )}

        <span
          title={`${statusText} • ${savingLabel}`}
          className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-[#E2DFD7] bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-semibold text-[#3F3F3A] shrink-0"
        >
          <span className={`w-2 h-2 rounded-full ${statusDotClass}`} />
          <span>{statusText}</span>
        </span>

        <span
          title={displayName}
          className="hidden sm:flex w-7 h-7 rounded-full bg-[#DCE9D9] text-[#1F4D3A] text-[10.5px] font-bold items-center justify-center ring-2 ring-white shrink-0"
        >
          {userInitials}
        </span>

        <button
          type="button"
          onClick={onOpenShare}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4D3A] px-3 py-1.5 text-xs sm:text-[13px] font-semibold text-[#FAF8F4] hover:bg-[#16382A] transition-colors cursor-pointer ml-0.5"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Share</span>
        </button>

        <span className="hidden sm:block h-5 w-px bg-[#E8E6E0] mx-0.5 shrink-0" />

        <span
          title={`${savingLabel} • ${board.workspace_name}`}
          className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#555550] hover:bg-[#FAF8F4] cursor-help"
        >
          <HelpCircle className="w-4 h-4" />
        </span>
      </div>
    </header>
  )
}

export default EditorTopBar
