import { useState } from 'react'
import {
  FileText,
  Layers,
  Lock,
  MessageSquare,
  Send,
  Sparkles,
  Users,
  Workflow,
} from 'lucide-react'
import { roleBadgeStyles } from '../../lib/workspaceStyles'

const aiActions = [
  {
    id: 'cluster',
    icon: Layers,
    title: 'Cluster Ideas',
    desc: 'Group similar sticky notes into labeled frames.',
  },
  {
    id: 'diagram',
    icon: Workflow,
    title: 'Text to Diagram',
    desc: 'Convert a prompt into editable shapes and connectors.',
  },
  {
    id: 'summarize',
    icon: FileText,
    title: 'Summarize Board',
    desc: 'Generate a concise summary and action items.',
  },
]

function EditorRightSidebar({
  activeTab,
  onSelectTab,
  members,
  currentUser,
  boardRole,
  onNotice,
}) {
  const [commentText, setCommentText] = useState('')
  const [comments, setComments] = useState([])

  const canComment =
    boardRole === 'owner' ||
    boardRole === 'editor' ||
    boardRole === 'commenter'

  const canUseAi = boardRole === 'owner' || boardRole === 'editor'

  function handleAddComment(e) {
    e.preventDefault()
    if (!commentText.trim() || !canComment) return
    const author = currentUser
      ? `${currentUser.first_name || ''} ${currentUser.last_name || ''}`.trim()
      : 'You'
    setComments((prev) => [
      {
        id: Date.now(),
        author,
        text: commentText.trim(),
        time: 'Just now',
      },
      ...prev,
    ])
    setCommentText('')
  }

  return (
    <aside className="hidden md:flex flex-col w-[300px] lg:w-[320px] shrink-0 border-l border-[#E8E6E0] bg-white h-full overflow-hidden">
      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-[#E8E6E0]">
        {[
          { id: 'ai', label: 'AI', icon: Sparkles },
          { id: 'comments', label: 'Comments', icon: MessageSquare },
          { id: 'people', label: `People (${members.length})`, icon: Users },
        ].map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`relative py-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#1F4D3A]'
                  : 'text-[#5A5A54] hover:text-[#1F4D3A]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="truncate">{label}</span>
              {isActive && (
                <span className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#1F4D3A]" />
              )}
            </button>
          )
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'ai' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#222222] flex items-center gap-1.5">
                <span>AI Facilitator</span>
                <Sparkles className="w-4 h-4 text-[#B5563A]" />
              </h2>
              <p className="mt-1 text-xs text-[#555550]">
                Turn ideas into structured outcomes. Async AI jobs will connect
                in Phase 6.
              </p>
            </div>

            <div className="space-y-2.5">
              {aiActions.map(({ id, icon: Icon, title, desc }) => (
                <button
                  key={id}
                  type="button"
                  disabled={!canUseAi}
                  onClick={() => {
                    if (!canUseAi) {
                      onNotice(
                        'Only Owners and Editors can execute AI board modifications.'
                      )
                      return
                    }
                    onNotice(
                      `${title} will be powered by the BullMQ + LLM AI Worker in Phase 6.`
                    )
                  }}
                  className={`w-full text-left rounded-xl border p-3.5 flex items-start gap-3 transition-colors ${
                    canUseAi
                      ? 'border-[#E8E6E0] bg-[#FAF8F4]/70 hover:border-[#1F4D3A] cursor-pointer'
                      : 'border-[#E8E6E0] bg-[#F5F3EE] opacity-70 cursor-not-allowed'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg bg-[#E5EFE2] text-[#1F4D3A] flex items-center justify-center shrink-0">
                    {canUseAi ? (
                      <Icon className="w-4 h-4" />
                    ) : (
                      <Lock className="w-4 h-4 text-[#8B6A5C]" />
                    )}
                  </div>
                  <div>
                    <p className="text-[13.5px] font-bold text-[#222222]">
                      {title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#555550] leading-snug">
                      {desc}
                    </p>
                  </div>
                </button>
              ))}
            </div>

            {!canUseAi && (
              <div className="rounded-xl border border-[#B5563A]/25 bg-[#FCF2EE] px-3.5 py-2.5 text-xs text-[#B5563A] leading-snug">
                Your role (<strong>{boardRole}</strong>) has read-only access to
                AI board modifications. Only Owners and Editors can run AI
                tools.
              </div>
            )}
          </div>
        )}

        {activeTab === 'comments' && (
          <div className="flex flex-col h-full gap-4">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#222222]">
                Comments
              </h2>
              <p className="mt-0.5 text-xs text-[#555550]">
                Draft comments locally for now. Persistent object-anchored
                threads &amp; @mentions arrive in Phase 6.
              </p>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto">
              {comments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#D8D5CE] bg-[#FAF8F4] p-5 text-center text-xs text-[#6B6B65]">
                  No comments yet. Start a thread below.
                </div>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-[#E8E6E0] bg-[#FAF8F4] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-[#222222]">
                        {c.author}
                      </span>
                      <span className="text-[10.5px] text-[#6B6B65]">
                        {c.time}
                      </span>
                    </div>
                    <p className="text-[#3F3F3A] leading-relaxed">{c.text}</p>
                  </div>
                ))
              )}
            </div>

            {canComment ? (
              <form onSubmit={handleAddComment} className="space-y-2 pt-2 border-t border-[#E8E6E0]">
                <textarea
                  rows={2}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment or @mention..."
                  className="w-full rounded-lg border border-[#D8D5CE] bg-white px-3 py-2 text-xs outline-none focus:border-[#1F4D3A] resize-none"
                />
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1F4D3A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#16382A] cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Post Comment (Local)</span>
                </button>
              </form>
            ) : (
              <p className="text-xs text-[#6B6B65] border-t border-[#E8E6E0] pt-3">
                Viewers have read-only access and cannot post comments.
              </p>
            )}
          </div>
        )}

        {activeTab === 'people' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#222222]">
                People ({members.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#555550]">
                Workspace members with access to this board.
              </p>
            </div>

            <div className="divide-y divide-[#F0EEE9]">
              {members.map((m) => {
                const ini = `${m.first_name?.[0] || ''}${m.last_name?.[0] || ''}`.toUpperCase()
                const isSelf = currentUser?.id === m.id
                return (
                  <div
                    key={m.id}
                    className="py-3 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="relative w-8 h-8 rounded-full bg-[#1F4D3A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {ini}
                        {isSelf && (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#4F9E65] ring-2 ring-white absolute -bottom-0.5 -right-0.5" />
                        )}
                      </span>
                      <div className="min-w-0 leading-tight">
                        <p className="text-[13px] font-semibold text-[#222222] truncate">
                          {m.first_name} {m.last_name}{' '}
                          {isSelf && (
                            <span className="text-[10.5px] font-normal text-[#6B6B65]">
                              (you)
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-[#6B6B65] truncate">
                          {isSelf ? 'Here (local)' : m.email}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold capitalize shrink-0 ${
                        roleBadgeStyles[m.role] || roleBadgeStyles.viewer
                      }`}
                    >
                      {m.role}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}

export default EditorRightSidebar
