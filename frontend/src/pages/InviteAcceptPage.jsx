import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, CheckCircle2, Mail, XCircle } from 'lucide-react'
import api from '../lib/api'
import { logout } from '../store/authSlice'
import { formatDate, roleBadgeStyles } from '../lib/workspaceStyles'

const PENDING_INVITE_KEY = 'mirro_pending_invite'

function InviteAcceptPage() {
  const { token } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)

  const hasToken = Boolean(localStorage.getItem('mirro_token'))
  const [invitation, setInvitation] = useState(null)
  const [loading, setLoading] = useState(hasToken)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [doneMsg, setDoneMsg] = useState('')

  useEffect(() => {
    if (!hasToken) return
    let cancelled = false
    api
      .get(`/invitations/${token}`)
      .then((res) => {
        if (!cancelled) {
          setInvitation(res.data.invitation)
          setError('')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err.response?.data?.message || 'Unable to load this invitation.'
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [token, hasToken])

  function saveInviteAndGo(path, signOutFirst = false) {
    try {
      sessionStorage.setItem(PENDING_INVITE_KEY, token)
    } catch {
      // Ignore storage quota errors
    }
    if (signOutFirst) {
      dispatch(logout())
    }
    navigate(path)
  }

  async function handleAccept() {
    setBusy(true)
    setError('')
    try {
      const res = await api.post(`/invitations/${token}/accept`)
      try {
        sessionStorage.removeItem(PENDING_INVITE_KEY)
      } catch {
        // Ignore
      }
      setDoneMsg('Invitation accepted! Opening workspace…')
      setTimeout(() => {
        navigate(`/workspaces/${res.data.workspace_id}`)
      }, 900)
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to accept this invitation.'
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleReject() {
    setBusy(true)
    setError('')
    try {
      await api.post(`/invitations/${token}/reject`)
      setDoneMsg('Invitation declined.')
      setInvitation((prev) => (prev ? { ...prev, status: 'rejected' } : prev))
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to decline this invitation.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-[#E8E6E0] bg-white p-8 shadow-sm text-center space-y-5">
        <img
          src="/images/mirro-logo.png"
          alt="Mirro"
          className="h-9 w-auto mx-auto object-contain mix-blend-multiply"
        />

        {!hasToken ? (
          <div className="space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-[#DCE9D9] text-[#1F4D3A] flex items-center justify-center">
              <Mail className="w-6 h-6" />
            </div>
            <h1 className="font-heading text-2xl font-bold text-[#222222]">
              Sign in to accept invite
            </h1>
            <p className="text-sm text-[#555550]">
              Please log in (or create an account) using the invited email
              address to join this workspace.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
              <button
                type="button"
                onClick={() => saveInviteAndGo('/login')}
                className="rounded-lg bg-[#1F4D3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16382A] cursor-pointer"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => saveInviteAndGo('/register')}
                className="rounded-lg border border-[#D8D5CE] px-5 py-2.5 text-sm font-semibold text-[#222222] hover:bg-[#FAF8F4] cursor-pointer"
              >
                Create Account
              </button>
            </div>
          </div>
        ) : loading ? (
          <p className="text-sm text-[#555550]">Loading invitation…</p>
        ) : doneMsg ? (
          <div className="space-y-3">
            <CheckCircle2 className="w-11 h-11 text-[#1F4D3A] mx-auto" />
            <h1 className="font-heading text-xl font-bold text-[#222222]">
              {doneMsg}
            </h1>
            <Link
              to="/dashboard"
              className="inline-block text-sm font-semibold text-[#1F4D3A] hover:underline"
            >
              Go to Dashboard
            </Link>
          </div>
        ) : error && !invitation ? (
          <div className="space-y-4">
            <AlertCircle className="w-11 h-11 text-[#B5563A] mx-auto" />
            <h1 className="font-heading text-xl font-bold text-[#222222]">
              Invitation unavailable
            </h1>
            <p className="text-sm text-[#555550]">{error}</p>
            <Link
              to="/dashboard"
              className="inline-flex rounded-lg bg-[#1F4D3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16382A]"
            >
              Go to Dashboard
            </Link>
          </div>
        ) : (
          invitation && (
            <div className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1F4D3A]">
                Workspace Invitation
              </p>
              <h1 className="font-heading text-2xl font-bold text-[#222222]">
                Join {invitation.workspace_name}
              </h1>
              <p className="text-sm text-[#4F4F49] leading-relaxed">
                <strong>{invitation.inviter_name}</strong> invited{' '}
                <strong>{invitation.email}</strong> to collaborate on Mirro.
              </p>

              <div className="flex items-center justify-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    roleBadgeStyles[invitation.role] || roleBadgeStyles.viewer
                  }`}
                >
                  {invitation.role}
                </span>
                <span className="text-xs text-[#6B6B65]">
                  Expires {formatDate(invitation.expires_at)}
                </span>
              </div>

              {error && (
                <div className="space-y-2.5">
                  <p className="rounded-lg border border-[#B5563A]/30 bg-[#FCF2EE] px-3 py-2 text-xs text-[#B5563A]">
                    {error}
                  </p>
                  {error.toLowerCase().includes('different email') && (
                    <div className="flex flex-wrap gap-2 justify-center">
                      <button
                        type="button"
                        onClick={() => saveInviteAndGo('/register', true)}
                        className="rounded-lg bg-[#1F4D3A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#16382A] cursor-pointer"
                      >
                        Create account for {invitation.email}
                      </button>
                      <button
                        type="button"
                        onClick={() => saveInviteAndGo('/login', true)}
                        className="rounded-lg border border-[#D8D5CE] px-4 py-1.5 text-xs font-semibold text-[#222222] hover:bg-[#FAF8F4] cursor-pointer"
                      >
                        Switch account
                      </button>
                    </div>
                  )}
                </div>
              )}

              {invitation.status === 'pending' ? (
                <div className="flex gap-2.5 justify-center pt-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleReject}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D5CE] px-4 py-2.5 text-sm font-semibold text-[#4F4F49] hover:bg-[#FAF8F4] disabled:opacity-60 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Decline</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleAccept}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4D3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16382A] disabled:opacity-60 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{busy ? 'Joining…' : 'Accept invite'}</span>
                  </button>
                </div>
              ) : (
                <p className="text-sm font-semibold text-[#6B6B65] capitalize pt-2">
                  This invitation is {invitation.status}.
                </p>
              )}

              {user?.email && (
                <p className="text-[11.5px] text-[#7A7A72] pt-2 border-t border-[#F0EEE9]">
                  Signed in as <strong>{user.email}</strong>
                </p>
              )}
            </div>
          )
        )}
      </div>
    </div>
  )
}

export default InviteAcceptPage
