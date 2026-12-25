import {
  ArrowUpRight,
  ChevronDown,
  Database,
  FileText,
  Layers,
  Maximize2,
  Minus,
  Monitor,
  MoreHorizontal,
  MousePointer2,
  Plus,
  Server,
  Sparkles,
  Square,
  StickyNote,
  Type,
  UserPlus,
  UserRound,
  Workflow,
} from 'lucide-react'

const toolbarItems = [
  { icon: MousePointer2, label: 'Select', active: true },
  { icon: Square, label: 'Shape' },
  { icon: Type, label: 'Text' },
  { icon: StickyNote, label: 'Sticky note' },
  { icon: ArrowUpRight, label: 'Connector' },
  { icon: Square, label: 'Frame' },
  { icon: MoreHorizontal, label: 'More' },
]

const aiActions = [
  { icon: Layers, label: 'Cluster Notes' },
  { icon: Workflow, label: 'Text to Diagram' },
  { icon: FileText, label: 'Summarize Board' },
]

function HeroPreview() {
  return (
    <div className="relative w-full pt-6 pb-10 lg:pr-4">
      {/* Subtle Terracotta Burst Top Right */}
      <svg
        viewBox="0 0 60 60"
        fill="none"
        className="hidden sm:block absolute -top-2 -right-3 w-12 h-12 text-[#B5563A]"
        aria-hidden="true"
      >
        <path
          d="M12 24L18 8M22 30L39 14M28 38L49 34"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Whiteboard Window */}
      <div className="relative rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] shadow-[0_12px_36px_rgba(34,34,34,0.08)] overflow-visible">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-white border-b border-[#E8E6E0] rounded-t-xl">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/images/mirro-logo.png"
              alt="Mirro"
              className="h-5 w-auto object-contain mix-blend-multiply shrink-0"
            />
            <span className="h-4 w-px bg-[#E8E6E0] shrink-0" />
            <button
              type="button"
              className="flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-[#222222] truncate"
            >
              <span className="truncate">System Design – URL Shortener</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#6B6B65] shrink-0" />
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Collaborators */}
            <div className="hidden sm:flex items-center -space-x-1.5">
              <span className="w-6 h-6 rounded-full bg-[#B5563A] text-white text-[11px] font-semibold flex items-center justify-center ring-2 ring-white">
                A
              </span>
              <span className="w-6 h-6 rounded-full bg-[#6E5C3E] text-white text-[11px] font-semibold flex items-center justify-center ring-2 ring-white">
                R
              </span>
              <span className="w-6 h-6 rounded-full bg-[#1F4D3A] text-white text-[11px] font-semibold flex items-center justify-center ring-2 ring-white">
                P
              </span>
            </div>
            <span className="hidden sm:inline text-[11px] font-semibold text-[#555550] mr-1">
              +7
            </span>

            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1F4D3A] px-3 py-1.5 text-xs font-medium text-[#FAF8F4]"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          </div>
        </div>

        {/* Canvas Area */}
        <div className="canvas-grid relative h-[340px] sm:h-[360px] rounded-b-xl overflow-visible">
          {/* Left Floating Toolbar */}
          <div className="absolute left-3 top-3 z-10 flex flex-col gap-1 rounded-lg border border-[#E8E6E0] bg-white p-1 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
            {toolbarItems.map(({ icon: Icon, label, active }) => (
              <div
                key={label}
                title={label}
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-md flex items-center justify-center ${
                  active
                    ? 'bg-[#1F4D3A] text-white'
                    : 'text-[#3A3A36] hover:bg-[#FAF8F4]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.8} />
              </div>
            ))}
          </div>

          {/* Main Sticky Note (Top Left) */}
          <div className="absolute left-14 sm:left-16 top-6 -rotate-3 w-32 sm:w-36 bg-[#FBEBA4] px-3 py-3 text-center shadow-[0_3px_8px_rgba(34,34,34,0.08)] border border-[#EBD788]">
            <p className="text-[11px] sm:text-xs font-semibold leading-snug text-[#222222]">
              URL Shortener
              <br />
              Architecture
            </p>
          </div>

          {/* Diagram Layer */}
          <div className="absolute left-14 sm:left-16 right-4 sm:right-[156px] top-[118px] h-[120px]">
            {/* SVG Connectors */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 420 120"
              fill="none"
              preserveAspectRatio="none"
            >
              <defs>
                <marker
                  id="arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path
                    d="M1 1L9 5L1 9"
                    stroke="#4B5550"
                    strokeWidth="1.6"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </marker>
              </defs>
              {/* User -> Frontend */}
              <path
                d="M66 56 H86"
                stroke="#4B5550"
                strokeWidth="1.3"
                markerEnd="url(#arrow)"
              />
              {/* Frontend -> API */}
              <path
                d="M180 56 H200"
                stroke="#4B5550"
                strokeWidth="1.3"
                markerEnd="url(#arrow)"
              />
              {/* API -> Database */}
              <path
                d="M294 56 H308 V24 H322"
                stroke="#4B5550"
                strokeWidth="1.3"
                markerEnd="url(#arrow)"
              />
              {/* API -> Cache */}
              <path
                d="M294 56 H308 V88 H322"
                stroke="#4B5550"
                strokeWidth="1.3"
                markerEnd="url(#arrow)"
              />
            </svg>

            {/* User Node */}
            <div className="absolute left-0 top-[34px] w-[15%] min-w-[54px] h-[44px] rounded-md border border-[#5B655F] bg-white px-2 flex items-center justify-center gap-1">
              <UserRound className="w-3.5 h-3.5 text-[#1F4D3A] shrink-0" />
              <span className="text-[10px] font-medium text-[#222222]">User</span>
            </div>

            {/* Frontend Node */}
            <div className="absolute left-[21%] top-[34px] w-[22%] min-w-[78px] h-[44px] rounded-md border border-[#5B655F] bg-white px-2 flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5 text-[#1F4D3A] shrink-0" />
              <div className="leading-tight">
                <p className="text-[10px] font-semibold text-[#222222]">Frontend</p>
                <p className="text-[8.5px] text-[#666660]">(Next.js)</p>
              </div>
            </div>

            {/* API Service Node */}
            <div className="absolute left-[48%] top-[34px] w-[22%] min-w-[78px] h-[44px] rounded-md border border-[#5B655F] bg-white px-2 flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-[#1F4D3A] shrink-0" />
              <div className="leading-tight">
                <p className="text-[10px] font-semibold text-[#222222]">API Service</p>
                <p className="text-[8.5px] text-[#666660]">(Node.js)</p>
              </div>
            </div>

            {/* Database Node */}
            <div className="absolute left-[77%] top-[2px] w-[23%] min-w-[82px] h-[44px] rounded-md border border-[#5B655F] bg-white px-2 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#1F4D3A] shrink-0" />
              <div className="leading-tight">
                <p className="text-[10px] font-semibold text-[#222222]">Database</p>
                <p className="text-[8.5px] text-[#666660]">(PostgreSQL)</p>
              </div>
            </div>

            {/* Cache Node */}
            <div className="absolute left-[77%] top-[66px] w-[23%] min-w-[82px] h-[44px] rounded-md border border-[#5B655F] bg-white px-2 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#1F4D3A] shrink-0" />
              <div className="leading-tight">
                <p className="text-[10px] font-semibold text-[#222222]">Cache</p>
                <p className="text-[8.5px] text-[#666660]">(Redis)</p>
              </div>
            </div>
          </div>

          {/* Bottom Sticky Notes */}
          <div className="absolute left-14 sm:left-20 bottom-6 flex items-end gap-3 sm:gap-4">
            <div className="-rotate-2 w-18 sm:w-20 h-16 sm:h-18 bg-[#FBEBA4] border border-[#EBD788] shadow-[0_3px_8px_rgba(34,34,34,0.08)] flex items-center justify-center p-2 text-center">
              <span className="text-[10px] sm:text-[11px] font-semibold leading-tight text-[#222222]">
                Add
                <br />
                analytics
              </span>
            </div>
            <div className="rotate-1 w-18 sm:w-20 h-16 sm:h-18 bg-[#FBEBA4] border border-[#EBD788] shadow-[0_3px_8px_rgba(34,34,34,0.08)] flex items-center justify-center p-2 text-center">
              <span className="text-[10px] sm:text-[11px] font-semibold leading-tight text-[#222222]">
                Rate
                <br />
                limiting
              </span>
            </div>
            <div className="-rotate-2 w-18 sm:w-20 h-16 sm:h-18 bg-[#FBEBA4] border border-[#EBD788] shadow-[0_3px_8px_rgba(34,34,34,0.08)] flex items-center justify-center p-2 text-center">
              <span className="text-[10px] sm:text-[11px] font-semibold leading-tight text-[#222222]">
                Link
                <br />
                expiry
              </span>
            </div>
          </div>

          {/* Floating AI Facilitator Panel */}
          <div className="hidden sm:block absolute -right-4 top-12 z-20 w-[164px] rounded-xl border border-[#E8E6E0] bg-white p-3.5 shadow-[0_10px_28px_rgba(34,34,34,0.08)]">
            <div className="flex items-center gap-1.5 pb-2.5 mb-2.5 border-b border-[#E8E6E0]">
              <Sparkles className="w-3.5 h-3.5 text-[#B5563A]" />
              <span className="text-xs font-semibold text-[#222222]">
                AI Facilitator
              </span>
            </div>

            <div className="space-y-2.5">
              {aiActions.map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-2 text-[11.5px] font-medium text-[#333330]"
                >
                  <Icon className="w-3.5 h-3.5 text-[#1F4D3A] shrink-0" />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom-Right Zoom Pill */}
          <div className="absolute right-3 bottom-3 z-10 flex items-center gap-2 rounded-lg border border-[#E8E6E0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#333330] shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
            <Minus className="w-3 h-3 text-[#6B6B65]" />
            <span>100%</span>
            <Plus className="w-3 h-3 text-[#6B6B65]" />
            <span className="h-3.5 w-px bg-[#E8E6E0]" />
            <Maximize2 className="w-3 h-3 text-[#6B6B65]" />
          </div>
        </div>
      </div>

      {/* Curved Forest Green Loop Arrow */}
      <svg
        viewBox="0 0 110 80"
        fill="none"
        className="hidden sm:block absolute left-14 -bottom-6 w-20 h-14 text-[#1F4D3A]"
        aria-hidden="true"
      >
        <path
          d="M10 68C48 70 60 40 48 34C38 29 36 52 58 46C74 42 86 24 94 12"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M84 15L94 11L96 22"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}

export default HeroPreview
