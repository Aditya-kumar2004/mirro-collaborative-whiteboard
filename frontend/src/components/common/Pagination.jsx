import { ChevronLeft, ChevronRight } from 'lucide-react'

function Pagination({
  page,
  totalPages,
  total,
  limit,
  label = 'items',
  onPageChange,
}) {
  if (!total || totalPages <= 1) return null

  const start = (page - 1) * limit + 1
  const end = Math.min(page * limit, total)

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1
  )

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 px-1">
      <p className="text-xs text-[#6B6B65]">
        Showing{' '}
        <strong className="text-[#222222]">
          {start}–{end}
        </strong>{' '}
        of <strong className="text-[#222222]">{total}</strong> {label}
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D8D5CE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#222222] hover:border-[#1F4D3A] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Prev</span>
        </button>

        {pages.map((p, idx) => (
          <span key={p} className="inline-flex items-center gap-1.5">
            {idx > 0 && pages[idx - 1] !== p - 1 && (
              <span className="px-1 text-xs text-[#7A7A72]">…</span>
            )}
            <button
              type="button"
              onClick={() => onPageChange(p)}
              className={`min-w-[30px] h-7 rounded-lg px-2 text-xs font-semibold border transition-colors cursor-pointer ${
                p === page
                  ? 'border-[#1F4D3A] bg-[#1F4D3A] text-white'
                  : 'border-[#D8D5CE] bg-white text-[#222222] hover:border-[#1F4D3A]'
              }`}
            >
              {p}
            </button>
          </span>
        ))}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D8D5CE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#222222] hover:border-[#1F4D3A] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}

export default Pagination
