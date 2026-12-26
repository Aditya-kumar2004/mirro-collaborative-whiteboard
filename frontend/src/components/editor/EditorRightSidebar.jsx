import { useEffect, useRef, useState } from 'react'
import {
  Anchor,
  Check,
  Copy,
  FileText,
  Layers,
  Loader2,
  Lock,
  MessageSquare,
  Reply,
  Send,
  Sparkles,
  Trash2,
  Users,
  Workflow,
  X,
} from 'lucide-react'
import api from '../../lib/api'
import { formatRelativeTime, roleBadgeStyles } from '../../lib/workspaceStyles'

function initialsOf(name) {
  return (name || 'U')
    .split(/\s+/)
    .map((p) => p[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function formatSummaryText(summary) {
  if (!summary) return ''
  const sections = [
    ['Overview', summary.overview ? [summary.overview] : []],
    ['Main Topics', summary.mainTopics || []],
    ['Important Ideas', summary.importantIdeas || []],
    ['Decisions', summary.decisions || []],
    ['Action Items', summary.actionItems || []],
    ['Potential Risks', summary.risks || []],
    ['Suggested Next Steps', summary.nextSteps || []],
  ]
  return sections
    .filter(([, items]) => items.length > 0)
    .map(([title, items]) =>
      title === 'Overview'
        ? `${title}\n${items[0]}`
        : `${title}\n${items.map((item) => `- ${item}`).join('\n')}`
    )
    .join('\n\n')
}

function EditorRightSidebar({
  boardId,
  initialAiJobId = null,
  selectedObjectId,
  selectedNoteIds = [],
  onApplyAiResult,
  onFocusObject,
  activeTab,
  onSelectTab,
  onClose,
  members,
  currentUser,
  boardRole,
  onNotice,
}) {
  const [messageText, setMessageText] = useState('')
  const [comments, setComments] = useState([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [posting, setPosting] = useState(false)
  const [replyTarget, setReplyTarget] = useState(null) // { id, authorName, content }
  const [anchorSelected, setAnchorSelected] = useState(false)
  const endRef = useRef(null)

  // AI Facilitator state
  const [diagramPrompt, setDiagramPrompt] = useState('')
  const [aiJobs, setAiJobs] = useState([])
  const [activeAiJob, setActiveAiJob] = useState(null)
  const [submittingAi, setSubmittingAi] = useState(false)
  const [applyingAi, setApplyingAi] = useState(false)
  const [copiedSummary, setCopiedSummary] = useState(false)
  const activeJobCardRef = useRef(null)

  const canComment =
    boardRole === 'owner' ||
    boardRole === 'editor' ||
    boardRole === 'commenter'

  const canUseAi = boardRole === 'owner' || boardRole === 'editor'

  function getRoleLabel(userId) {
    const member = members.find((m) => Number(m.id) === Number(userId))
    const r =
      member?.role ||
      (Number(userId) === Number(currentUser?.id) ? boardRole : null)
    if (!r) return ''
    return ` (${r.charAt(0).toUpperCase() + r.slice(1)})`
  }

  // Live polling every 2.5s so all teammates on the same board see messages in real time
  useEffect(() => {
    if (!boardId) return
    let cancelled = false

    const fetchComments = () => {
      api
        .get(`/boards/${boardId}/comments`)
        .then((res) => {
          if (!cancelled) setComments(res.data.comments || [])
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setLoadingComments(false)
        })
    }

    fetchComments()
    const timer = setInterval(fetchComments, 2500)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [boardId])

  // Oldest at top, newest at bottom (WhatsApp chat order)
  const orderedComments = [...comments].reverse()

  useEffect(() => {
    if (activeTab === 'comments') {
      endRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [orderedComments.length, activeTab])

  // Load recent AI jobs when AI tab is active
  useEffect(() => {
    if (!boardId || activeTab !== 'ai') return
    let cancelled = false
    api
      .get(`/boards/${boardId}/ai/jobs`)
      .then((res) => {
        if (cancelled) return
        const list = res.data.jobs || []
        setAiJobs(list)
        setActiveAiJob((prev) => {
          if (initialAiJobId) {
            const match = list.find((j) => Number(j.id) === Number(initialAiJobId))
            if (match) {
              setTimeout(() => {
                activeJobCardRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'center',
                })
              }, 150)
              return match
            }
          }
          if (prev && list.some((j) => j.id === prev.id)) {
            return list.find((j) => j.id === prev.id)
          }
          return prev || list[0] || null
        })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [boardId, activeTab, initialAiJobId])

  // Poll active pending/processing AI job every 1.2s
  useEffect(() => {
    if (!boardId || !activeAiJob) return
    if (
      activeAiJob.status !== 'pending' &&
      activeAiJob.status !== 'processing'
    ) {
      return
    }
    let cancelled = false
    const timer = setInterval(() => {
      api
        .get(`/boards/${boardId}/ai/jobs/${activeAiJob.id}`)
        .then((res) => {
          if (cancelled || !res.data.job) return
          const updated = res.data.job
          setActiveAiJob(updated)
          setAiJobs((prev) =>
            prev.some((j) => j.id === updated.id)
              ? prev.map((j) => (j.id === updated.id ? updated : j))
              : [updated, ...prev]
          )
          if (updated.status === 'completed') {
            onNotice(`AI ${updated.job_type} completed.`)
          } else if (updated.status === 'failed') {
            onNotice(updated.error_message || 'AI job failed.')
          }
        })
        .catch(() => {})
    }, 1200)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [boardId, activeAiJob, onNotice])

  async function handleRunAiJob(type) {
    if (!canUseAi) {
      onNotice(
        'Only Owners and Editors can execute AI board modifications.'
      )
      return
    }
    if (!boardId || submittingAi) return

    const payload = { type }
    if (type === 'cluster') {
      if (selectedNoteIds.length > 0) {
        payload.note_ids = selectedNoteIds
      }
    } else if (type === 'diagram') {
      const cleaned = diagramPrompt.trim()
      if (cleaned.length < 5) {
        onNotice('Describe the diagram you want to generate (at least 5 characters).')
        return
      }
      payload.prompt = cleaned
    }

    setSubmittingAi(true)
    try {
      const res = await api.post(`/boards/${boardId}/ai/jobs`, payload)
      const created = res.data.job
      setActiveAiJob(created)
      setAiJobs((prev) => [created, ...prev.filter((j) => j.id !== created.id)])
      onNotice('AI job queued.')
    } catch (err) {
      onNotice(err.response?.data?.message || 'Unable to start AI job.')
    } finally {
      setSubmittingAi(false)
    }
  }

  async function handleCancelAiJob(jobId) {
    if (!boardId || !jobId) return
    try {
      await api.post(`/boards/${boardId}/ai/jobs/${jobId}/cancel`)
      setActiveAiJob((prev) =>
        prev && prev.id === jobId ? { ...prev, status: 'cancelled' } : prev
      )
      setAiJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, status: 'cancelled' } : j))
      )
      onNotice('AI job cancelled.')
    } catch (err) {
      onNotice(err.response?.data?.message || 'Unable to cancel AI job.')
    }
  }

  async function handleApplyJob(job) {
    if (!boardId || !job || applyingAi) return
    setApplyingAi(true)
    try {
      const res = await api.post(`/boards/${boardId}/ai/jobs/${job.id}/apply`)
      if (res.data?.approved && res.data?.result) {
        onApplyAiResult?.(res.data.job_type, res.data.result)
      }
    } catch (err) {
      onNotice(err.response?.data?.message || 'Unable to apply AI result.')
    } finally {
      setApplyingAi(false)
    }
  }

  function handleCopySummary(summary) {
    const text = formatSummaryText(summary)
    if (!text) return
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedSummary(true)
        onNotice('Summary copied to clipboard.')
        setTimeout(() => setCopiedSummary(false), 2000)
      })
      .catch(() => onNotice('Unable to copy summary.'))
  }

  async function handleSend(e) {
    e?.preventDefault()
    const text = messageText.trim()
    if (!text || !canComment || !boardId || posting) return
    setPosting(true)
    try {
      if (replyTarget) {
        const res = await api.post(
          `/boards/${boardId}/comments/${replyTarget.id}/replies`,
          { content: text }
        )
        setComments((prev) =>
          prev.map((c) =>
            c.id === replyTarget.id
              ? { ...c, replies: [...(c.replies || []), res.data.reply] }
              : c
          )
        )
        setReplyTarget(null)
      } else {
        const res = await api.post(`/boards/${boardId}/comments`, {
          content: text,
          object_id:
            anchorSelected && selectedObjectId ? selectedObjectId : null,
        })
        setComments((prev) => [res.data.comment, ...prev])
        setAnchorSelected(false)
      }
      setMessageText('')
    } catch (err) {
      onNotice(err.response?.data?.message || 'Unable to send message.')
    } finally {
      setPosting(false)
    }
  }

  async function handleDeleteComment(commentId) {
    try {
      await api.delete(`/boards/${boardId}/comments/${commentId}`)
      setComments((prev) => prev.filter((c) => c.id !== commentId))
      if (replyTarget?.id === commentId) setReplyTarget(null)
      onNotice('Message deleted.')
    } catch (err) {
      onNotice(err.response?.data?.message || 'Unable to delete message.')
    }
  }

  return (
    <>
      {/* Mobile backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 z-40 bg-black/30 md:hidden"
      />
      <aside className="fixed right-0 top-0 bottom-0 z-50 w-[90vw] max-w-[340px] shadow-2xl md:static md:z-auto md:w-[310px] lg:w-[340px] md:shadow-none flex flex-col shrink-0 border-l border-[#E8E6E0] bg-white h-full overflow-hidden">
        {/* Mobile header with close button */}
        <div className="flex md:hidden items-center justify-between px-4 py-2.5 border-b border-[#E8E6E0] bg-[#FAF8F4] shrink-0">
          <span className="text-xs font-bold uppercase tracking-wide text-[#1F4D3A]">
            Board Panel
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-1.5 rounded-lg text-[#4F4F49] hover:bg-[#ECEAE4] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {/* Tabs */}
        <div
          data-tour="ed-right-tabs"
          className="grid grid-cols-3 border-b border-[#E8E6E0] shrink-0"
        >
        {[
          { id: 'ai', label: 'AI', icon: Sparkles },
          {
            id: 'comments',
            label:
              comments.length > 0 ? `Chat (${comments.length})` : 'Chat',
            icon: MessageSquare,
          },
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
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{label}</span>
              {isActive && (
                <span className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#1F4D3A]" />
              )}
            </button>
          )
        })}
      </div>

      {/* Tab Body */}
      {activeTab === 'ai' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#222222] flex items-center gap-2">
              <img
                src="/images/mirro-ai-logo.jpg"
                alt="Mirro AI Facilitator"
                className="w-7 h-7 rounded-lg object-contain mix-blend-multiply shrink-0"
              />
              <span>AI Facilitator</span>
            </h2>
            <p className="mt-1 text-xs text-[#555550]">
              Cluster ideas, generate editable diagrams, and summarize this
              board using the async AI worker.
            </p>
          </div>

          {!canUseAi && (
            <div className="rounded-xl border border-[#B5563A]/25 bg-[#FCF2EE] px-3.5 py-2.5 text-xs text-[#B5563A] leading-snug">
              Your role (<strong>{boardRole}</strong>) has read-only access to
              AI board modifications. Only Owners and Editors can run AI tools.
            </div>
          )}

          {/* Smart Clustering */}
          <div className="rounded-xl border border-[#E8E6E0] bg-[#FAF8F4]/70 p-3.5 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#E5EFE2] text-[#1F4D3A] flex items-center justify-center shrink-0">
                {canUseAi ? (
                  <Layers className="w-4 h-4" />
                ) : (
                  <Lock className="w-4 h-4 text-[#8B6A5C]" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#222222]">
                  Smart Clustering
                </p>
                <p className="text-[11px] text-[#555550] leading-snug">
                  {selectedNoteIds.length > 0
                    ? `${selectedNoteIds.length} sticky note(s) selected.`
                    : 'Groups all sticky notes on the board into labeled frames.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={!canUseAi || submittingAi}
              onClick={() => handleRunAiJob('cluster')}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1F4D3A] px-3 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#16382A] disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {selectedNoteIds.length > 0
                  ? `Cluster Selected (${selectedNoteIds.length})`
                  : 'Cluster All Stickies'}
              </span>
            </button>
          </div>

          {/* Text-to-Diagram */}
          <div className="rounded-xl border border-[#E8E6E0] bg-[#FAF8F4]/70 p-3.5 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#E6F0F7] text-[#1F4D3A] flex items-center justify-center shrink-0">
                {canUseAi ? (
                  <Workflow className="w-4 h-4" />
                ) : (
                  <Lock className="w-4 h-4 text-[#8B6A5C]" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#222222]">
                  Text to Diagram
                </p>
                <p className="text-[11px] text-[#555550] leading-snug">
                  Generate real editable shapes and connectors from a prompt.
                </p>
              </div>
            </div>
            <textarea
              rows={2}
              disabled={!canUseAi || submittingAi}
              value={diagramPrompt}
              onChange={(e) => setDiagramPrompt(e.target.value)}
              placeholder='e.g. "Food delivery architecture: Customer, App, API, DB"'
              className="w-full rounded-lg border border-[#D8D5CE] bg-white px-2.5 py-2 text-xs outline-none focus:border-[#1F4D3A] resize-none disabled:opacity-60"
            />
            <button
              type="button"
              disabled={!canUseAi || submittingAi || diagramPrompt.trim().length < 5}
              onClick={() => handleRunAiJob('diagram')}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1F4D3A] px-3 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#16382A] disabled:opacity-50 cursor-pointer"
            >
              <Workflow className="w-3.5 h-3.5" />
              <span>Generate Diagram</span>
            </button>
          </div>

          {/* Board Summarization */}
          <div className="rounded-xl border border-[#E8E6E0] bg-[#FAF8F4]/70 p-3.5 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#F7F0DC] text-[#1F4D3A] flex items-center justify-center shrink-0">
                {canUseAi ? (
                  <FileText className="w-4 h-4" />
                ) : (
                  <Lock className="w-4 h-4 text-[#8B6A5C]" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#222222]">
                  Summarize Board
                </p>
                <p className="text-[11px] text-[#555550] leading-snug">
                  Extract topics, decisions, action items, risks, and next steps.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={!canUseAi || submittingAi}
              onClick={() => handleRunAiJob('summarize')}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#1F4D3A] bg-white px-3 py-2 text-xs font-semibold text-[#1F4D3A] hover:bg-[#1F4D3A] hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Summarize Board</span>
            </button>
          </div>

          {/* Active Job Status / Preview */}
          {activeAiJob && (
            <div
              ref={activeJobCardRef}
              className="rounded-xl border border-[#D8D5CE] bg-white p-3.5 space-y-2.5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#222222] capitalize">
                  {activeAiJob.job_type} job #{activeAiJob.id}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                    activeAiJob.status === 'completed'
                      ? 'bg-[#DCE9D9] text-[#1F4D3A]'
                      : activeAiJob.status === 'failed' ||
                          activeAiJob.status === 'cancelled'
                        ? 'bg-[#FCF2EE] text-[#B5563A]'
                        : 'bg-[#F7F0DC] text-[#8A6213]'
                  }`}
                >
                  {activeAiJob.status}
                </span>
              </div>

              {(activeAiJob.status === 'pending' ||
                activeAiJob.status === 'processing') && (
                <div className="space-y-2">
                  <div className="w-full h-1.5 rounded-full bg-[#ECEAE4] overflow-hidden">
                    <div
                      className="h-full bg-[#1F4D3A] transition-all duration-300"
                      style={{ width: `${activeAiJob.progress || 10}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#555550]">
                    <span className="inline-flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Processing ({activeAiJob.progress || 0}%)…</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCancelAiJob(activeAiJob.id)}
                      className="text-[#B5563A] font-semibold hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {activeAiJob.status === 'failed' && (
                <p className="text-[11px] text-[#B5563A] leading-snug bg-[#FCF2EE] rounded-lg px-2.5 py-2">
                  {activeAiJob.error_message || 'Job failed. Please check LLM API configuration.'}
                </p>
              )}

              {activeAiJob.status === 'completed' &&
                activeAiJob.job_type === 'cluster' &&
                activeAiJob.result_meta?.clusters && (
                  <div className="space-y-2">
                    <p className="text-[11px] text-[#555550]">
                      Preview:{' '}
                      <strong>
                        {activeAiJob.result_meta.clusters.length} clusters
                      </strong>{' '}
                      ready to apply.
                    </p>
                    <div className="space-y-1 max-h-36 overflow-y-auto">
                      {activeAiJob.result_meta.clusters.map((c, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg bg-[#FAF8F4] border border-[#E8E6E0] px-2.5 py-1.5 text-[11px] flex items-center justify-between"
                        >
                          <span className="font-semibold text-[#222222] truncate">
                            {c.name}
                          </span>
                          <span className="text-[#6B6B65] shrink-0">
                            {c.noteIds.length} note(s)
                          </span>
                        </div>
                      ))}
                    </div>
                    {canUseAi && (
                      <button
                        type="button"
                        disabled={applyingAi}
                        onClick={() => handleApplyJob(activeAiJob)}
                        className="w-full rounded-lg bg-[#1F4D3A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#16382A] disabled:opacity-50 cursor-pointer"
                      >
                        {applyingAi ? 'Applying…' : 'Apply Clusters to Board'}
                      </button>
                    )}
                  </div>
                )}

              {activeAiJob.status === 'completed' &&
                activeAiJob.job_type === 'diagram' &&
                activeAiJob.result_meta?.nodes && (
                  <div className="space-y-2">
                    <p className="text-[11px] text-[#555550]">
                      Preview:{' '}
                      <strong>{activeAiJob.result_meta.nodes.length} nodes</strong>{' '}
                      and{' '}
                      <strong>
                        {(activeAiJob.result_meta.edges || []).length} connectors
                      </strong>
                      .
                    </p>
                    <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto">
                      {activeAiJob.result_meta.nodes.map((n) => (
                        <span
                          key={n.id}
                          className="rounded bg-[#FAF8F4] border border-[#E8E6E0] px-2 py-0.5 text-[10.5px] font-medium text-[#222222]"
                        >
                          {n.label}
                        </span>
                      ))}
                    </div>
                    {canUseAi && (
                      <button
                        type="button"
                        disabled={applyingAi}
                        onClick={() => handleApplyJob(activeAiJob)}
                        className="w-full rounded-lg bg-[#1F4D3A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#16382A] disabled:opacity-50 cursor-pointer"
                      >
                        {applyingAi ? 'Applying…' : 'Apply Diagram to Board'}
                      </button>
                    )}
                  </div>
                )}

              {activeAiJob.status === 'completed' &&
                activeAiJob.job_type === 'summarize' &&
                activeAiJob.result_meta && (
                  <div className="space-y-2">
                    <p className="text-xs text-[#222222] leading-relaxed">
                      {activeAiJob.result_meta.overview}
                    </p>
                    {[
                      ['Topics', activeAiJob.result_meta.mainTopics],
                      ['Decisions', activeAiJob.result_meta.decisions],
                      ['Action Items', activeAiJob.result_meta.actionItems],
                      ['Risks', activeAiJob.result_meta.risks],
                      ['Next Steps', activeAiJob.result_meta.nextSteps],
                    ].map(([label, items]) =>
                      items && items.length > 0 ? (
                        <div key={label} className="space-y-0.5">
                          <p className="text-[10.5px] font-bold text-[#1F4D3A]">
                            {label}
                          </p>
                          <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#4F4F49]">
                            {items.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopySummary(activeAiJob.result_meta)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D8D5CE] bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-[#222222] hover:border-[#1F4D3A] cursor-pointer"
                    >
                      {copiedSummary ? (
                        <Check className="w-3.5 h-3.5 text-[#1F4D3A]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedSummary ? 'Copied' : 'Copy Summary'}</span>
                    </button>
                  </div>
                )}
            </div>
          )}

          {/* Recent Runs */}
          {aiJobs.length > 0 && (
            <div className="space-y-2.5 pt-3 border-t border-[#E8E6E0]">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B6B65]">
                  Recent Runs
                </p>
                <span className="rounded-full bg-[#F0EEE9] px-2 py-0.5 text-[10px] font-semibold text-[#555550]">
                  {Math.min(aiJobs.length, 5)}
                </span>
              </div>
              <div className="space-y-1.5">
                {aiJobs.slice(0, 5).map((j) => {
                  const isActive = activeAiJob?.id === j.id
                  const isCluster = j.job_type === 'cluster'
                  const isDiagram = j.job_type === 'diagram'
                  const RunIcon = isCluster
                    ? Layers
                    : isDiagram
                      ? Workflow
                      : FileText
                  const iconBox = isCluster
                    ? 'bg-[#E5EFE2] text-[#1F4D3A]'
                    : isDiagram
                      ? 'bg-[#E6F0F7] text-[#2E6F95]'
                      : 'bg-[#F7F0DC] text-[#8A6213]'
                  const label = isCluster
                    ? 'Smart Cluster'
                    : isDiagram
                      ? 'Diagram'
                      : 'Summary'
                  const statusStyle =
                    j.status === 'completed'
                      ? 'bg-[#DCE9D9] text-[#1F4D3A]'
                      : j.status === 'failed' || j.status === 'cancelled'
                        ? 'bg-[#FCF2EE] text-[#B5563A]'
                        : 'bg-[#F7F0DC] text-[#8A6213]'
                  const dotStyle =
                    j.status === 'completed'
                      ? 'bg-[#1F4D3A]'
                      : j.status === 'failed' || j.status === 'cancelled'
                        ? 'bg-[#B5563A]'
                        : 'bg-[#B0831F] animate-pulse'

                  return (
                    <button
                      key={j.id}
                      type="button"
                      onClick={() => setActiveAiJob(j)}
                      className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left cursor-pointer border transition-all ${
                        isActive
                          ? 'border-[#1F4D3A] bg-[#F4F8F2] shadow-[0_1px_4px_rgba(31,77,58,0.08)]'
                          : 'border-[#EAE7E0] bg-white hover:border-[#C8C3B8] hover:bg-[#FAF8F4]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconBox}`}
                        >
                          <RunIcon className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0 leading-tight">
                          <p className="text-xs font-semibold text-[#222222] truncate">
                            {label}{' '}
                            <span className="font-normal text-[#7A7A72]">
                              #{j.id}
                            </span>
                          </p>
                          <p className="text-[10px] text-[#7A7A72] truncate">
                            {j.created_at
                              ? formatRelativeTime(j.created_at)
                              : 'Just now'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize shrink-0 ${statusStyle}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${dotStyle}`}
                        />
                        {j.status}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'comments' && (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Chat Sub-header */}
          <div className="px-4 py-2.5 border-b border-[#F0EEE9] bg-[#FAF8F4] flex items-center justify-between shrink-0">
            <div>
              <p className="text-xs font-bold text-[#222222]">
                Board Chat ({members.length} members)
              </p>
              <p className="text-[10.5px] text-[#6B6B65]">
                Live updates every 2s • Use @name to mention
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCE9D9] px-2 py-0.5 text-[10px] font-semibold text-[#1F4D3A]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2E7D4F]" />
              Live
            </span>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 bg-[#F6F4EE]">
            {loadingComments ? (
              <p className="text-center text-xs text-[#6B6B65] py-8">
                Loading messages…
              </p>
            ) : orderedComments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D8D5CE] bg-white p-5 text-center text-xs text-[#6B6B65] mt-4">
                No messages on this board yet. Say hi to your team below!
              </div>
            ) : (
              orderedComments.map((c) => {
                const isMine = c.author?.id === currentUser?.id
                const canDelete = boardRole === 'owner' || isMine
                return (
                  <div key={c.id} className="space-y-1.5">
                    {/* Main Message Bubble */}
                    <div
                      className={`flex items-end gap-2 ${
                        isMine ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {!isMine && (
                        <span className="w-6 h-6 rounded-full bg-[#1F4D3A] text-white text-[9.5px] font-bold flex items-center justify-center shrink-0">
                          {initialsOf(c.author?.name)}
                        </span>
                      )}

                      <div
                        className={`max-w-[82%] rounded-2xl px-3 py-2 shadow-sm text-xs space-y-1 ${
                          isMine
                            ? 'bg-[#DCE9D9] text-[#1D2D24] rounded-br-sm'
                            : 'bg-white border border-[#E6E3DB] text-[#222222] rounded-bl-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={`text-[10.5px] font-bold ${
                              isMine ? 'text-[#1F4D3A]' : 'text-[#B5563A]'
                            }`}
                          >
                            {isMine ? 'You' : c.author?.name || 'User'}
                            <span className="font-medium text-[#6B6B65]">
                              {getRoleLabel(c.author?.id)}
                            </span>
                          </span>
                          <div className="flex items-center gap-1">
                            {canComment && (
                              <button
                                type="button"
                                onClick={() =>
                                  setReplyTarget({
                                    id: c.id,
                                    authorName: c.author?.name || 'User',
                                    content: c.content,
                                  })
                                }
                                title="Reply to this message"
                                className="p-0.5 text-[#5D6B62] hover:text-[#1F4D3A] cursor-pointer"
                              >
                                <Reply className="w-3 h-3" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleDeleteComment(c.id)}
                                title="Delete message"
                                className="p-0.5 text-[#7E7B72] hover:text-[#B5563A] cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        {c.object_id && (
                          <button
                            type="button"
                            onClick={() => onFocusObject?.(c.object_id)}
                            className="inline-flex items-center gap-1 rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-[#1F4D3A] hover:underline cursor-pointer"
                          >
                            <Anchor className="w-2.5 h-2.5" />
                            <span>Linked object</span>
                          </button>
                        )}

                        <p className="leading-relaxed whitespace-pre-wrap break-words">
                          {c.content}
                        </p>

                        <p className="text-[9.5px] text-[#5F6660] text-right">
                          {formatRelativeTime(c.created_at)}
                        </p>
                      </div>
                    </div>

                    {/* Replies (WhatsApp quoted style) */}
                    {c.replies && c.replies.length > 0 && (
                      <div className="space-y-1.5">
                        {c.replies.map((r) => {
                          const rMine = r.author?.id === currentUser?.id
                          return (
                            <div
                              key={r.id}
                              className={`flex items-end gap-2 ${
                                rMine ? 'justify-end' : 'justify-start'
                              }`}
                            >
                              {!rMine && (
                                <span className="w-6 h-6 rounded-full bg-[#1F4D3A] text-white text-[9.5px] font-bold flex items-center justify-center shrink-0">
                                  {initialsOf(r.author?.name)}
                                </span>
                              )}
                              <div
                                className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs shadow-sm space-y-1.5 ${
                                  rMine
                                    ? 'bg-[#DCE9D9] text-[#1D2D24] rounded-br-sm'
                                    : 'bg-white border border-[#E6E3DB] text-[#222222] rounded-bl-sm'
                                }`}
                              >
                                <div className="rounded-lg bg-[#FAF8F4]/90 border-l-[3px] border-[#1F4D3A] px-2.5 py-1 text-[10.5px] text-[#4F4F49] truncate">
                                  <span className="font-bold text-[#1F4D3A]">
                                    {c.author?.name}
                                  </span>
                                  <p className="truncate">{c.content}</p>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                  <span
                                    className={`text-[10.5px] font-bold ${
                                      rMine ? 'text-[#1F4D3A]' : 'text-[#B5563A]'
                                    }`}
                                  >
                                    {rMine ? 'You' : r.author?.name || 'User'}
                                    <span className="font-medium text-[#6B6B65]">
                                      {getRoleLabel(r.author?.id)}
                                    </span>
                                  </span>
                                  {canComment && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setReplyTarget({
                                          id: c.id,
                                          authorName: r.author?.name || 'User',
                                          content: r.content,
                                        })
                                      }
                                      title="Reply to this thread"
                                      className="p-0.5 text-[#5D6B62] hover:text-[#1F4D3A] cursor-pointer"
                                    >
                                      <Reply className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                                <p className="leading-relaxed whitespace-pre-wrap break-words">
                                  {r.content}
                                </p>
                                <p className="text-[9.5px] text-[#5F6660] text-right">
                                  {formatRelativeTime(r.created_at)}
                                </p>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })
            )}
            <div ref={endRef} />
          </div>

          {/* Composer */}
          {canComment ? (
            <form
              onSubmit={handleSend}
              className="p-3 border-t border-[#E8E6E0] bg-white space-y-2 shrink-0"
            >
              {replyTarget && (
                <div className="flex items-start justify-between gap-2 rounded-lg border-l-4 border-[#1F4D3A] bg-[#F2F7F0] px-2.5 py-1.5 text-[11px]">
                  <div className="min-w-0">
                    <p className="font-bold text-[#1F4D3A]">
                      Replying to {replyTarget.authorName}
                    </p>
                    <p className="text-[#4F4F49] truncate">
                      {replyTarget.content}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyTarget(null)}
                    className="p-0.5 text-[#6B6B65] hover:text-[#222222] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {selectedObjectId && !replyTarget && (
                <label className="flex items-center gap-1.5 text-[11px] text-[#4F4F49] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={anchorSelected}
                    onChange={(e) => setAnchorSelected(e.target.checked)}
                    className="accent-[#1F4D3A]"
                  />
                  <span>Link message to selected object</span>
                </label>
              )}

              <div className="flex items-end gap-2">
                <textarea
                  rows={1}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      void handleSend()
                    }
                  }}
                  placeholder={
                    replyTarget
                      ? 'Write a reply...'
                      : 'Type a message or @name...'
                  }
                  className="flex-1 rounded-xl border border-[#D8D5CE] bg-[#FAF8F4] px-3 py-2 text-xs outline-none focus:border-[#1F4D3A] resize-none max-h-24"
                />
                <button
                  type="submit"
                  disabled={posting || !messageText.trim()}
                  title="Send message"
                  className="w-9 h-9 rounded-xl bg-[#1F4D3A] text-white flex items-center justify-center hover:bg-[#16382A] disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          ) : (
            <p className="text-xs text-[#6B6B65] border-t border-[#E8E6E0] p-3 bg-white">
              Viewers have read-only access and cannot send messages.
            </p>
          )}
        </div>
      )}

      {activeTab === 'people' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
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
                        {isSelf ? 'Here (online)' : m.email}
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
    </aside>
    </>
  )
}

export default EditorRightSidebar
