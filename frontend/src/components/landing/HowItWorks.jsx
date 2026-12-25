import {
  ArrowRight,
  ChevronDown,
  Frame,
  Layers,
  Mail,
  MoreHorizontal,
  MousePointer2,
  Sparkles,
  Square,
  StickyNote,
  Type,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react'

const miniTools = [MousePointer2, Square, Type, StickyNote, Frame, MoreHorizontal]

const benefits = [
  {
    icon: Zap,
    title: 'Quick setup',
    description: 'Be up and running in minutes.',
  },
  {
    icon: Users,
    title: 'Built for teams',
    description: 'Collaborate in real time.',
  },
  {
    icon: Sparkles,
    title: 'AI-powered',
    description: 'Turn ideas into actionable plans.',
  },
  {
    icon: Layers,
    title: 'All in one place',
    description: 'Boards, notes, diagrams and more.',
  },
]

function MiniWindow({ title, burst = false, children }) {
  return (
    <div className="relative pt-3">
      {/* Soft sage background blob */}
      <div
        className="hidden sm:block absolute -left-3 top-6 w-20 h-32 rounded-full bg-[#DCE9D9]/75 pointer-events-none"
        aria-hidden="true"
      />

      {burst && (
        <svg
          viewBox="0 0 40 30"
          fill="none"
          className="hidden sm:block absolute -top-2 right-1 w-8 h-6 text-[#B5563A]"
          aria-hidden="true"
        >
          <path
            d="M8 22L10 6M19 21L26 7M29 24L37 16"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      )}

      <div className="relative rounded-xl border border-[#DFDDD6] bg-white shadow-[0_10px_28px_rgba(34,34,34,0.06)] overflow-hidden">
        {/* Top bar */}
        <div className="flex items-center gap-2.5 px-3.5 py-2 border-b border-[#E8E6E0] bg-white">
          <img
            src="/images/mirro-logo.png"
            alt="Mirro"
            className="h-4 w-auto object-contain mix-blend-multiply shrink-0"
          />
          <span className="h-3.5 w-px bg-[#E8E6E0] shrink-0" />
          <span className="text-[11.5px] font-medium text-[#222222] truncate">
            {title}
          </span>
        </div>

        {/* Body */}
        <div className="flex min-h-[168px]">
          {/* Tiny left toolbar */}
          <div className="w-9 border-r border-[#E8E6E0]/80 bg-[#FAF9F6] py-2 flex flex-col items-center gap-1.5 shrink-0">
            {miniTools.map((Icon, idx) => (
              <div
                key={idx}
                className={`w-6 h-6 rounded flex items-center justify-center ${
                  idx === 0
                    ? 'bg-[#1F4D3A] text-white'
                    : 'text-[#4A4A46]'
                }`}
              >
                <Icon className="w-3 h-3" strokeWidth={1.8} />
              </div>
            ))}
          </div>

          <div className="flex-1 p-3.5 relative">{children}</div>
        </div>
      </div>
    </div>
  )
}

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="bg-[#FAF8F4] border-t border-[#E8E6E0]/80"
    >
      <div className="w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-10 lg:py-12">
        {/* Header Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start mb-8 lg:mb-9">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-xs font-bold tracking-[0.14em] uppercase text-[#B5563A]">
                How It Works
              </span>
              <span className="h-[1.5px] w-10 bg-[#B5563A]/60" />
            </div>

            <h2 className="font-heading text-[2.25rem] sm:text-[2.85rem] lg:text-[3.35rem] font-bold leading-[1.08] tracking-[-0.02em] text-[#222222]">
              Get started in{' '}
              <span className="italic font-bold text-[#1F4D3A]">
                three simple steps.
              </span>
            </h2>
          </div>

          <div className="lg:col-span-5 lg:pt-8 lg:pl-8 lg:border-l lg:border-[#E8E6E0]">
            <p className="text-[16.5px] leading-[1.6] text-[#3F3F3A] max-w-md">
              Set up your workspace, bring your team together, and turn ideas
              into results with AI.
            </p>
          </div>
        </div>

        {/* 3 Steps Row */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr_auto_1fr] gap-8 lg:gap-4 items-start">
          {/* Step 1 */}
          <div>
            <MiniWindow title="New Workspace">
              <div className="h-full flex flex-col justify-center gap-3">
                <p className="text-[13px] font-bold text-[#222222]">
                  Create Workspace
                </p>
                <div className="flex items-center gap-2 rounded-md border border-[#DFDDD6] bg-[#FAF9F6] px-2.5 py-2 text-[11.5px] text-[#3F3F3A]">
                  <Mail className="w-3.5 h-3.5 text-[#6B6B65] shrink-0" />
                  <span>Product Design</span>
                </div>
                <div className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1F4D3A] px-3 py-2 text-[11.5px] font-semibold text-[#FAF8F4]">
                  <span>Create Workspace</span>
                  <ArrowRight className="w-3 h-3" />
                </div>
              </div>
            </MiniWindow>

            <div className="mt-5 flex items-start gap-3.5">
              <span className="w-9 h-9 rounded-full bg-[#DCE9D9] text-[#1F4D3A] font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <div>
                <h3 className="font-heading text-[20px] font-bold text-[#222222]">
                  Create a workspace.
                </h3>
                <p className="mt-1 text-[14px] leading-[1.55] text-[#4F4F49]">
                  Set up a board for your project, team or idea in seconds.
                </p>
              </div>
            </div>
          </div>

          {/* Arrow 1 -> 2 */}
          <div className="hidden lg:flex items-center justify-center h-[196px] px-1">
            <ArrowRight className="w-5 h-5 text-[#1F4D3A]" strokeWidth={2} />
          </div>

          {/* Step 2 */}
          <div>
            <MiniWindow title="Invite Members" burst>
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 rounded-md border border-[#DFDDD6] bg-[#FAF9F6] px-2.5 py-1.5 text-[11px] text-[#6B6B65]">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>Enter email addresses</span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-full bg-[#B5563A] text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                      P
                    </span>
                    <span className="font-medium text-[#222222] truncate">
                      Priya Sharma
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded border border-[#E8E6E0] px-1.5 py-0.5 text-[10px] text-[#3F3F3A]">
                    Editor <ChevronDown className="w-2.5 h-2.5" />
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-full bg-[#1F4D3A] text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                      R
                    </span>
                    <span className="font-medium text-[#222222] truncate">
                      Rahul Verma
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded border border-[#E8E6E0] px-1.5 py-0.5 text-[10px] text-[#3F3F3A]">
                    Viewer <ChevronDown className="w-2.5 h-2.5" />
                  </span>
                </div>

                <div className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1F4D3A] px-3 py-1.5 text-[11.5px] font-semibold text-[#FAF8F4]">
                  <UserPlus className="w-3 h-3" />
                  <span>Send Invites</span>
                </div>
              </div>
            </MiniWindow>

            <div className="mt-5 flex items-start gap-3.5">
              <span className="w-9 h-9 rounded-full bg-[#DCE9D9] text-[#1F4D3A] font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <div>
                <h3 className="font-heading text-[20px] font-bold text-[#222222]">
                  Invite your team.
                </h3>
                <p className="mt-1 text-[14px] leading-[1.55] text-[#4F4F49]">
                  Add teammates, set their access, and start working together.
                </p>
              </div>
            </div>
          </div>

          {/* Arrow 2 -> 3 */}
          <div className="hidden lg:flex items-center justify-center h-[196px] px-1">
            <ArrowRight className="w-5 h-5 text-[#1F4D3A]" strokeWidth={2} />
          </div>

          {/* Step 3 */}
          <div>
            <MiniWindow title="Project Brainstorm" burst>
              <div className="canvas-grid absolute inset-0 p-3">
                {/* Ideas Sticky */}
                <div className="absolute left-3 top-3 -rotate-3 bg-[#FBEBA4] border border-[#EBD788] px-2.5 py-1.5 text-[10px] font-semibold text-[#222222] shadow-sm">
                  Ideas
                </div>

                {/* Design Sticky (Warm sand) */}
                <div className="absolute right-3 top-3 rotate-2 bg-[#EFECE5] border border-[#DFDBD0] px-2.5 py-1.5 text-[10px] font-semibold text-[#222222] shadow-sm">
                  Design
                </div>

                {/* Central AI Pill */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full border border-[#C3D8BF] bg-[#DCE9D9] px-3 py-1.5 text-[10.5px] font-bold text-[#1F4D3A] shadow-sm whitespace-nowrap">
                  <Sparkles className="w-3 h-3" />
                  <span>AI Facilitator</span>
                </div>

                {/* Build Sticky */}
                <div className="absolute left-10 bottom-3 rotate-1 bg-[#CEE8AE] border border-[#B3D38D] px-2.5 py-1.5 text-[10px] font-semibold text-[#222222] shadow-sm">
                  Build
                </div>

                {/* Review Sticky */}
                <div className="absolute right-3 bottom-3 -rotate-2 bg-[#F4DDD3] border border-[#E5C5B7] px-2.5 py-1.5 text-[10px] font-semibold text-[#222222] shadow-sm">
                  Review
                </div>

                {/* Live cursor */}
                <MousePointer2
                  className="absolute left-3 bottom-5 w-4 h-4 text-[#1F4D3A] fill-[#1F4D3A] -rotate-12"
                  strokeWidth={1.5}
                />
              </div>
            </MiniWindow>

            <div className="mt-5 flex items-start gap-3.5">
              <span className="w-9 h-9 rounded-full bg-[#DCE9D9] text-[#1F4D3A] font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <div>
                <h3 className="font-heading text-[20px] font-bold text-[#222222]">
                  Collaborate and let AI help.
                </h3>
                <p className="mt-1 text-[14px] leading-[1.55] text-[#4F4F49]">
                  Brainstorm, organize ideas, create diagrams, and get clear
                  summaries with AI.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 4 Benefits Row */}
        <div className="mt-9 pt-7 border-t border-[#E8E6E0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {benefits.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex items-start gap-3.5">
              <Icon
                className="w-6 h-6 text-[#1F4D3A] shrink-0 mt-0.5"
                strokeWidth={1.7}
              />
              <div>
                <h4 className="font-body text-[15px] font-bold text-[#222222]">
                  {title}
                </h4>
                <p className="mt-0.5 text-[13.5px] text-[#555550]">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default HowItWorks
