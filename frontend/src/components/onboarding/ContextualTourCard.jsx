import { useEffect, useLayoutEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react'

function ContextualTourCard({
  steps,
  stepIndex,
  onStepChange,
  onSkip,
  onFinish,
}) {
  const safeIndex = Math.max(0, Math.min(stepIndex, steps.length - 1))
  const current = steps[safeIndex]
  const isFirst = safeIndex === 0
  const isLast = safeIndex === steps.length - 1
  const [pos, setPos] = useState({
    top: 80,
    left: 24,
    arrowSide: 'top',
    targetRect: null,
  })

  useLayoutEffect(() => {
    const computePosition = () => {
      const el = current?.target
        ? document.querySelector(`[data-tour="${current.target}"]`)
        : null
      if (!el) {
        setPos({
          top: Math.max(80, window.innerHeight / 2 - 90),
          left: Math.max(16, window.innerWidth / 2 - 155),
          arrowSide: 'none',
          targetRect: null,
        })
        return
      }

      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      const rect = el.getBoundingClientRect()
      const cardW = Math.min(310, window.innerWidth - 32)
      const cardH = 190
      const gap = 14

      let top = rect.bottom + gap
      let left = rect.left + rect.width / 2 - cardW / 2
      let arrowSide = 'top'

      if (top + cardH > window.innerHeight - 16 && rect.top - cardH - gap > 16) {
        top = rect.top - cardH - gap
        arrowSide = 'bottom'
      } else if (rect.width < 280 && rect.right + cardW + gap < window.innerWidth - 16) {
        top = Math.max(16, Math.min(rect.top, window.innerHeight - cardH - 16))
        left = rect.right + gap
        arrowSide = 'left'
      }

      left = Math.max(16, Math.min(left, window.innerWidth - cardW - 16))
      top = Math.max(16, Math.min(top, window.innerHeight - cardH - 16))

      setPos({ top, left, arrowSide, targetRect: rect })
    }

    computePosition()
    window.addEventListener('resize', computePosition)
    window.addEventListener('scroll', computePosition, true)
    return () => {
      window.removeEventListener('resize', computePosition)
      window.removeEventListener('scroll', computePosition, true)
    }
  }, [current])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onSkip()
      } else if (e.key === 'ArrowRight') {
        if (isLast) onFinish()
        else onStepChange(safeIndex + 1)
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        onStepChange(safeIndex - 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [safeIndex, isFirst, isLast, onSkip, onFinish, onStepChange])

  if (!current) return null

  return (
    <>
      {/* Subtle highlight ring around the active target */}
      {pos.targetRect && (
        <div
          className="pointer-events-none fixed z-[74] rounded-xl ring-2 ring-[#1F4D3A] shadow-[0_0_0_4px_rgba(31,77,58,0.16)] transition-all duration-200"
          style={{
            top: pos.targetRect.top - 4,
            left: pos.targetRect.left - 4,
            width: pos.targetRect.width + 8,
            height: pos.targetRect.height + 8,
          }}
        />
      )}

      {/* Compact contextual popover card */}
      <div
        role="dialog"
        aria-live="polite"
        style={{ top: pos.top, left: pos.left }}
        className="fixed z-[75] w-[calc(100vw-32px)] max-w-[310px] rounded-2xl border border-[#CFE0CC] bg-[#FAF8F4] p-4 shadow-[0_14px_38px_rgba(31,77,58,0.2)] space-y-3 transition-all duration-200"
      >
        {/* Pointer arrow */}
        {pos.arrowSide === 'top' && (
          <span className="absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 border-l border-t border-[#CFE0CC] bg-[#FAF8F4]" />
        )}
        {pos.arrowSide === 'bottom' && (
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 border-r border-b border-[#CFE0CC] bg-[#FAF8F4]" />
        )}
        {pos.arrowSide === 'left' && (
          <span className="absolute -left-2 top-6 w-3.5 h-3.5 rotate-45 border-l border-b border-[#CFE0CC] bg-[#FAF8F4]" />
        )}

        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-block rounded-md bg-[#E5EFE2] px-2 py-0.5 text-[10px] font-bold text-[#1F4D3A] mb-1">
              {safeIndex + 1} of {steps.length}
            </span>
            <h3 className="text-sm font-bold text-[#143D2C]">
              {current.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Close tutorial"
            className="p-1 rounded-md text-[#5A5F5A] hover:bg-[#EAECE7] hover:text-[#1F4D3A] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[#4F554F]">
          {current.description}
        </p>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-1.5">
          {steps.map((s, idx) => (
            <span
              key={s.target || s.title}
              className={`h-1.5 rounded-full transition-all ${
                idx === safeIndex ? 'w-4 bg-[#1F4D3A]' : 'w-1.5 bg-[#D3D8D1]'
              }`}
            />
          ))}
        </div>

        {/* Navigation controls */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {!isFirst ? (
            <button
              type="button"
              onClick={() => onStepChange(safeIndex - 1)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F554F] hover:text-[#1F4D3A] cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Back</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSkip}
              className="text-xs font-medium text-[#5A5F5A] underline underline-offset-2 hover:text-[#1F4D3A] cursor-pointer"
            >
              Skip
            </button>
          )}

          <button
            type="button"
            onClick={() => (isLast ? onFinish() : onStepChange(safeIndex + 1))}
            className="inline-flex items-center gap-1 rounded-lg bg-[#1F4D3A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#16382A] cursor-pointer"
          >
            {isLast ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Finish</span>
              </>
            ) : (
              <>
                <span>Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </>
  )
}

export default ContextualTourCard
