import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Folder, Layers, Users } from 'lucide-react'
import api from '../lib/api'
import { formatRelativeTime, roleBadgeStyles } from '../lib/workspaceStyles'
import BoardThumbnail from '../components/dashboard/BoardThumbnail'

function BoardPlaceholderPage() {
  const { boardId } = useParams()
  const navigate = useNavigate()
  const [board, setBoard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('mirro_token')
    if (!token) {
      navigate('/login')
      return
    }
    let cancelled = false
    api
      .get(`/boards/${boardId}`)
      .then((res) => {
        if (!cancelled) setBoard(res.data.board)
      })
      .catch((err) => {
        if (cancelled) return
        if (err.response?.status === 401) {
          navigate('/login')
          return
        }
        setError(err.response?.data?.message || 'Unable to load this board.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [boardId, navigate])

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#222222] flex flex-col">
      <header className="h-16 border-b border-[#E8E6E0] bg-white px-5 sm:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <Link to="/boards" className="inline-flex items-center shrink-0">
            <img
              src="/images/mirro-logo.png"
              alt="Mirro"
              className="h-7 w-auto object-contain mix-blend-multiply"
            />
          </Link>
          <span className="h-5 w-px bg-[#E8E6E0]" />
          <Link
            to="/boards"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F4D3A] hover:underline shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Boards</span>
          </Link>
          {board && (
            <>
              <span className="hidden sm:block h-5 w-px bg-[#E8E6E0]" />
              <span className="hidden sm:block text-sm font-bold text-[#222222] truncate">
                {board.title}
              </span>
            </>
          )}
        </div>

        {board && (
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize shrink-0 ${
              roleBadgeStyles[board.my_role] || roleBadgeStyles.viewer
            }`}
          >
            {board.my_role}
          </span>
        )}
      </header>

      <main className="flex-1 canvas-grid flex items-center justify-center p-6">
        {loading ? (
          <div className="rounded-2xl border border-[#E8E6E0] bg-white px-8 py-6 text-sm text-[#555550]">
            Opening board...
          </div>
        ) : error ? (
          <div className="max-w-md w-full rounded-2xl border border-[#B5563A]/40 bg-white p-8 text-center space-y-4">
            <p className="font-heading text-xl font-bold text-[#8B3E28]">
              {error}
            </p>
            <Link
              to="/boards"
              className="inline-flex items-center gap-2 rounded-lg bg-[#1F4D3A] px-4 py-2 text-sm font-semibold text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Boards</span>
            </Link>
          </div>
        ) : (
          <div className="max-w-lg w-full rounded-2xl border border-[#E8E6E0] bg-white p-8 text-center shadow-[0_12px_36px_rgba(34,34,34,0.06)] space-y-5">
            <div className="max-w-xs mx-auto">
              <BoardThumbnail type={board.template} />
            </div>

            <div>
              <h1 className="font-heading text-2xl font-bold text-[#222222]">
                {board.title}
              </h1>
              {board.description && (
                <p className="mt-1.5 text-sm text-[#555550]">
                  {board.description}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs text-[#6B6B65]">
                <span className="inline-flex items-center gap-1">
                  <Folder className="w-3.5 h-3.5 text-[#1F4D3A]" />
                  {board.workspace_name}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#1F4D3A]" />
                  {board.collaborator_count}{' '}
                  {board.collaborator_count === 1
                    ? 'collaborator'
                    : 'collaborators'}
                </span>
                <span>Updated {formatRelativeTime(board.updated_at)}</span>
              </div>
            </div>

            <div className="rounded-xl border border-[#DCE5D8] bg-[#F3F6F1] p-4 text-sm text-[#354033] flex items-start gap-3 text-left">
              <Layers className="w-5 h-5 text-[#1F4D3A] shrink-0 mt-0.5" />
              <p>
                This board is saved in PostgreSQL. The interactive{' '}
                <strong>tldraw + Yjs Whiteboard Editor</strong> will be
                connected in the next phase after you approve Board Management.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default BoardPlaceholderPage
