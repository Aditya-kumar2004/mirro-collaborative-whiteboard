function BoardThumbnail({ type = 'blank', compact = false }) {
  const heightClass = compact ? 'h-16' : 'h-28'

  if (type === 'blank') {
    return (
      <div
        className={`${heightClass} w-full rounded-lg canvas-grid border border-[#E8E6E0] flex items-center justify-center`}
      >
        <span className="text-[11px] font-medium text-[#7B7B74]">
          Blank canvas
        </span>
      </div>
    )
  }

  if (type === 'planning') {
    return (
      <div
        className={`${heightClass} w-full rounded-lg bg-[#F4F7F2] border border-[#E8E6E0] flex items-center justify-center p-2.5`}
      >
        <svg viewBox="0 0 180 86" fill="none" className="w-full h-full">
          <rect x="6" y="8" width="52" height="70" rx="4" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="1.1" strokeOpacity="0.6" />
          <line x1="6" y1="22" x2="58" y2="22" stroke="#1F4D3A" strokeWidth="1.1" strokeOpacity="0.4" />
          <rect x="13" y="29" width="38" height="12" rx="2" fill="#DCE9D9" />
          <rect x="13" y="46" width="38" height="12" rx="2" fill="#EFECE5" />

          <rect x="64" y="8" width="52" height="70" rx="4" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="1.1" strokeOpacity="0.6" />
          <line x1="64" y1="22" x2="116" y2="22" stroke="#1F4D3A" strokeWidth="1.1" strokeOpacity="0.4" />
          <rect x="71" y="29" width="38" height="12" rx="2" fill="#FBEBA4" />
          <rect x="71" y="46" width="38" height="12" rx="2" fill="#DCE9D9" />

          <rect x="122" y="8" width="52" height="70" rx="4" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="1.1" strokeOpacity="0.6" />
          <line x1="122" y1="22" x2="174" y2="22" stroke="#1F4D3A" strokeWidth="1.1" strokeOpacity="0.4" />
          <rect x="129" y="29" width="38" height="12" rx="2" fill="#CEE8AE" />
        </svg>
      </div>
    )
  }

  if (type === 'architecture') {
    return (
      <div
        className={`${heightClass} w-full rounded-lg bg-[#F7F9F5] border border-[#E8E6E0] flex items-center justify-center p-2.5`}
      >
        <svg viewBox="0 0 180 86" fill="none" className="w-full h-full">
          <path
            d="M90 22V64M46 43H134"
            stroke="#1F4D3A"
            strokeWidth="1.4"
            strokeOpacity="0.6"
          />
          <rect x="66" y="4" width="48" height="18" rx="4" fill="#E6EFE3" stroke="#1F4D3A" strokeWidth="1.2" />
          <rect x="8" y="34" width="42" height="18" rx="4" fill="#E6EFE3" stroke="#1F4D3A" strokeWidth="1.2" />
          <rect x="130" y="34" width="42" height="18" rx="4" fill="#E6EFE3" stroke="#1F4D3A" strokeWidth="1.2" />
          <rect x="66" y="64" width="48" height="18" rx="4" fill="#E6EFE3" stroke="#1F4D3A" strokeWidth="1.2" />
        </svg>
      </div>
    )
  }

  if (type === 'brainstorm') {
    return (
      <div
        className={`${heightClass} w-full rounded-lg bg-[#FAF9F5] border border-[#E8E6E0] relative overflow-hidden`}
      >
        <div className="absolute left-5 top-3 -rotate-6 w-9 h-9 bg-[#FBEBA4] border border-[#EBD788]" />
        <div className="absolute left-1/2 -translate-x-1/2 top-2 rotate-3 w-9 h-9 bg-[#F4DDD3] border border-[#E5C5B7]" />
        <div className="absolute right-5 top-4 -rotate-3 w-9 h-9 bg-[#CEE8AE] border border-[#B3D38D]" />
        {!compact && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-3 -rotate-2 w-9 h-8 bg-[#FBEBA4] border border-[#EBD788]" />
        )}
      </div>
    )
  }

  if (type === 'wireframe') {
    return (
      <div
        className={`${heightClass} w-full rounded-lg bg-[#F7F9F5] border border-[#E8E6E0] flex items-center justify-center p-2.5`}
      >
        <svg viewBox="0 0 180 86" fill="none" className="w-full h-full">
          <rect x="8" y="4" width="164" height="78" rx="6" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="1.2" />
          <line x1="8" y1="18" x2="172" y2="18" stroke="#1F4D3A" strokeWidth="1.2" />
          <rect x="18" y="28" width="76" height="44" rx="3" fill="#EEF4EC" stroke="#1F4D3A" strokeWidth="1" />
          <path d="M18 28L56 54L94 28" stroke="#1F4D3A" strokeWidth="1" strokeOpacity="0.65" />
          <rect x="104" y="28" width="58" height="22" rx="3" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="1" />
          <rect x="104" y="56" width="58" height="16" rx="3" fill="#DCE9D9" stroke="#1F4D3A" strokeWidth="1" />
        </svg>
      </div>
    )
  }

  return (
    <div
      className={`${heightClass} w-full rounded-lg bg-[#FAF8F4] border border-[#E8E6E0] flex items-center justify-center p-2.5`}
    >
      <svg viewBox="0 0 180 86" fill="none" className="w-full h-full">
        <path
          d="M66 43H104M104 43V20H118M104 43V66H118"
          stroke="#B5563A"
          strokeWidth="1.4"
          strokeOpacity="0.7"
        />
        <rect x="14" y="20" width="52" height="46" rx="6" fill="#F4DDD3" stroke="#B5563A" strokeWidth="1.2" />
        <ellipse cx="40" cy="24" rx="26" ry="7" fill="#FAF0EB" stroke="#B5563A" strokeWidth="1.2" />
        <path d="M14 40C14 44 25.6 47 40 47C54.4 47 66 44 66 40" stroke="#B5563A" strokeWidth="1.1" />
        <rect x="118" y="8" width="48" height="24" rx="4" fill="#EFECE5" stroke="#6E5C3E" strokeWidth="1.2" />
        <rect x="118" y="54" width="48" height="24" rx="4" fill="#EFECE5" stroke="#6E5C3E" strokeWidth="1.2" />
      </svg>
    </div>
  )
}

export default BoardThumbnail
