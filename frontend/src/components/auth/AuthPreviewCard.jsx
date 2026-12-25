import {
  ChevronDown,
  Frame,
  MoreHorizontal,
  MousePointer2,
  Sparkles,
  Square,
  StickyNote,
  Type,
  UserPlus,
} from 'lucide-react'

const tools = [MousePointer2, Square, Type, StickyNote, Frame, MoreHorizontal]

function AuthPreviewCard({ title = 'Product Design' }) {
  return (
    <div className="rounded-xl border border-[#DFDDD6] bg-white shadow-[0_10px_28px_rgba(34,34,34,0.06)] overflow-hidden w-full max-w-[620px]">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[#E8E6E0] bg-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/images/mirro-logo.png"
            alt="Mirro"
            className="h-4 w-auto object-contain mix-blend-multiply shrink-0"
          />
          <span className="h-4 w-px bg-[#E8E6E0]" />
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#222222] truncate">
            {title}
            <ChevronDown className="w-3.5 h-3.5 text-[#6B6B65]" />
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center -space-x-1.5">
            <span className="w-5 h-5 rounded-full bg-[#1F4D3A] text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
              A
            </span>
            <span className="w-5 h-5 rounded-full bg-[#B5563A] text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
              P
            </span>
            <span className="w-5 h-5 rounded-full bg-[#6E5C3E] text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
              R
            </span>
          </div>
          <span className="hidden sm:inline text-[10px] font-semibold text-[#555550]">
            +4
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-[#1F4D3A] px-2.5 py-1 text-[11px] font-medium text-[#FAF8F4]">
            <UserPlus className="w-3 h-3" />
            Share
          </span>
        </div>
      </div>

      {/* Canvas */}
      <div className="canvas-grid relative h-[180px] sm:h-[190px]">
        {/* Toolbar */}
        <div className="absolute left-3 top-3 flex flex-col gap-1 rounded-lg border border-[#E8E6E0] bg-white p-1 shadow-sm">
          {tools.map((Icon, idx) => (
            <div
              key={idx}
              className={`w-6 h-6 rounded flex items-center justify-center ${
                idx === 0 ? 'bg-[#1F4D3A] text-white' : 'text-[#4A4A46]'
              }`}
            >
              <Icon className="w-3 h-3" strokeWidth={1.8} />
            </div>
          ))}
        </div>

        {/* Sticky Notes */}
        <div className="absolute left-16 top-7 -rotate-3 bg-[#FBEBA4] border border-[#EBD788] px-4 py-2.5 text-xs font-semibold text-[#222222] shadow-sm">
          Ideas
        </div>

        <div className="absolute right-12 top-6 rotate-2 bg-[#EFECE5] border border-[#DFDBD0] px-4 py-2.5 text-xs font-semibold text-[#222222] shadow-sm">
          Design
        </div>

        {/* AI Pill */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-full border border-[#C3D8BF] bg-[#DCE9D9] px-4 py-2 text-xs font-bold text-[#1F4D3A] shadow-sm">
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI Facilitator</span>
        </div>

        <div className="absolute left-28 bottom-5 -rotate-1 bg-[#CEE8AE] border border-[#B3D38D] px-4 py-2 text-xs font-semibold text-[#222222] shadow-sm">
          Build
        </div>

        <div className="absolute right-8 bottom-7 rotate-2 bg-[#F4DDD3] border border-[#E5C5B7] px-4 py-2 text-xs font-semibold text-[#222222] shadow-sm">
          Review
        </div>

        {/* Live Cursors */}
        <div className="absolute left-14 bottom-6 flex items-start gap-0.5">
          <MousePointer2
            className="w-3.5 h-3.5 text-[#1F4D3A] fill-[#1F4D3A] -rotate-12"
            strokeWidth={1.5}
          />
          <span className="mt-2.5 rounded bg-[#1F4D3A] px-1.5 py-0.5 text-[9.5px] font-semibold text-white">
            Aditya
          </span>
        </div>

        <div className="hidden sm:flex absolute right-4 bottom-2 items-start gap-0.5">
          <MousePointer2
            className="w-3.5 h-3.5 text-[#B5563A] fill-[#B5563A] -rotate-12"
            strokeWidth={1.5}
          />
          <span className="mt-2.5 rounded bg-[#B5563A] px-1.5 py-0.5 text-[9.5px] font-semibold text-white">
            Priya
          </span>
        </div>
      </div>
    </div>
  )
}

export default AuthPreviewCard
