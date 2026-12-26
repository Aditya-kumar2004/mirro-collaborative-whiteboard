import { useCallback, useEffect, useState } from 'react'
import { Mail, Trash2, UserPlus, X } from 'lucide-react'
import api from '../../lib/api'
import { formatDate, roleBadgeStyles } from '../../lib/workspaceStyles'

const ROLES = [
  { id: 'editor', label: 'Editor', desc: 'Can view, edit boards & use AI.' },
  {
    id: 'commenter',
    label: 'Commenter',
    desc: 'Can view boards & comment only.',
  },
  { id: 'viewer', label: 'Viewer', desc: 'Read-only board access.' },
  { id: 'owner', label: 'Owner', desc: 'Full workspace & member control.' },
]

const inviteStatusStyles = {
  pending: 'bg-[#FDF4DC] text-[#8F6512]',
  accepted: 'bg-[#DCE9D9] text-[#1F4D3A]',
  rejected: 'bg-[#FCF2EE] text-[#B5563A]',
  expired: 'bg-[#ECEAE4] text-[#6B6B65]',
}

export function InviteMemberModal({ workspaceId, onClose, onInvited }) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('editor')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email.trim()) {
      setError('Please enter an email address.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const res = await api.post(`/workspaces/${workspaceId}/members`, {
        email: email.trim(),
        role,
      })
      onInvited(res.data.invitation)
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to send invitation right now.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E8E6E0] bg-white p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-bold text-[#222222]">
              Invite Member
            </h2>
            <p className="mt-1 text-xs text-[#555550]">
              Send a secure workspace invitation with an assigned role. Expires
              in 7 days.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-[#6B6B65] hover:bg-[#FAF8F4] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="invite-email"
              className="block text-xs font-semibold text-[#222222]"
            >
              Email Address
            </label>
            <input
              id="invite-email"
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@company.com"
              className="w-full rounded-lg border border-[#D8D5CE] bg-[#FAF8F4] px-3 py-2 text-sm text-[#222222] outline-none focus:border-[#1F4D3A]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="invite-role"
              className="block text-xs font-semibold text-[#222222]"
            >
              Role
            </label>
            <select
              id="invite-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-lg border border-[#D8D5CE] bg-[#FAF8F4] px-3 py-2 text-sm font-medium text-[#222222] outline-none focus:border-[#1F4D3A]"
            >
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label} — {r.desc}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <p className="rounded-lg bg-[#FCF2EE] border border-[#B5563A]/30 px-3 py-2 text-xs text-[#B5563A]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E2DFD7] px-4 py-2 text-xs font-semibold text-[#4F4F49] hover:bg-[#FAF8F4] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4D3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16382A] disabled:opacity-60 cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{submitting ? 'Sending…' : 'Send Invitation'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ManageMembersPanel({
  workspace,
  members,
  currentUserId,
  onChanged,
  onNotice,
}) {
  const isOwner = workspace.my_role === 'owner'
  const [inviteOpen, setInviteOpen] = useState(false)
  const [invitations, setInvitations] = useState([])
  const [busyUserId, setBusyUserId] = useState(null)

  const loadInvitations = useCallback(async () => {
    if (!isOwner) return
    try {
      const res = await api.get(`/workspaces/${workspace.id}/invitations`)
      setInvitations(res.data.invitations || [])
    } catch {
      // Ignore quietly if non-owner or transient error
    }
  }, [workspace.id, isOwner])

  useEffect(() => {
    if (!isOwner) return
    let cancelled = false
    api
      .get(`/workspaces/${workspace.id}/invitations`)
      .then((res) => {
        if (!cancelled) setInvitations(res.data.invitations || [])
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [workspace.id, isOwner])

  async function handleRoleChange(memberId, nextRole) {
    setBusyUserId(memberId)
    try {
      await api.patch(`/workspaces/${workspace.id}/members/${memberId}`, {
        role: nextRole,
      })
      await onChanged()
      onNotice('Member role updated.')
    } catch (err) {
      onNotice(err.response?.data?.message || 'Unable to change role.')
    } finally {
      setBusyUserId(null)
    }
  }

  async function handleRemove(member) {
    const confirmed = window.confirm(
      `Remove ${member.first_name} ${member.last_name} (${member.email}) from this workspace?`
    )
    if (!confirmed) return
    setBusyUserId(member.id)
    try {
      await api.delete(`/workspaces/${workspace.id}/members/${member.id}`)
      await onChanged()
      onNotice('Member removed from workspace.')
    } catch (err) {
      onNotice(err.response?.data?.message || 'Unable to remove member.')
    } finally {
      setBusyUserId(null)
    }
  }

  return (
    <div className="space-y-5">
      {/* Active Members Card */}
      <div className="rounded-2xl border border-[#E8E6E0] bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F0EEE9] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-heading text-base font-bold text-[#222222]">
              Team Members ({members.length})
            </h3>
            <p className="text-xs text-[#6B6B65]">
              {isOwner
                ? 'Manage roles and invite collaborators to this workspace.'
                : 'Only workspace owners can invite members or change roles.'}
            </p>
          </div>
          {isOwner && (
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4D3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#16382A] cursor-pointer shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Invite Member</span>
            </button>
          )}
        </div>

        <div className="divide-y divide-[#F0EEE9]">
          {members.map((m) => {
            const mInitials = `${m.first_name?.[0] || ''}${m.last_name?.[0] || ''}`.toUpperCase()
            const isSelf = m.id === currentUserId
            const busy = busyUserId === m.id

            return (
              <div
                key={m.id}
                className="p-4 sm:px-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-[#1F4D3A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {mInitials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#222222] truncate">
                      {m.first_name} {m.last_name}{' '}
                      {isSelf && (
                        <span className="text-xs font-normal text-[#6B6B65]">
                          (you)
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#6B6B65] truncate">{m.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="hidden md:inline text-xs text-[#6B6B65]">
                    Joined {formatDate(m.joined_at)}
                  </span>

                  {isOwner ? (
                    <>
                      <select
                        value={m.role}
                        disabled={busy || isSelf}
                        onChange={(e) => handleRoleChange(m.id, e.target.value)}
                        aria-label={`Role for ${m.email}`}
                        className="rounded-lg border border-[#D8D5CE] bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-semibold text-[#222222] outline-none focus:border-[#1F4D3A] disabled:opacity-60"
                      >
                        <option value="owner">Owner</option>
                        <option value="editor">Editor</option>
                        <option value="commenter">Commenter</option>
                        <option value="viewer">Viewer</option>
                      </select>
                      <button
                        type="button"
                        disabled={busy || isSelf}
                        onClick={() => handleRemove(m)}
                        title={
                          isSelf
                            ? 'Transfer ownership before leaving'
                            : 'Remove member'
                        }
                        className="p-1.5 rounded-lg text-[#B5563A] hover:bg-[#FCF2EE] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        roleBadgeStyles[m.role] || roleBadgeStyles.viewer
                      }`}
                    >
                      {m.role}
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Invitations Card (Owner Only) */}
      {isOwner && invitations.length > 0 && (
        <div className="rounded-2xl border border-[#E8E6E0] bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#F0EEE9]">
            <h3 className="font-heading text-sm font-bold text-[#222222]">
              Invitations ({invitations.length})
            </h3>
          </div>
          <div className="divide-y divide-[#F0EEE9]">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#222222] truncate">
                    {inv.email}
                  </p>
                  <p className="text-[11px] text-[#6B6B65]">
                    Expires {formatDate(inv.expires_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                      roleBadgeStyles[inv.role] || roleBadgeStyles.viewer
                    }`}
                  >
                    {inv.role}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                      inviteStatusStyles[inv.status] ||
                      inviteStatusStyles.expired
                    }`}
                  >
                    {inv.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {inviteOpen && (
        <InviteMemberModal
          workspaceId={workspace.id}
          onClose={() => setInviteOpen(false)}
          onInvited={async () => {
            setInviteOpen(false)
            await loadInvitations()
            onNotice('Invitation sent successfully.')
          }}
        />
      )}
    </div>
  )
}

export default ManageMembersPanel
