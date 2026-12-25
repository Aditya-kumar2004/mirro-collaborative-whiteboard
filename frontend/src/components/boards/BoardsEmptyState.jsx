import { Plus } from 'lucide-react'

function BoardsEmptyState({ onCreate, hasWorkspace = true }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D2CFC6] bg-white px-6 py-12 text-center">
      {/* Custom Mirro Whiteboard Illustration */}
      <svg
        viewBox="0 0 280 180"
        fill="none"
        className="mx-auto w-64 h-auto mb-5 select-none"
        aria-hidden="true"
      >
        <circle cx="140" cy="92" r="76" fill="#EEF3EC" />
        {/* Terracotta burst */}
        <path
          d="M214 38L222 22M226 46L242 36M230 60L248 56"
          stroke="#B5563A"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Digital whiteboard frame */}
        <rect
          x="44"
          y="36"
          width="192"
          height="112"
          rx="12"
          fill="#FFFFFF"
          stroke="#1F4D3A"
          strokeWidth="2.5"
        />
        {/* Top bar */}
        <line x1="44" y1="56" x2="236" y2="56" stroke="#E8E6E0" strokeWidth="2" />
        <circle cx="60" cy="46" r="3" fill="#B5563A" />
        <circle cx="71" cy="46" r="3" fill="#E5CF74" />
        <circle cx="82" cy="46" r="3" fill="#1F4D3A" />
        {/* Sticky notes */}
        <rect x="64" y="72" width="42" height="36" rx="3" fill="#FBEBA4" stroke="#E5CF74" strokeWidth="1.5" transform="rotate(-4 85 90)" />
        <rect x="118" y="70" width="44" height="36" rx="3" fill="#DCE9D9" stroke="#B6CBB2" strokeWidth="1.5" transform="rotate(3 140 88)" />
        <rect x="174" y="76" width="42" height="36" rx="3" fill="#F4DDD3" stroke="#E2BFB0" strokeWidth="1.5" transform="rotate(-2 195 94)" />
        {/* Connector */}
        <path
          d="M108 92 Q114 92 117 90 M162 88 Q168 88 172 91"
          stroke="#1F4D3A"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeDasharray="3 3"
        />
        {/* Bottom note lines */}
        <rect x="92" y="122" width="96" height="8" rx="4" fill="#EFECE5" />
        {/* Small leaves */}
        <path d="M30 148C18 134 18 114 26 102C34 114 36 134 30 148Z" fill="#DCE9D9" />
        <path d="M250 148C262 134 262 114 254 102C246 114 244 134 250 148Z" fill="#DCE9D9" />
        <line x1="20" y1="148" x2="260" y2="148" stroke="#1F4D3A" strokeWidth="1.6" strokeOpacity="0.35" />
      </svg>

      <h3 className="font-heading text-2xl font-bold text-[#222222]">
        No boards yet.
      </h3>
      <p className="mt-2 text-[15px] text-[#555550] max-w-md mx-auto">
        No boards yet. Start turning your ideas into something real.
      </p>

      <button
        type="button"
        onClick={onCreate}
        disabled={!hasWorkspace}
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#1F4D3A] px-6 py-3 text-sm font-semibold text-[#FAF8F4] hover:bg-[#16382A] transition-colors cursor-pointer disabled:opacity-60"
      >
        <Plus className="w-4 h-4" />
        <span>
          {hasWorkspace
            ? 'Create Your First Board'
            : 'Create a Workspace First'}
        </span>
      </button>
    </div>
  )
}

export default BoardsEmptyState
