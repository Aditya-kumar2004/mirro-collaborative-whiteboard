import { useState } from 'react'
import { Folder, Trash2, X } from 'lucide-react'
import { workspaceColorStyles } from '../../lib/workspaceStyles'

function ModalShell({ title, subtitle, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#222222]/35"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#E8E6E0] bg-white p-6 shadow-xl">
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

export function CreateWorkspaceModal({ onClose, onCreate }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState('sage')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!name.trim()) {
      setError('Workspace name is required.')
      return
    }
    try {
      setLoading(true)
      await onCreate({
        name: name.trim(),
        description: description.trim(),
        color,
      })
      onClose()
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to create workspace right now.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <ModalShell
      title="Create Workspace"
      subtitle="Organize boards and collaborate with your team."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#B5563A]/40 bg-[#B5563A]/10 px-3.5 py-2 text-sm text-[#8B3E28]">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-[#222222] mb-1">
            Workspace name
          </label>
          <input
            type="text"
            required
            autoFocus
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Final Year Project"
            className="w-full rounded-lg border border-[#D8D5CE] px-3.5 py-2.5 text-sm outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#222222] mb-1">
            Description (optional)
          </label>
          <textarea
            rows={3}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What is this workspace for?"
            className="w-full rounded-lg border border-[#D8D5CE] px-3.5 py-2 text-sm outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15 resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#222222] mb-2">
            Workspace color
          </label>
          <div className="flex items-center gap-3">
            {Object.entries(workspaceColorStyles).map(([key, style]) => (
              <button
                key={key}
                type="button"
                onClick={() => setColor(key)}
                title={style.label}
                className={`w-11 h-11 rounded-xl flex items-center justify-center border-2 transition-all cursor-pointer ${
                  style.bg
                } ${style.text} ${
                  color === key
                    ? 'border-[#1F4D3A] scale-105'
                    : 'border-transparent hover:border-[#D8D5CE]'
                }`}
              >
                <Folder className="w-5 h-5" strokeWidth={1.8} />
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
            {loading ? 'Creating...' : 'Create Workspace'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

export function EditWorkspaceModal({ workspace, onClose, onSave }) {
  const [name, setName] = useState(workspace.name || '')
  const [description, setDescription] = useState(workspace.description || '')
  const [color, setColor] = useState(workspace.color || 'sage')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!name.trim()) {
      setError('Workspace name is required.')
      return
    }
    try {
      setLoading(true)
      await onSave(workspace.id, {
        name: name.trim(),
        description: description.trim(),
        color,
      })
      onClose()
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to update workspace right now.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <ModalShell
      title="Edit Workspace"
      subtitle="Update workspace name, description, or color."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#B5563A]/40 bg-[#B5563A]/10 px-3.5 py-2 text-sm text-[#8B3E28]">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-[#222222] mb-1">
            Workspace name
          </label>
          <input
            type="text"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-[#D8D5CE] px-3.5 py-2.5 text-sm outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#222222] mb-1">
            Description (optional)
          </label>
          <textarea
            rows={3}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-[#D8D5CE] px-3.5 py-2 text-sm outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15 resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#222222] mb-2">
            Workspace color
          </label>
          <div className="flex items-center gap-3">
            {Object.entries(workspaceColorStyles).map(([key, style]) => (
              <button
                key={key}
                type="button"
                onClick={() => setColor(key)}
                title={style.label}
                className={`w-11 h-11 rounded-xl flex items-center justify-center border-2 transition-all cursor-pointer ${
                  style.bg
                } ${style.text} ${
                  color === key
                    ? 'border-[#1F4D3A] scale-105'
                    : 'border-transparent hover:border-[#D8D5CE]'
                }`}
              >
                <Folder className="w-5 h-5" strokeWidth={1.8} />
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
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

export function DeleteWorkspaceModal({ workspace, onClose, onConfirm }) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleDelete() {
    setError('')
    try {
      setLoading(true)
      await onConfirm(workspace.id)
      onClose()
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to delete workspace right now.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <ModalShell
      title="Delete Workspace"
      subtitle="This action cannot be undone."
      onClose={onClose}
    >
      <div className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#B5563A]/40 bg-[#B5563A]/10 px-3.5 py-2 text-sm text-[#8B3E28]">
            {error}
          </div>
        )}
        <p className="text-sm text-[#3F3F3A] leading-relaxed">
          Are you sure you want to permanently delete{' '}
          <strong className="text-[#222222]">{workspace.name}</strong> and all
          its membership records?
        </p>
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E8E6E0] px-4 py-2 text-sm font-medium text-[#3F3F3A] hover:bg-[#FAF8F4] cursor-pointer"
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
            <span>{loading ? 'Deleting...' : 'Delete Workspace'}</span>
          </button>
        </div>
      </div>
    </ModalShell>
  )
}

export function CreateBoardModal({ workspaces, onClose, onCreate }) {
  const [title, setTitle] = useState('')
  const [workspaceId, setWorkspaceId] = useState(workspaces[0]?.id || '')
  const [type, setType] = useState('architecture')

  function handleSubmit(e) {
    e.preventDefault()
    if (!title.trim()) return
    onCreate({ title: title.trim(), workspaceId, type })
    onClose()
  }

  return (
    <ModalShell
      title="Create Board"
      subtitle="Start a new collaborative whiteboard."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-[#222222] mb-1">
            Board title
          </label>
          <input
            type="text"
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Sprint Brainstorm"
            className="w-full rounded-lg border border-[#D8D5CE] px-3.5 py-2.5 text-sm outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
          <div>
            <label className="block text-sm font-semibold text-[#222222] mb-1">
              Template
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-lg border border-[#D8D5CE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1F4D3A]"
            >
              <option value="architecture">System Architecture</option>
              <option value="brainstorm">Brainstorming</option>
              <option value="wireframe">UI/UX Wireframe</option>
              <option value="database">Database Design</option>
            </select>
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
            className="rounded-lg bg-[#1F4D3A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#16382A] cursor-pointer"
          >
            Create Board
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

export function InviteMembersModal({ onClose, onInvite }) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('editor')

  function handleSubmit(e) {
    e.preventDefault()
    if (!email.trim()) return
    onInvite({ email: email.trim(), role })
    onClose()
  }

  return (
    <ModalShell
      title="Invite Team Members"
      subtitle="Assign one of Mirro's four access roles."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-[#222222] mb-1">
            Email address
          </label>
          <input
            type="email"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teammate@example.com"
            className="w-full rounded-lg border border-[#D8D5CE] px-3.5 py-2.5 text-sm outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-[#222222] mb-1">
            Role
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full rounded-lg border border-[#D8D5CE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1F4D3A]"
          >
            <option value="owner">Owner — Full control</option>
            <option value="editor">Editor — Edit objects & use AI</option>
            <option value="commenter">Commenter — View & comment</option>
            <option value="viewer">Viewer — Read-only access</option>
          </select>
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
            className="rounded-lg bg-[#1F4D3A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#16382A] cursor-pointer"
          >
            Send Invite
          </button>
        </div>
      </form>
    </ModalShell>
  )
}
