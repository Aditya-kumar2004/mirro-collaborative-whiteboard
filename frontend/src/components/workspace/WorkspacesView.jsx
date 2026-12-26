import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Calendar,
  Folder,
  LayoutGrid,
  Monitor,
  Pencil,
  Plus,
  Trash2,
  User,
  Users,
} from 'lucide-react'
import api from '../../lib/api'
import {
  formatDate,
  roleBadgeStyles,
  workspaceColorStyles,
} from '../../lib/workspaceStyles'
import Pagination from '../common/Pagination'
import PageTour from '../onboarding/PageTour'

const WORKSPACES_TOUR_STEPS = [
  {
    target: 'ws-create-btn',
    title: 'Create a Workspace',
    description:
      'Organize your team boards, projects, and roles inside separate workspaces.',
  },
  {
    target: 'ws-tabs',
    title: 'Filter Workspaces',
    description:
      'Switch between My Workspaces, Shared with Me, and All Workspaces.',
  },
  {
    target: 'ws-list-panel',
    title: 'Select a Workspace',
    description:
      'Click any workspace card to preview it, or use Edit and Delete icons if you are the Owner.',
  },
  {
    target: 'ws-preview-panel',
    title: 'Details & Team Preview',
    description:
      'See real board count, member count, roles, and click Open Details to manage members and invites.',
  },
]

const WS_PAGE_SIZE = 6

function WorkspacesView({
  workspaces,
  loading,
  onOpenCreate,
  onOpenEdit,
  onOpenDelete,
}) {
  const navigate = useNavigate()
  const [filterTab, setFilterTab] = useState('mine') // 'mine' | 'shared' | 'all'
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState(null)
  const [details, setDetails] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)

  const mine = workspaces.filter((w) => w.is_owner)
  const shared = workspaces.filter((w) => !w.is_owner)
  const list =
    filterTab === 'mine' ? mine : filterTab === 'shared' ? shared : workspaces
  const totalPages = Math.max(1, Math.ceil(list.length / WS_PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pagedList = list.slice(
    (safePage - 1) * WS_PAGE_SIZE,
    safePage * WS_PAGE_SIZE
  )

  const activeId =
    list.find((w) => w.id === selectedId)?.id || list[0]?.id || null
  const activeDetails = activeId ? details : null

  useEffect(() => {
    if (!activeId) return
    let cancelled = false
    api
      .get(`/workspaces/${activeId}`)
      .then((res) => {
        if (!cancelled) {
          setDetails(res.data.workspace)
          setDetailsLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDetails(null)
          setDetailsLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [activeId])

  const tabs = [
    { id: 'mine', label: `My Workspaces (${mine.length})`, icon: User },
    { id: 'shared', label: `Shared with Me (${shared.length})`, icon: Users },
    { id: 'all', label: `All Workspaces (${workspaces.length})`, icon: LayoutGrid },
  ]

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left List Column */}
      <div className="xl:col-span-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-heading text-3xl sm:text-[2.2rem] font-bold text-[#222222] leading-tight">
              Workspaces
            </h1>
            <p className="mt-1 text-sm text-[#555550]">
              Organize your boards, team and projects in workspaces.
            </p>
          </div>

          <button
            type="button"
            data-tour="ws-create-btn"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1F4D3A] px-4 py-2.5 text-sm font-semibold text-[#FAF8F4] hover:bg-[#16382A] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Workspace</span>
          </button>
        </div>

        {/* Underline Filter Tabs */}
        <div
          data-tour="ws-tabs"
          className="flex items-center gap-5 border-b border-[#E8E6E0] overflow-x-auto"
        >
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = filterTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setFilterTab(id)
                  setPage(1)
                }}
                className={`relative pb-3 inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'text-[#1F4D3A]'
                    : 'text-[#5A5A54] hover:text-[#1F4D3A]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#1F4D3A] rounded-t-full" />
                )}
              </button>
            )
          })}
        </div>

        {/* Workspace Cards */}
        <div data-tour="ws-list-panel">
        {loading ? (
          <div className="rounded-xl border border-[#E8E6E0] bg-white p-8 text-center text-sm text-[#555550]">
            Loading workspaces...
          </div>
        ) : list.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D8D5CE] bg-white p-10 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-xl bg-[#E5EFE2] text-[#1F4D3A] flex items-center justify-center">
              <Folder className="w-6 h-6" />
            </div>
            <p className="font-heading text-lg font-bold text-[#222222]">
              No workspaces here yet
            </p>
            <p className="text-sm text-[#555550] max-w-sm mx-auto">
              Create your first workspace to organize boards and invite your
              team.
            </p>
            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1F4D3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#16382A] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Workspace</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {pagedList.map((ws) => {
              const color =
                workspaceColorStyles[ws.color] || workspaceColorStyles.sage
              const isSelected = ws.id === activeId
              return (
                <div
                  key={ws.id}
                  onClick={() => setSelectedId(ws.id)}
                  className={`rounded-xl border bg-white p-4 sm:p-5 flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#1F4D3A] bg-[#F8FBF6]'
                      : 'border-[#E8E6E0] hover:border-[#1F4D3A]/45'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${color.bg} ${color.text}`}
                    >
                      <Folder className="w-6 h-6" strokeWidth={1.8} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-heading text-[18px] font-bold text-[#222222] truncate">
                        {ws.name}
                      </p>
                      <p className="mt-0.5 text-[13.5px] text-[#555550] truncate">
                        {ws.description || 'No description added yet.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 shrink-0">
                    <div className="hidden sm:flex flex-col gap-1 text-xs text-[#4F4F49] font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#1F4D3A]" />
                        {ws.member_count}{' '}
                        {ws.member_count === 1 ? 'member' : 'members'}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Monitor className="w-3.5 h-3.5 text-[#1F4D3A]" />
                        {ws.board_count}{' '}
                        {ws.board_count === 1 ? 'board' : 'boards'}
                      </span>
                    </div>

                    {ws.is_owner && (
                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onOpenEdit(ws)}
                          title="Edit workspace"
                          className="p-1.5 rounded-md text-[#555550] hover:bg-[#ECEAE4] hover:text-[#1F4D3A] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenDelete(ws)}
                          title="Delete workspace"
                          className="p-1.5 rounded-md text-[#555550] hover:bg-[#F4DDD3] hover:text-[#B5563A] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
            <Pagination
              page={safePage}
              totalPages={totalPages}
              total={list.length}
              limit={WS_PAGE_SIZE}
              label="workspaces"
              onPageChange={setPage}
            />
          </div>
        )}
        </div>
      </div>

      {/* Right Preview Panel */}
      <div data-tour="ws-preview-panel" className="xl:col-span-5">
        {detailsLoading ? (
          <div className="rounded-2xl border border-[#E8E6E0] bg-white p-8 text-center text-sm text-[#555550]">
            Loading workspace details...
          </div>
        ) : !activeDetails ? (
          <div className="rounded-2xl border border-[#E8E6E0] bg-white p-8 text-center text-sm text-[#6B6B65]">
            Select a workspace to view its details.
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E8E6E0] bg-white p-6 space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    (
                      workspaceColorStyles[activeDetails.color] ||
                      workspaceColorStyles.sage
                    ).bg
                  } ${
                    (
                      workspaceColorStyles[activeDetails.color] ||
                      workspaceColorStyles.sage
                    ).text
                  }`}
                >
                  <Folder className="w-6 h-6" strokeWidth={1.8} />
                </div>
                <div className="min-w-0">
                  <h2 className="font-heading text-xl font-bold text-[#222222] truncate">
                    {activeDetails.name}
                  </h2>
                  <p className="mt-1 text-sm text-[#555550] leading-snug">
                    {activeDetails.description || 'No description added yet.'}
                  </p>
                </div>
              </div>
            </div>

            {/* 3 Mini Stats */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#E8E6E0] bg-[#FAF8F4] p-3">
                <Monitor className="w-4 h-4 text-[#1F4D3A] mb-1.5" />
                <p className="font-heading text-lg font-bold text-[#222222] leading-none">
                  {activeDetails.board_count}
                </p>
                <p className="text-[11px] text-[#6B6B65] mt-1">Boards</p>
              </div>
              <div className="rounded-xl border border-[#E8E6E0] bg-[#FAF8F4] p-3">
                <Users className="w-4 h-4 text-[#1F4D3A] mb-1.5" />
                <p className="font-heading text-lg font-bold text-[#222222] leading-none">
                  {activeDetails.member_count}
                </p>
                <p className="text-[11px] text-[#6B6B65] mt-1">Members</p>
              </div>
              <div className="rounded-xl border border-[#E8E6E0] bg-[#FAF8F4] p-3">
                <Calendar className="w-4 h-4 text-[#1F4D3A] mb-1.5" />
                <p className="text-xs font-bold text-[#222222] leading-tight">
                  {formatDate(activeDetails.created_at)}
                </p>
                <p className="text-[11px] text-[#6B6B65] mt-1">Created</p>
              </div>
            </div>

            {/* Team Members */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-heading text-base font-bold text-[#222222]">
                  Team Members
                </h3>
                <span className="text-xs font-medium text-[#6B6B65]">
                  Owner: {activeDetails.owner?.first_name}{' '}
                  {activeDetails.owner?.last_name}
                </span>
              </div>

              <div className="divide-y divide-[#F0EEE9]">
                {activeDetails.members.map((m) => {
                  const initials = `${m.first_name?.[0] || ''}${m.last_name?.[0] || ''}`.toUpperCase()
                  return (
                    <div
                      key={m.id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-full bg-[#1F4D3A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {initials}
                        </span>
                        <div className="min-w-0 leading-tight">
                          <p className="text-[13.5px] font-semibold text-[#222222] truncate">
                            {m.first_name} {m.last_name}
                          </p>
                          <p className="text-[11.5px] text-[#6B6B65] truncate">
                            {m.email}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize shrink-0 ${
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

            {/* Open Full Workspace Page */}
            <div className="pt-2 border-t border-[#E8E6E0] flex items-center justify-between gap-3">
              <span className="text-xs text-[#6B6B65]">
                {activeDetails.board_count}{' '}
                {activeDetails.board_count === 1 ? 'board' : 'boards'} &bull;{' '}
                {activeDetails.member_count}{' '}
                {activeDetails.member_count === 1 ? 'member' : 'members'}
              </span>
              <button
                type="button"
                onClick={() => navigate(`/workspaces/${activeDetails.id}`)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4D3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16382A] cursor-pointer shrink-0"
              >
                <span>Open Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <PageTour tutorialId="workspaces" steps={WORKSPACES_TOUR_STEPS} />
    </div>
  )
}

export default WorkspacesView
