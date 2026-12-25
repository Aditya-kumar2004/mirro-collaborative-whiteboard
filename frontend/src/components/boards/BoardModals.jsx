import { useState } from 'react'
import { Check, Copy, Trash2, X } from 'lucide-react'
import BoardThumbnail from '../dashboard/BoardThumbnail'

function ModalShell({ title, subtitle, onClose, maxWidth = 'max-w-lg', children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#222222]/35"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`relative z-10 w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E8E6E0] bg-white p-6 shadow-xl`}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="font-heading text-xl font-bold text-[#222222]">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 text-sm text-[#555550]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#6B6B65] hover:bg-[#FAF8F4] hover:text-[#222222] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

const templateOptions = [
  { id: 'blank', label: 'Blank Board' },
  { id: 'architecture', label: 'System Architecture' },
  { id: 'brainstorm', label: 'Brainstorming' },
  { id: 'wireframe', label: 'UI/UX Design' },
  { id: 'database', label: 'Database Design' },
  { id: 'planning', label: 'Project Planning' },
]

export function CreateBoardModal({
  workspaces,
  defaultWorkspaceId,
  onClose,
  onCreate,
}) {
  const [title, setTitle] = useState('')
  const [workspaceId, setWorkspaceId] = useState(
    String(defaultWorkspaceId || workspaces[0]?.id || '')
  )
  const [description, setDescription] = useState('')
  const [template, setTemplate] = useState('blank')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!title.trim()) {
      setError('Board name is required.')
      return
    }
    if (!workspaceId) {
      setError('Please select a workspace.')
      return
    }
    try {
      setLoading(true)
      await onCreate({
        title: title.trim(),
        workspace_id: Number(workspaceId),
        description: description.trim(),
        template,
      })
      onClose()
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to create board right now.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <ModalShell
      title="Create Board"
      subtitle="Start from a blank canvas or choose a ready-made template."
      onClose={onClose}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#B5563A]/40 bg-[#B5563A]/10 px-3.5 py-2 text-sm text-[#8B3E28]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-sm font-semibold text-[#222222] mb-1">
              Board name
            </label>
            <input
              type="text"
              required
              autoFocus
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. System Architecture"
              className="w-full rounded-lg border border-[#D8D5CE] px-3.5 py-2.5 text-sm outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#222222] mb-1">
              Workspace
            </label>
            <select
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
              className="w-full rounded-lg border border-[#D8D5CE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1F4D3A]"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#222222] mb-1">
            Description (optional)
          </label>
          <textarea
            rows={2}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What are you planning or designing?"
            className="w-full rounded-lg border border-[#D8D5CE] px-3.5 py-2 text-sm outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15 resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#222222] mb-2">
            Choose Blank Board or Template
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {templateOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTemplate(opt.id)}
                className={`rounded-xl border p-2 text-left transition-all cursor-pointer ${
                  template === opt.id
                    ? 'border-[#1F4D3A] bg-[#F2F6F0] ring-1 ring-[#1F4D3A]'
                    : 'border-[#E8E6E0] hover:border-[#1F4D3A]/45'
                }`}
              >
                <BoardThumbnail type={opt.id} compact />
                <p className="mt-1.5 text-xs font-semibold text-[#222222] truncate">
                  {opt.label}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E8E6E0] px-4 py-2 text-sm font-medium text-[#3F3F3A] hover:bg-[#FAF8F4] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-[#1F4D3A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#16382A] cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Creating...' : 'Create Board'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

export function RenameBoardModal({ board, onClose, onSave }) {
  const [title, setTitle] = useState(board.title || '')
  const [description, setDescription] = useState(board.description || '')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!title.trim()) {
      setError('Board name is required.')
      return
    }
    try {
      setLoading(true)
      await onSave(board.id, {
        title: title.trim(),
        description: description.trim(),
      })
      onClose()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to rename board.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ModalShell
      title="Rename Board"
      subtitle="Update the board name or description."
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#B5563A]/40 bg-[#B5563A]/10 px-3.5 py-2 text-sm text-[#8B3E28]">
            {error}
          </div>
        )}
        <div>
          <label className="block text-sm font-semibold text-[#222222] mb-1">
            Board name
          </label>
          <input
            type="text"
            required
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-[#D8D5CE] px-3.5 py-2.5 text-sm outline-none focus:border-[#1F4D3A]"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-[#222222] mb-1">
            Description (optional)
          </label>
          <textarea
            rows={2}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-[#D8D5CE] px-3.5 py-2 text-sm outline-none focus:border-[#1F4D3A] resize-none"
          />
        </div>
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E8E6E0] px-4 py-2 text-sm font-medium text-[#3F3F3A] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-[#1F4D3A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#16382A] cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

export function MoveBoardModal({ board, workspaces, onClose, onMove }) {
  const [targetId, setTargetId] = useState(String(board.workspace_id))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    try {
      setLoading(true)
      await onMove(board.id, Number(targetId))
      onClose()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to move board.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ModalShell
      title="Move Board"
      subtitle={`Move “${board.title}” to another workspace.`}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#B5563A]/40 bg-[#B5563A]/10 px-3.5 py-2 text-sm text-[#8B3E28]">
            {error}
          </div>
        )}
        <div>
          <label className="block text-sm font-semibold text-[#222222] mb-1">
            Destination workspace
          </label>
          <select
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            className="w-full rounded-lg border border-[#D8D5CE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1F4D3A]"
          >
            {workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E8E6E0] px-4 py-2 text-sm font-medium text-[#3F3F3A] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-[#1F4D3A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#16382A] cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Moving...' : 'Move Board'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

export function DeleteBoardModal({ board, onClose, onConfirm }) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleDelete() {
    setError('')
    try {
      setLoading(true)
      await onConfirm(board.id)
      onClose()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to delete board.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ModalShell
      title="Delete Board"
      subtitle="This action cannot be undone."
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#B5563A]/40 bg-[#B5563A]/10 px-3.5 py-2 text-sm text-[#8B3E28]">
            {error}
          </div>
        )}
        <p className="text-sm text-[#3F3F3A]">
          Are you sure you want to permanently delete{' '}
          <strong className="text-[#222222]">{board.title}</strong>?
        </p>
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E8E6E0] px-4 py-2 text-sm font-medium text-[#3F3F3A] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B5563A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#99452D] cursor-pointer disabled:opacity-60"
          >
            <Trash2 className="w-4 h-4" />
            <span>{loading ? 'Deleting...' : 'Delete Board'}</span>
          </button>
        </div>
      </div>
    </ModalShell>
  )
}

export function ShareBoardModal({ board, onClose }) {
  const [copied, setCopied] = useState(false)
  const shareUrl = `${window.location.origin}/boards/${board.id}`

  function handleCopy() {
    navigator.clipboard?.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <ModalShell
      title="Share Board"
      subtitle={`Members of “${board.workspace_name}” can access this board based on their role.`}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2 rounded-lg border border-[#D8D5CE] bg-[#FAF8F4] px-3 py-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="flex-1 bg-transparent text-xs text-[#3F3F3A] outline-none truncate"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md bg-[#1F4D3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#16382A] cursor-pointer shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
        <p className="text-xs text-[#6B6B65]">
          Only authenticated workspace members can open this link. Full
          member-invite & role-management APIs will be added next.
        </p>
      </div>
    </ModalShell>
  )
}
