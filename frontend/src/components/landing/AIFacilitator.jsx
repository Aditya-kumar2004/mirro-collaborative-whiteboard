import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  FileText,
  Frame,
  Layers,
  Maximize2,
  Minus,
  MoreHorizontal,
  MousePointer2,
  Network,
  Plus,
  Redo2,
  Sparkles,
  Square,
  StickyNote,
  Type,
  Undo2,
  UserPlus,
} from 'lucide-react'

const toolbarItems = [
  { icon: MousePointer2, label: 'Select', active: true },
  { icon: Square, label: 'Rectangle' },
  { icon: Type, label: 'Text' },
  { icon: StickyNote, label: 'Sticky note' },
  { icon: ArrowUpRight, label: 'Connector' },
  { icon: Frame, label: 'Frame' },
  { icon: MoreHorizontal, label: 'More' },
]

const aiTabs = [
  {
    id: 'cluster',
    icon: Layers,
    label: 'Cluster sticky notes',
  },
  {
    id: 'diagram',
    icon: Network,
    label: 'Text to diagram',
  },
  {
    id: 'summary',
    icon: FileText,
    label: 'Summarize board',
  },
]

const bottomFeatures = [
  {
    id: 'cluster',
    icon: Layers,
    title: 'Smart clustering',
    description:
      'Automatically group related sticky notes into clear, labeled themes.',
  },
  {
    id: 'diagram',
    icon: Network,
    title: 'Text-to-diagram',
    description:
      'Turn a simple prompt into an editable diagram with shapes and connectors.',
  },
  {
    id: 'summary',
    icon: FileText,
    title: 'Board summarization',
    description:
      'Get a concise summary of the board with key decisions and action items.',
  },
]

function MiniNote({ bg, border }) {
  return (
    <div
      className="h-11 sm:h-12 rounded-[3px] border p-2 flex flex-col justify-center gap-1.5 shadow-[0_2px_4px_rgba(34,34,34,0.05)]"
      style={{ backgroundColor: bg, borderColor: border }}
    >
      <span className="block h-[2px] w-full rounded bg-[#222222]/35" />
      <span className="block h-[2px] w-3/4 rounded bg-[#222222]/30" />
      <span className="block h-[2px] w-1/2 rounded bg-[#222222]/25" />
    </div>
  )
}

function ClusterView() {
  return (
    <div className="relative h-full p-4 pl-14 sm:pl-16 pr-4 sm:pr-[196px] pt-7 grid grid-cols-2 gap-3.5 sm:gap-4 content-start">
      {/* Frame 1: Accessibility */}
      <div className="relative rounded-lg border border-[#B9C98E] bg-[#F7FAEF]/80 p-2.5 pt-4">
        <span className="absolute -top-2.5 left-2.5 rounded-full bg-[#D9E8B2] px-2.5 py-0.5 text-[10px] font-semibold text-[#222222]">
          Accessibility
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          <MiniNote bg="#FBEBA4" border="#EBD788" />
          <MiniNote bg="#FBEBA4" border="#EBD788" />
          <MiniNote bg="#FBEBA4" border="#EBD788" />
        </div>
      </div>

      {/* Frame 2: User Experience */}
      <div className="relative rounded-lg border border-[#B7CEE0] bg-[#F0F6FB]/80 p-2.5 pt-4">
        <span className="absolute -top-2.5 left-2.5 rounded-full bg-[#D3E5F3] px-2.5 py-0.5 text-[10px] font-semibold text-[#222222]">
          User Experience
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          <MiniNote bg="#B7D9F7" border="#98C3E8" />
          <MiniNote bg="#B7D9F7" border="#98C3E8" />
          <MiniNote bg="#B7D9F7" border="#98C3E8" />
        </div>
        {/* Terracotta burst */}
        <svg
          viewBox="0 0 40 30"
          fill="none"
          className="hidden sm:block absolute -top-6 right-5 w-8 h-6 text-[#B5563A]"
          aria-hidden="true"
        >
          <path
            d="M8 22L10 6M19 21L26 7M29 24L37 16"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Frame 3: Product */}
      <div className="relative rounded-lg border border-[#DFB9A8] bg-[#FCF3EE]/80 p-2.5 pt-4 mt-2">
        <span className="absolute -top-2.5 left-2.5 rounded-full bg-[#F3D8CB] px-2.5 py-0.5 text-[10px] font-semibold text-[#222222]">
          Product
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          <MiniNote bg="#F7C7A8" border="#E7AE8B" />
          <MiniNote bg="#F7C7A8" border="#E7AE8B" />
          <MiniNote bg="#F7C7A8" border="#E7AE8B" />
        </div>
      </div>

      {/* Frame 4: Research */}
      <div className="relative rounded-lg border border-[#BBD6A8] bg-[#F2F8EE]/80 p-2.5 pt-4 mt-2">
        <span className="absolute -top-2.5 left-2.5 rounded-full bg-[#DCE9D9] px-2.5 py-0.5 text-[10px] font-semibold text-[#222222]">
          Research
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          <MiniNote bg="#CEE8AE" border="#B3D38D" />
          <MiniNote bg="#CEE8AE" border="#B3D38D" />
          <MiniNote bg="#CEE8AE" border="#B3D38D" />
        </div>
      </div>

      {/* Live Cursors */}
      <div className="hidden sm:flex absolute left-14 bottom-24 items-start gap-0.5">
        <MousePointer2
          className="w-3.5 h-3.5 text-[#1F4D3A] fill-[#1F4D3A] -rotate-12"
          strokeWidth={1.5}
        />
        <span className="mt-2.5 rounded bg-[#1F4D3A] px-2 py-0.5 text-[10px] font-semibold text-white">
          Aditya
        </span>
      </div>

      <div className="hidden sm:flex absolute left-[52%] top-[40%] items-start gap-0.5">
        <MousePointer2
          className="w-3.5 h-3.5 text-[#B5563A] fill-[#B5563A] -rotate-12"
          strokeWidth={1.5}
        />
        <span className="mt-2.5 rounded bg-[#B5563A] px-2 py-0.5 text-[10px] font-semibold text-white">
          Priya
        </span>
      </div>

      <div className="hidden sm:flex absolute left-[48%] bottom-10 items-start gap-0.5">
        <MousePointer2
          className="w-3.5 h-3.5 text-[#1F4D3A] fill-[#1F4D3A] -rotate-12"
          strokeWidth={1.5}
        />
        <span className="mt-2.5 rounded bg-[#1F4D3A] px-2 py-0.5 text-[10px] font-semibold text-white">
          Rahul
        </span>
      </div>
    </div>
  )
}

function DiagramView() {
  return (
    <div className="h-full p-5 pl-14 sm:pl-16 pr-4 sm:pr-[196px] flex flex-col justify-center gap-4">
      <div className="rounded-lg border border-[#E8E6E0] bg-white px-3.5 py-2.5 text-xs text-[#3F3F3A] shadow-sm">
        <span className="font-semibold text-[#1F4D3A]">Prompt:</span> “Create a
        user onboarding flow with email OTP verification.”
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 bg-white/70 border border-[#E8E6E0] rounded-lg p-4">
        <div className="rounded-md border border-[#1F4D3A] bg-[#DCE9D9] px-3 py-2 text-[11px] font-semibold text-[#222222]">
          Sign Up
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-[#555550] shrink-0" />
        <div className="rounded-md border border-[#5B655F] bg-white px-3 py-2 text-[11px] font-semibold text-[#222222]">
          Send OTP
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-[#555550] shrink-0" />
        <div className="rounded-md border border-[#5B655F] bg-white px-3 py-2 text-[11px] font-semibold text-[#222222]">
          Verify Email
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-[#555550] shrink-0" />
        <div className="rounded-md border border-[#B5563A] bg-[#F4DDD3] px-3 py-2 text-[11px] font-semibold text-[#222222]">
          Dashboard
        </div>
      </div>

      <p className="text-[11px] text-[#555550]">
        Generated as editable shapes and connectors inside the live board.
      </p>
    </div>
  )
}

function SummaryView() {
  return (
    <div className="h-full p-5 pl-14 sm:pl-16 pr-4 sm:pr-[196px] flex flex-col justify-center">
      <div className="rounded-lg border border-[#E8E6E0] bg-white p-4 shadow-sm space-y-3">
        <div className="flex items-center gap-2 border-b border-[#E8E6E0] pb-2">
          <Sparkles className="w-3.5 h-3.5 text-[#B5563A]" />
          <span className="text-xs font-bold text-[#222222]">
            Board Summary — Research Session
          </span>
        </div>

        <div className="space-y-1.5 text-[11.5px] text-[#3F3F3A]">
          <p className="font-semibold text-[#1F4D3A]">Key Themes</p>
          <p>Accessibility fixes, simplified onboarding, and mobile speed.</p>
        </div>

        <div className="space-y-1.5 text-[11.5px] text-[#3F3F3A]">
          <p className="font-semibold text-[#1F4D3A]">Action Items</p>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#1F4D3A] shrink-0" />
            <span>Audit keyboard navigation on board toolbar</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#1F4D3A] shrink-0" />
            <span>Ship clustered sticky note export this sprint</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function AIFacilitator() {
  const [activeTab, setActiveTab] = useState('cluster')

  return (
    <section
      id="ai-facilitator"
      className="bg-[#FAF8F4] border-t border-[#E8E6E0]/80"
    >
      <div className="w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-10 lg:py-12">
        {/* Top Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 xl:gap-14 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-5">
            <div className="flex items-center gap-3 mb-4">
              <span className="h-[2px] w-8 bg-[#B5563A]" />
              <span className="text-xs font-bold tracking-[0.14em] uppercase text-[#B5563A]">
                Meet Your AI Facilitator
              </span>
            </div>

            <h2 className="font-heading text-[2.4rem] sm:text-[3rem] lg:text-[3.5rem] font-bold leading-[1.06] tracking-[-0.02em] text-[#222222]">
              From scattered
              <br />
              ideas to
              <br />
              <span className="relative inline-block italic font-bold text-[#1F4D3A]">
                clear direction.
                <svg
                  viewBox="0 0 360 18"
                  fill="none"
                  preserveAspectRatio="none"
                  className="absolute left-0 -bottom-2.5 w-full h-3.5 text-[#B5563A]"
                  aria-hidden="true"
                >
                  <path
                    d="M3 12C95 4 235 3 357 9"
                    stroke="currentColor"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>

            <p className="mt-7 text-[16.5px] sm:text-[17.5px] leading-[1.6] text-[#3F3F3A] max-w-[440px]">
              Mirro AI helps teams organize sticky notes, turn prompts into
              editable diagrams, and summarize board discussions into action
              items.
            </p>

            {/* Buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Link
                to="/register"
                className="inline-flex items-center gap-2.5 rounded-md bg-[#1F4D3A] px-6 py-3.5 text-[15px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#16382A]"
              >
                <span>Try AI on your board</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <a
                href="#how-it-works"
                className="text-[15px] font-semibold text-[#222222] underline underline-offset-4 decoration-[#222222]/50 hover:text-[#1F4D3A] hover:decoration-[#1F4D3A] transition-colors"
              >
                Explore how it works
              </a>
            </div>
          </div>

          {/* Right Interactive Preview */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-[#DFDDD6] bg-white shadow-[0_12px_36px_rgba(34,34,34,0.07)] overflow-hidden">
              {/* Top Bar */}
              <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-white border-b border-[#E8E6E0]">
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
                    <span className="truncate">Research session</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#6B6B65] shrink-0" />
                  </button>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="hidden sm:flex items-center -space-x-1.5">
                    <span className="w-6 h-6 rounded-full bg-[#1F4D3A] text-white text-[10px] font-semibold flex items-center justify-center ring-2 ring-white">
                      A
                    </span>
                    <span className="w-6 h-6 rounded-full bg-[#B5563A] text-white text-[10px] font-semibold flex items-center justify-center ring-2 ring-white">
                      P
                    </span>
                    <span className="w-6 h-6 rounded-full bg-[#6E5C3E] text-white text-[10px] font-semibold flex items-center justify-center ring-2 ring-white">
                      R
                    </span>
                  </div>
                  <span className="hidden sm:inline text-[11px] font-semibold text-[#555550] mr-1">
                    +4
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

              {/* Canvas Body */}
              <div className="canvas-grid relative h-[340px] sm:h-[360px]">
                {/* Left Toolbar */}
                <div className="absolute left-3 top-4 z-10 flex flex-col gap-1 rounded-lg border border-[#E8E6E0] bg-white p-1 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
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

                {/* Active AI View */}
                {activeTab === 'cluster' && <ClusterView />}
                {activeTab === 'diagram' && <DiagramView />}
                {activeTab === 'summary' && <SummaryView />}

                {/* Right Floating AI Facilitator Panel */}
                <div className="hidden sm:block absolute right-3 top-14 z-20 w-[176px] rounded-xl border border-[#E8E6E0] bg-white p-3 shadow-[0_10px_28px_rgba(34,34,34,0.08)]">
                  <div className="flex items-center gap-1.5 pb-2.5 mb-2 border-b border-[#E8E6E0]">
                    <Sparkles className="w-3.5 h-3.5 text-[#B5563A]" />
                    <span className="text-xs font-bold text-[#222222]">
                      AI Facilitator
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {aiTabs.map(({ id, icon: Icon, label }) => {
                      const isActive = activeTab === id
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setActiveTab(id)}
                          className={`w-full flex items-center gap-2 rounded-md px-2.5 py-2 text-left text-[11.5px] font-medium transition-colors ${
                            isActive
                              ? 'bg-[#DCE9D9] text-[#1F4D3A]'
                              : 'text-[#333330] hover:bg-[#FAF8F4]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Bottom-Right Controls */}
                <div className="absolute right-3 bottom-3 z-10 flex items-center gap-2 rounded-lg border border-[#E8E6E0] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#333330] shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
                  <Undo2 className="w-3.5 h-3.5 text-[#555550]" />
                  <Redo2 className="w-3.5 h-3.5 text-[#555550]" />
                  <span className="h-3.5 w-px bg-[#E8E6E0]" />
                  <Minus className="w-3 h-3 text-[#6B6B65]" />
                  <span>100%</span>
                  <Plus className="w-3 h-3 text-[#6B6B65]" />
                  <span className="h-3.5 w-px bg-[#E8E6E0]" />
                  <Maximize2 className="w-3 h-3 text-[#6B6B65]" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 3-Column AI Capabilities Row */}
        <div className="mt-9 pt-7 border-t border-[#E8E6E0] grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          {bottomFeatures.map(({ id, icon: Icon, title, description }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className="group text-left flex items-start gap-5 transition-colors"
            >
              <div className="pt-1 pr-5 border-r border-[#E8E6E0] shrink-0">
                <Icon
                  className={`w-9 h-9 transition-colors ${
                    activeTab === id
                      ? 'text-[#1F4D3A]'
                      : 'text-[#1F4D3A]/85 group-hover:text-[#1F4D3A]'
                  }`}
                  strokeWidth={1.6}
                />
              </div>
              <div>
                <h3 className="font-heading text-[20px] font-bold text-[#222222] leading-snug">
                  {title}
                </h3>
                <p className="mt-1.5 text-[14.5px] leading-[1.55] text-[#4F4F49]">
                  {description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

export default AIFacilitator
