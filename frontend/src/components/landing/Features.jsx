import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  CloudOff,
  Frame,
  History,
  Infinity as InfinityIcon,
  Maximize2,
  MessageCircle,
  Minus,
  MoreHorizontal,
  MousePointer2,
  Plus,
  Redo2,
  Rocket,
  Square,
  StickyNote,
  Type,
  Undo2,
  UserPlus,
  Users,
} from 'lucide-react'

const featuresList = [
  {
    id: 'realtime',
    icon: Users,
    title: 'Real-time collaboration',
    description: 'Work together on the same board and see changes instantly.',
  },
  {
    id: 'canvas',
    icon: InfinityIcon,
    title: 'Infinite whiteboard',
    description: 'A limitless canvas to brainstorm, plan and design freely.',
  },
  {
    id: 'offline',
    icon: CloudOff,
    title: 'Offline editing',
    description:
      'Keep working without internet. Your changes sync automatically.',
  },
  {
    id: 'history',
    icon: History,
    title: 'Version history',
    description: 'Go back to earlier versions and restore with one click.',
  },
  {
    id: 'comments',
    icon: MessageCircle,
    title: 'Comments & notifications',
    description:
      'Discuss ideas with comments, mention teammates, and stay updated.',
  },
]

const roadmapTools = [
  { icon: MousePointer2, label: 'Select', active: true },
  { icon: Square, label: 'Rectangle' },
  { icon: Type, label: 'Text' },
  { icon: StickyNote, label: 'Sticky note' },
  { icon: ArrowUpRight, label: 'Connector' },
  { icon: Frame, label: 'Frame' },
  { icon: MoreHorizontal, label: 'More' },
]

const bottomPills = [
  'Collaborate in real time',
  'Work anytime, anywhere',
  'Keep your team in sync',
]

function FeaturesPreview() {
  return (
    <div className="relative pt-4 pb-2">
      {/* Soft sage background accent blobs */}
      <div
        className="hidden sm:block absolute -left-8 -top-4 w-48 h-48 rounded-full bg-[#DCE9D9]/70 pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="hidden sm:block absolute -right-4 bottom-12 w-36 h-36 rounded-full bg-[#DCE9D9]/60 pointer-events-none"
        aria-hidden="true"
      />

      {/* Terracotta burst accent */}
      <svg
        viewBox="0 0 60 60"
        fill="none"
        className="hidden sm:block absolute -top-2 right-2 w-10 h-10 text-[#B5563A]"
        aria-hidden="true"
      >
        <path
          d="M12 24L18 8M22 30L39 14M28 38L49 34"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Preview Window */}
      <div className="relative rounded-xl border border-[#DFDDD6] bg-white shadow-[0_12px_36px_rgba(34,34,34,0.07)] overflow-hidden">
        {/* Window Top Bar */}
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
              <span className="truncate">Product Roadmap</span>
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
        <div className="canvas-grid relative h-[320px] sm:h-[360px]">
          {/* Left Toolbar */}
          <div className="absolute left-3 top-4 z-10 flex flex-col gap-1 rounded-lg border border-[#E8E6E0] bg-white p-1 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
            {roadmapTools.map(({ icon: Icon, label, active }) => (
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

          {/* Connecting Arrows */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 600 360"
            fill="none"
            preserveAspectRatio="none"
          >
            <defs>
              <marker
                id="roadmap-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path
                  d="M1 1L9 5L1 9"
                  stroke="#3A3A36"
                  strokeWidth="1.6"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </marker>
            </defs>
            {/* Q1 Planning -> Build v1 */}
            <path
              d="M138 152 Q145 190 198 192"
              stroke="#3A3A36"
              strokeWidth="1.5"
              markerEnd="url(#roadmap-arrow)"
            />
            {/* Build v1 -> Design */}
            <path
              d="M300 156 Q312 110 344 108"
              stroke="#3A3A36"
              strokeWidth="1.5"
              markerEnd="url(#roadmap-arrow)"
            />
            {/* Build v1 -> Review */}
            <path
              d="M346 196 Q395 228 418 192 Q430 170 462 170"
              stroke="#3A3A36"
              strokeWidth="1.5"
              markerEnd="url(#roadmap-arrow)"
            />
          </svg>

          {/* Q1 Planning Sticky */}
          <div className="absolute left-14 sm:left-[72px] top-12 -rotate-2 w-24 sm:w-28 h-24 sm:h-28 bg-[#FBEBA4] border border-[#EBD788] shadow-[0_3px_10px_rgba(34,34,34,0.08)] flex items-center justify-center p-2 text-center">
            <span className="text-xs sm:text-[13px] font-semibold leading-tight text-[#222222]">
              Q1
              <br />
              Planning
            </span>
          </div>

          {/* Features Sticky */}
          <div className="absolute left-[38%] top-8 -rotate-1 px-4 py-2.5 bg-[#DCE9D9] border border-[#C3D8BF] shadow-[0_3px_8px_rgba(34,34,34,0.06)]">
            <span className="text-xs font-semibold text-[#222222]">Features</span>
          </div>

          {/* Design Sticky (Warm Cream/Sand — no purple) */}
          <div className="absolute left-[58%] top-12 rotate-1 w-24 sm:w-26 py-5 bg-[#EFECE5] border border-[#DFDBD0] shadow-[0_3px_8px_rgba(34,34,34,0.06)] text-center">
            <span className="text-xs sm:text-[13px] font-semibold text-[#222222]">
              Design
            </span>
          </div>

          {/* Build v1 Selected Node */}
          <div className="absolute left-[33%] top-[44%] w-[150px] sm:w-[168px] rounded-md border-[1.5px] border-[#1F4D3A] bg-[#ECF5EA] px-4 py-3.5 shadow-[0_4px_12px_rgba(31,77,58,0.08)]">
            {/* Selection handles */}
            <span className="absolute -left-1.5 -top-1.5 w-2.5 h-2.5 bg-white border border-[#1F4D3A] rounded-[2px]" />
            <span className="absolute -right-1.5 -top-1.5 w-2.5 h-2.5 bg-white border border-[#1F4D3A] rounded-[2px]" />
            <span className="absolute -left-1.5 -bottom-1.5 w-2.5 h-2.5 bg-white border border-[#1F4D3A] rounded-[2px]" />
            <span className="absolute -right-1.5 -bottom-1.5 w-2.5 h-2.5 bg-white border border-[#1F4D3A] rounded-[2px]" />

            <div className="flex items-center justify-center gap-2">
              <Rocket className="w-4 h-4 text-[#1F4D3A] shrink-0" />
              <span className="text-sm sm:text-[15px] font-semibold text-[#222222]">
                Build v1
              </span>
            </div>
          </div>

          {/* Launch Sticky */}
          <div className="absolute left-[56%] bottom-16 -rotate-1 w-24 sm:w-26 py-5 bg-[#DCE9D9] border border-[#C3D8BF] shadow-[0_3px_8px_rgba(34,34,34,0.06)] text-center">
            <span className="text-xs sm:text-[13px] font-semibold text-[#222222]">
              Launch
            </span>
          </div>

          {/* Review Sticky */}
          <div className="hidden sm:flex absolute right-6 top-[38%] rotate-2 w-24 h-20 bg-[#F4DDD3] border border-[#E5C5B7] shadow-[0_3px_8px_rgba(34,34,34,0.07)] items-center justify-center">
            <span className="text-xs font-semibold text-[#222222]">Review</span>
          </div>

          {/* Live Cursor: Aditya */}
          <div className="absolute left-[22%] bottom-14 flex items-start gap-1">
            <MousePointer2
              className="w-4 h-4 text-[#1F4D3A] fill-[#1F4D3A] -rotate-12 shrink-0"
              strokeWidth={1.5}
            />
            <span className="mt-3 rounded bg-[#1F4D3A] px-2 py-0.5 text-[10px] font-semibold text-white">
              Aditya
            </span>
          </div>

          {/* Live Cursor: Priya */}
          <div className="hidden sm:flex absolute right-10 bottom-12 items-start gap-1">
            <MousePointer2
              className="w-4 h-4 text-[#B5563A] fill-[#B5563A] -rotate-12 shrink-0"
              strokeWidth={1.5}
            />
            <span className="mt-3 rounded bg-[#B5563A] px-2 py-0.5 text-[10px] font-semibold text-white">
              Priya
            </span>
          </div>

          {/* Bottom-Right Controls */}
          <div className="absolute right-3 bottom-3 flex items-center gap-2 rounded-lg border border-[#E8E6E0] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#333330] shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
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

      {/* Bottom Pill Badges */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {bottomPills.map((text) => (
          <div
            key={text}
            className="inline-flex items-center gap-2 rounded-full border border-[#E8E6E0] bg-[#F3F1EC] px-3.5 py-1.5 text-[13px] font-medium text-[#222222]"
          >
            <span className="w-4 h-4 rounded-full bg-[#1F4D3A] text-white flex items-center justify-center shrink-0">
              <Check className="w-2.5 h-2.5" strokeWidth={3} />
            </span>
            <span>{text}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function Features() {
  const [activeId, setActiveId] = useState('realtime')

  return (
    <section
      id="features"
      className="relative bg-[#FAF8F4] border-t border-[#E8E6E0]/70 overflow-hidden"
    >
      {/* Subtle forest green corner accent */}
      <div
        className="hidden lg:block absolute -bottom-16 -right-12 w-72 h-32 rounded-[100%] bg-[#1F4D3A] -rotate-12 pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-10 lg:py-12">
        {/* Header Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start mb-8 lg:mb-9">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-xs font-bold tracking-[0.14em] uppercase text-[#B5563A]">
                Features
              </span>
              <span className="h-[1.5px] w-10 bg-[#B5563A]/60" />
            </div>

            <h2 className="font-heading text-[2.25rem] sm:text-[2.85rem] lg:text-[3.35rem] font-bold leading-[1.08] tracking-[-0.02em] text-[#222222]">
              A complete workspace
              <br />
              for <span className="text-[#1F4D3A]">teamwork</span> and{' '}
              <span className="relative inline-block">
                ideas.
                <svg
                  viewBox="0 0 220 18"
                  fill="none"
                  preserveAspectRatio="none"
                  className="absolute left-0 -bottom-2 w-full h-3.5 text-[#B5563A]"
                  aria-hidden="true"
                >
                  <path
                    d="M3 13C55 5 140 3 217 8"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>
          </div>

          <div className="lg:col-span-5 lg:pt-8 lg:pl-8 lg:border-l lg:border-[#E8E6E0]">
            <p className="text-[17px] leading-[1.6] text-[#3F3F3A] max-w-md">
              Create, collaborate, and stay aligned with powerful features built
              for modern teams.
            </p>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-12 xl:gap-16 items-center">
          {/* Left: Product Roadmap Preview */}
          <div className="lg:col-span-7">
            <FeaturesPreview />
          </div>

          {/* Right: Feature List */}
          <div className="lg:col-span-5 divide-y divide-[#E8E6E0]">
            {featuresList.map(({ id, icon: Icon, title, description }) => {
              const isActive = activeId === id
              return (
                <button
                  key={id}
                  type="button"
                  onMouseEnter={() => setActiveId(id)}
                  onClick={() => setActiveId(id)}
                  className="group w-full text-left py-5 first:pt-2 flex items-center justify-between gap-4 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-[#DCE9D9] text-[#1F4D3A]'
                          : 'bg-[#DCE9D9]/65 text-[#1F4D3A] group-hover:bg-[#DCE9D9]'
                      }`}
                    >
                      <Icon className="w-5 h-5" strokeWidth={1.8} />
                    </div>
                    <div>
                      <h3 className="font-body text-[18px] font-bold text-[#222222] leading-snug">
                        {title}
                      </h3>
                      <p className="mt-1 text-[14.5px] leading-[1.5] text-[#4F4F49]">
                        {description}
                      </p>
                    </div>
                  </div>

                  <ArrowRight
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isActive
                        ? 'text-[#1F4D3A] translate-x-1'
                        : 'text-[#6B6B65] group-hover:text-[#1F4D3A] group-hover:translate-x-1'
                    }`}
                  />
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

export default Features
