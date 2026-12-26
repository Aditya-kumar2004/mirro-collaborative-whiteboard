import { useEffect, useState } from 'react'
import { CheckCircle2, History, RotateCcw, Save, X } from 'lucide-react'
import api from '../../lib/api'
import { formatRelativeTime } from '../../lib/workspaceStyles'
import Pagination from '../common/Pagination'

function VersionHistoryPanel({ board, onClose, onNotice }) {
  const [versions, setVersions] = useState([])
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 8,
    total: 0,
    totalPages: 1,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [restoringId, setRestoringId] = useState(null)
  const [confirmVersion, setConfirmVersion] = useState(null)
  const [label, setLabel] = useState('')
  const [error, setError] = useState('')

  const isOwner = board.my_role === 'owner'
  const canSave = board.my_role === 'owner' || board.my_role === 'editor'

  async function refresh(targetPage = page) {
    try {
      const res = await api.get(`/boards/${board.id}/versions`, {
        params: { page: targetPage, limit: 8 },
      })
      setVersions(res.data.versions || [])
      if (res.data.pagination) setPagination(res.data.pagination)
      setError('')
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load version history.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    api
      .get(`/boards/${board.id}/versions`, {
        params: { page, limit: 8 },
      })
      .then((res) => {
        if (!cancelled) {
          setVersions(res.data.versions || [])
          if (res.data.pagination) setPagination(res.data.pagination)
          setError('')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err.response?.data?.message || 'Unable to load version history.'
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [board.id, page])

  async function handleSaveSnapshot(e) {
    e.preventDefault()
    if (!canSave) return
    setSaving(true)
    setError('')
    try {
      await api.post(`/boards/${board.id}/versions`, {
        label: label.trim() || undefined,
      })
      setLabel('')
      setPage(1)
      await refresh(1)
      onNotice?.('Snapshot checkpoint saved.')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save snapshot.')
    } finally {
      setSaving(false)
    }
  }

  async function handleConfirmRestore() {
    const version = confirmVersion
    if (!version) return
    setRestoringId(version.id)
    setError('')
    try {
      const res = await api.post(
        `/boards/${board.id}/versions/${version.id}/restore`
      )
      setConfirmVersion(null)
      setPage(1)
      await refresh(1)
      onNotice?.(res.data.message || 'Version restored.')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to restore version.')
    } finally {
      setRestoringId(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/35 flex items-center justify-center p-4">
      <div className="w-full max-w-lg max-h-[82vh] flex flex-col rounded-2xl border border-[#E8E6E0] bg-white shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E8E6E0] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-[#EEF5EC] text-[#1F4D3A] flex items-center justify-center">
              <History className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-heading text-lg font-bold text-[#222222]">
                Version History
              </h2>
              <p className="text-xs text-[#6B6B65]">
                Auto-snapshots every 50 updates • {board.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close version history"
            className="p-1.5 rounded-lg text-[#6B6B65] hover:bg-[#FAF8F4] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {canSave && (
          <form
            onSubmit={handleSaveSnapshot}
            className="px-5 py-3 border-b border-[#F0EEE9] bg-[#FAF8F4] flex items-center gap-2"
          >
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Optional checkpoint label (e.g. Before review)"
              className="flex-1 rounded-lg border border-[#D8D5CE] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#1F4D3A]"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4D3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#16382A] disabled:opacity-60 cursor-pointer shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving…' : 'Save Snapshot'}</span>
            </button>
          </form>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {error && (
            <p className="rounded-lg border border-[#B5563A]/30 bg-[#FCF2EE] px-3 py-2 text-xs text-[#B5563A]">
              {error}
            </p>
          )}

          {loading ? (
            <p className="text-center text-xs text-[#6B6B65] py-8">
              Loading versions…
            </p>
          ) : versions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D8D5CE] bg-[#FAF8F4] p-8 text-center space-y-1">
              <p className="text-sm font-semibold text-[#222222]">
                No snapshots saved yet
              </p>
              <p className="text-xs text-[#6B6B65]">
                Snapshots are created automatically every 50 edits, or click
                Save Snapshot above.
              </p>
            </div>
          ) : (
            versions.map((v, idx) => (
              <div
                key={v.id}
                className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                  page === 1 && idx === 0
                    ? 'border-[#C9DCC5] bg-[#F2F7F0]'
                    : 'border-[#E8E6E0] bg-white'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#1F4D3A] text-white px-1.5 py-0.5 text-[10px] font-bold">
                      v{v.version_number}
                    </span>
                    <p className="text-xs font-bold text-[#222222] truncate">
                      {v.label}
                    </p>
                    {page === 1 && idx === 0 && (
                      <span className="text-[10px] font-semibold text-[#1F4D3A]">
                        Latest
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#6B6B65] mt-1">
                    {v.object_count} objects • seq {v.last_seq} •{' '}
                    {v.created_by?.name || 'System'} •{' '}
                    {formatRelativeTime(v.created_at)}
                  </p>
                </div>

                {isOwner && !(page === 1 && idx === 0) && (
                  <button
                    type="button"
                    disabled={restoringId === v.id}
                    onClick={() => setConfirmVersion(v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#1F4D3A] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1F4D3A] hover:bg-[#1F4D3A] hover:text-white disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{restoringId === v.id ? 'Restoring…' : 'Restore'}</span>
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {pagination.totalPages > 1 && (
          <div className="px-5 py-3 border-t border-[#E8E6E0] bg-[#FAF8F4]">
            <Pagination
              page={page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              label="versions"
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      {/* Professional In-App Restore Confirmation Card */}
      {confirmVersion && (
        <div className="fixed inset-0 z-[60] bg-black/45 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E8E6E0] bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-xl bg-[#EEF5EC] text-[#1F4D3A] flex items-center justify-center shrink-0">
                  <RotateCcw className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-heading text-xl font-bold text-[#222222]">
                    Restore this version?
                  </h3>
                  <p className="text-xs text-[#6B6B65]">
                    Your board will switch back safely.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={restoringId === confirmVersion.id}
                onClick={() => setConfirmVersion(null)}
                aria-label="Close confirmation"
                className="p-1.5 rounded-lg text-[#6B6B65] hover:bg-[#FAF8F4] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Clean details card */}
            <div className="rounded-xl border border-[#E2DFD7] bg-[#FAF8F4] p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6B6B65]">Board</span>
                <span className="font-bold text-[#222222] truncate">
                  {board.title}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6B6B65]">Version</span>
                <span className="inline-flex items-center gap-1.5 font-bold text-[#222222]">
                  <span className="rounded bg-[#1F4D3A] text-white px-1.5 py-0.5 text-[10px]">
                    v{confirmVersion.version_number}
                  </span>
                  <span className="truncate max-w-[190px]">
                    {confirmVersion.label}
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6B6B65]">Objects saved</span>
                <span className="font-semibold text-[#222222]">
                  {confirmVersion.object_count} items
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6B6B65]">Saved by</span>
                <span className="font-semibold text-[#222222]">
                  {confirmVersion.created_by?.name || 'Auto-snapshot'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6B6B65]">Saved</span>
                <span className="font-semibold text-[#222222]">
                  {formatRelativeTime(confirmVersion.created_at)}
                </span>
              </div>
            </div>

            {/* Friendly safety note */}
            <div className="flex items-start gap-2.5 rounded-xl border border-[#C9DCC5] bg-[#F2F7F0] px-3.5 py-3 text-xs text-[#1F4D3A] leading-relaxed">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                <strong>Nothing will be deleted.</strong> Mirro saves this as a
                new version and keeps all your earlier versions intact. Everyone
                viewing this board will see the update live.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={restoringId === confirmVersion.id}
                onClick={() => setConfirmVersion(null)}
                className="rounded-lg border border-[#D8D5CE] bg-white px-4 py-2 text-xs font-semibold text-[#3F3F3A] hover:bg-[#FAF8F4] disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={restoringId === confirmVersion.id}
                onClick={handleConfirmRestore}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4D3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16382A] disabled:opacity-60 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {restoringId === confirmVersion.id
                    ? 'Restoring…'
                    : `Restore v${confirmVersion.version_number}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default VersionHistoryPanel
