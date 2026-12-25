import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronDown,
  MessageSquare,
  MoreVertical,
  PanelRightClose,
  PanelRightOpen,
  Share2,
  Star,
  Users,
} from 'lucide-react'
import { roleBadgeStyles } from '../../lib/workspaceStyles'

function EditorTopBar({
  board,
  members,
  user,
  savingLabel,
  rightTab,
  sidebarOpen,
  onSelectRightTab,
  onToggleSidebar,
  onRename,
  onToggleStar,
  onOpenShare,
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

  return (
    <header className="h-14 shrink-0 bg-white border-b border-[#E8E6E0] px-3 sm:px-4 flex items-center justify-between gap-3 z-30">
      {/* Left: Logo / Breadcrumb / Editable Title / Star */}
      <div className="flex items-center gap-2.5 min-w-0">
        <Link
          to="/boards"
          title="Back to Boards"
          className="inline-flex items-center shrink-0"
        >
          <img
            src="/images/mirro-logo.png"
            alt="Mirro"
            className="h-7 w-auto object-contain mix-blend-multiply"
          />
        </Link>

        <span className="hidden md:block h-5 w-px bg-[#E8E6E0] shrink-0" />

        <Link
          to={`/workspaces/${board.workspace_id}`}
          className="hidden md:inline text-[13px] font-medium text-[#6B6B65] hover:text-[#1F4D3A] truncate max-w-[160px]"
        >
          {board.workspace_name}
        </Link>
        <span className="hidden md:inline text-[#C9C6BE]">/</span>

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
            className="rounded-md border border-[#1F4D3A] bg-[#FAF8F4] px-2 py-1 text-sm font-bold text-[#222222] outline-none w-44 sm:w-56"
          />
        ) : (
          <button
            type="button"
            onClick={startEdit}
            title={canEdit ? 'Click to rename board' : board.title}
            className={`text-sm font-bold text-[#222222] truncate max-w-[160px] sm:max-w-[240px] ${
              canEdit ? 'hover:text-[#1F4D3A] cursor-text' : 'cursor-default'
            }`}
          >
            {board.title}
          </button>
        )}

        <button
          type="button"
          onClick={onToggleStar}
          title={board.is_starred ? 'Unstar board' : 'Star board'}
          aria-label="Toggle star"
          className="p-1 rounded-md text-[#6B6B65] hover:bg-[#FAF8F4] cursor-pointer shrink-0"
        >
          <Star
            className={`w-4 h-4 ${
              board.is_starred ? 'fill-[#D49A2A] text-[#D49A2A]' : ''
            }`}
          />
        </button>

        <span
          className={`hidden sm:inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize shrink-0 ${
            roleBadgeStyles[board.my_role] || roleBadgeStyles.viewer
          }`}
        >
          {board.my_role}
        </span>
      </div>

      {/* Center: Collaborators & Honest Status */}
      <div className="hidden lg:flex items-center gap-3 shrink-0">
        {members.length > 0 && (
          <div className="flex items-center -space-x-1.5">
            {members.slice(0, 3).map((m) => {
              const ini = `${m.first_name?.[0] || ''}${m.last_name?.[0] || ''}`.toUpperCase()
              return (
                <span
                  key={m.id}
                  title={`${m.first_name} ${m.last_name} (${m.role})`}
                  className="w-7 h-7 rounded-full bg-[#1F4D3A] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white"
                >
                  {ini}
                </span>
              )
            })}
            {members.length > 3 && (
              <span className="w-7 h-7 rounded-full bg-[#ECEAE4] text-[#222222] text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                +{members.length - 3}
              </span>
            )}
          </div>
        )}

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5D8] bg-[#F2F6F0] px-2.5 py-1 text-[11.5px] font-medium text-[#1F4D3A]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#1F4D3A]" />
          {savingLabel}
        </span>
      </div>

      {/* Right: Actions & Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onSelectRightTab('comments')}
          title="Comments"
          className={`p-2 rounded-lg transition-colors cursor-pointer ${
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
          className={`hidden sm:inline-flex p-2 rounded-lg transition-colors cursor-pointer ${
            sidebarOpen && rightTab === 'people'
              ? 'bg-[#DCE9D9] text-[#1F4D3A]'
              : 'text-[#3F3F3A] hover:bg-[#FAF8F4]'
          }`}
        >
          <Users className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenShare}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4D3A] px-3 py-1.5 text-xs sm:text-[13px] font-semibold text-[#FAF8F4] hover:bg-[#16382A] transition-colors cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Share</span>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            title="More options"
            className="p-2 rounded-lg text-[#3F3F3A] hover:bg-[#FAF8F4] cursor-pointer"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-[#E8E6E0] bg-white shadow-lg py-1.5 text-xs z-40">
              <Link
                to="/boards"
                className="block px-3.5 py-2 text-[#222222] hover:bg-[#FAF8F4]"
              >
                All Boards
              </Link>
              <Link
                to={`/workspaces/${board.workspace_id}`}
                className="block px-3.5 py-2 text-[#222222] hover:bg-[#FAF8F4]"
              >
                Workspace Details
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  onExportNote()
                }}
                className="w-full text-left px-3.5 py-2 text-[#555550] hover:bg-[#FAF8F4] cursor-pointer"
              >
                Export (Phase 6)
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? 'Hide side panel' : 'Show side panel'}
          className="p-2 rounded-lg text-[#3F3F3A] hover:bg-[#FAF8F4] cursor-pointer"
        >
          {sidebarOpen ? (
            <PanelRightClose className="w-4 h-4" />
          ) : (
            <PanelRightOpen className="w-4 h-4" />
          )}
        </button>

        <div className="hidden sm:flex items-center gap-1.5 pl-2 border-l border-[#E8E6E0]">
          <span
            title={displayName}
            className="w-7 h-7 rounded-full bg-[#1F4D3A] text-white text-[10.5px] font-bold flex items-center justify-center"
          >
            {userInitials}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-[#6B6B65]" />
        </div>
      </div>
    </header>
  )
}

export default EditorTopBar
