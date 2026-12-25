function BoardThumbnail({ type = 'architecture' }) {
  if (type === 'architecture') {
    return (
      <div className="h-28 w-full rounded-lg bg-[#F7F9F5] border border-[#E8E6E0] flex items-center justify-center p-3">
        <svg viewBox="0 0 180 86" fill="none" className="w-full h-full">
          {/* Center lines */}
          <path
            d="M90 22V64M46 43H134M46 43V43M90 43H90"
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
      <div className="h-28 w-full rounded-lg bg-[#FAF9F5] border border-[#E8E6E0] relative overflow-hidden">
        <div className="absolute left-6 top-4 -rotate-6 w-10 h-10 bg-[#FBEBA4] border border-[#EBD788] shadow-xs" />
        <div className="absolute left-1/2 -translate-x-1/2 top-2.5 rotate-3 w-10 h-10 bg-[#F4DDD3] border border-[#E5C5B7] shadow-xs" />
        <div className="absolute right-6 top-5 -rotate-3 w-10 h-10 bg-[#CEE8AE] border border-[#B3D38D] shadow-xs" />
        <div className="absolute left-1/2 -translate-x-1/2 bottom-3 -rotate-2 w-10 h-9 bg-[#FBEBA4] border border-[#EBD788] shadow-xs" />
        <svg
          viewBox="0 0 24 20"
          fill="none"
          className="absolute right-3 top-2 w-5 h-4 text-[#B5563A]"
          aria-hidden="true"
        >
          <path d="M5 14L7 4M11 14L17 5M16 16L22 12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </div>
    )
  }

  if (type === 'wireframe') {
    return (
      <div className="h-28 w-full rounded-lg bg-[#F7F9F5] border border-[#E8E6E0] flex items-center justify-center p-3">
        <svg viewBox="0 0 180 86" fill="none" className="w-full h-full">
          <rect x="8" y="4" width="164" height="78" rx="6" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="1.2" />
          <line x1="8" y1="18" x2="172" y2="18" stroke="#1F4D3A" strokeWidth="1.2" />
          <circle cx="18" cy="11" r="2" fill="#1F4D3A" fillOpacity="0.6" />
          <circle cx="26" cy="11" r="2" fill="#1F4D3A" fillOpacity="0.6" />
          <circle cx="34" cy="11" r="2" fill="#1F4D3A" fillOpacity="0.6" />
          <rect x="18" y="28" width="76" height="44" rx="3" fill="#EEF4EC" stroke="#1F4D3A" strokeWidth="1" />
          <path d="M18 28L56 54L94 28" stroke="#1F4D3A" strokeWidth="1" strokeOpacity="0.65" />
          <rect x="104" y="28" width="58" height="22" rx="3" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="1" />
          <line x1="112" y1="36" x2="152" y2="36" stroke="#1F4D3A" strokeWidth="1.3" strokeOpacity="0.5" />
          <line x1="112" y1="43" x2="142" y2="43" stroke="#1F4D3A" strokeWidth="1.3" strokeOpacity="0.35" />
          <rect x="104" y="56" width="58" height="16" rx="3" fill="#DCE9D9" stroke="#1F4D3A" strokeWidth="1" />
        </svg>
      </div>
    )
  }

  return (
    <div className="h-28 w-full rounded-lg bg-[#FAF8F4] border border-[#E8E6E0] flex items-center justify-center p-3">
      <svg viewBox="0 0 180 86" fill="none" className="w-full h-full">
        {/* Connectors */}
        <path
          d="M66 43H104M104 43V20H118M104 43V66H118"
          stroke="#B5563A"
          strokeWidth="1.4"
          strokeOpacity="0.7"
        />
        {/* Cylinder */}
        <rect x="14" y="20" width="52" height="46" rx="6" fill="#F4DDD3" stroke="#B5563A" strokeWidth="1.2" />
        <ellipse cx="40" cy="24" rx="26" ry="7" fill="#FAF0EB" stroke="#B5563A" strokeWidth="1.2" />
        <path d="M14 40C14 44 25.6 47 40 47C54.4 47 66 44 66 40" stroke="#B5563A" strokeWidth="1.1" />
        {/* Right tables */}
        <rect x="118" y="8" width="48" height="24" rx="4" fill="#EFECE5" stroke="#6E5C3E" strokeWidth="1.2" />
        <line x1="118" y1="16" x2="166" y2="16" stroke="#6E5C3E" strokeWidth="1" strokeOpacity="0.6" />
        <rect x="118" y="54" width="48" height="24" rx="4" fill="#EFECE5" stroke="#6E5C3E" strokeWidth="1.2" />
        <line x1="118" y1="62" x2="166" y2="62" stroke="#6E5C3E" strokeWidth="1" strokeOpacity="0.6" />
      </svg>
    </div>
  )
}

export default BoardThumbnail
