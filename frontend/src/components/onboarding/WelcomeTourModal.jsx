import { useEffect } from 'react'
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react'

function WelcomeIllustration({ step }) {
  if (step === 0) {
    return (
      <svg viewBox="0 0 360 175" className="w-full h-auto" fill="none" aria-hidden="true">
        <path d="M56 156C18 134 14 78 56 44C102 8 248 6 296 42C344 78 340 132 298 156C252 180 96 178 56 156Z" fill="#DFECDA" />
        <line x1="292" y1="22" x2="296" y2="8" stroke="#B5563A" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="302" y1="28" x2="314" y2="18" stroke="#1F4D3A" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="306" y1="40" x2="320" y2="37" stroke="#B5563A" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="64" y="34" width="224" height="114" rx="12" fill="#FAFDF9" stroke="#1F4D3A" strokeWidth="2.4" />
        <line x1="94" y1="36" x2="94" y2="146" stroke="#E2EAE0" strokeWidth="1.5" />
        <rect x="70" y="42" width="18" height="22" rx="5" fill="#DCE9D9" />
        <path d="M75 48L83 56L78.8 56.6L77 60.5L75 48Z" fill="#1F4D3A" />
        <rect x="74" y="72" width="10" height="10" rx="2" stroke="#1F4D3A" strokeWidth="1.5" />
        <circle cx="79" cy="96" r="5" stroke="#1F4D3A" strokeWidth="1.5" />
        <text x="79" y="119" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1F4D3A">T</text>
        <path d="M74 136L84 126M84 126H78M84 126V132" stroke="#1F4D3A" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="114" y="52" width="40" height="36" rx="4" fill="#FBE38E" />
        <rect x="162" y="60" width="40" height="36" rx="4" fill="#F6BFB2" />
        <rect x="128" y="96" width="40" height="36" rx="4" fill="#CBE8C1" />
        <rect x="234" y="54" width="32" height="16" rx="4" fill="#D4E8CE" stroke="#1F4D3A" strokeWidth="1.5" />
        <path d="M250 70V84M250 84H224V96M250 84H272V96" stroke="#1F4D3A" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="208" y="96" width="28" height="16" rx="4" fill="#D4E8CE" stroke="#1F4D3A" strokeWidth="1.5" />
        <rect x="256" y="96" width="28" height="16" rx="4" fill="#D4E8CE" stroke="#1F4D3A" strokeWidth="1.5" />
        <path d="M196 106L218 124L204 127L199 140L196 106Z" fill="#1F4D3A" stroke="#FFFFFF" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    )
  }

  if (step === 1) {
    return (
      <svg viewBox="0 0 360 175" className="w-full h-auto" fill="none" aria-hidden="true">
        <path d="M56 156C18 134 14 78 56 44C102 8 248 6 296 42C344 78 340 132 298 156C252 180 96 178 56 156Z" fill="#DFECDA" />
        <rect x="74" y="42" width="212" height="98" rx="14" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="2.2" />
        <rect x="94" y="64" width="76" height="54" rx="10" fill="#EDF5EB" stroke="#1F4D3A" strokeWidth="1.6" />
        <path d="M110 82H124L128 86H150V104H110V82Z" fill="#1F4D3A" />
        <rect x="188" y="64" width="76" height="24" rx="7" fill="#FAF8F4" stroke="#CFDDCB" strokeWidth="1.5" />
        <circle cx="204" cy="76" r="5" fill="#B5563A" />
        <rect x="216" y="73" width="36" height="6" rx="3" fill="#CBD7C8" />
        <rect x="188" y="94" width="76" height="24" rx="7" fill="#FAF8F4" stroke="#CFDDCB" strokeWidth="1.5" />
        <circle cx="204" cy="106" r="5" fill="#1F4D3A" />
        <rect x="216" y="103" width="36" height="6" rx="3" fill="#CBD7C8" />
        <circle cx="286" cy="44" r="16" fill="#1F4D3A" />
        <path d="M286 37V51M279 44H293" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    )
  }

  if (step === 2) {
    return (
      <svg viewBox="0 0 360 175" className="w-full h-auto" fill="none" aria-hidden="true">
        <path d="M56 156C18 134 14 78 56 44C102 8 248 6 296 42C344 78 340 132 298 156C252 180 96 178 56 156Z" fill="#DFECDA" />
        <rect x="58" y="48" width="110" height="86" rx="12" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="2" />
        <rect x="74" y="64" width="26" height="22" rx="4" fill="#FBE38E" />
        <rect x="108" y="68" width="26" height="22" rx="4" fill="#F6BFB2" />
        <rect x="86" y="94" width="42" height="20" rx="4" fill="#CBE8C1" />
        <rect x="192" y="48" width="110" height="86" rx="12" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="2" />
        <rect x="230" y="64" width="34" height="16" rx="4" fill="#D4E8CE" stroke="#1F4D3A" strokeWidth="1.5" />
        <path d="M247 80V94M247 94H218V104M247 94H276V104" stroke="#1F4D3A" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="204" y="104" width="28" height="16" rx="4" fill="#D4E8CE" stroke="#1F4D3A" strokeWidth="1.5" />
        <rect x="262" y="104" width="28" height="16" rx="4" fill="#D4E8CE" stroke="#1F4D3A" strokeWidth="1.5" />
      </svg>
    )
  }

  if (step === 3) {
    return (
      <svg viewBox="0 0 360 175" className="w-full h-auto" fill="none" aria-hidden="true">
        <path d="M56 156C18 134 14 78 56 44C102 8 248 6 296 42C344 78 340 132 298 156C252 180 96 178 56 156Z" fill="#DFECDA" />
        <rect x="74" y="38" width="212" height="104" rx="14" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="2.2" />
        <circle cx="114" cy="70" r="16" fill="#1F4D3A" />
        <text x="114" y="75" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">AK</text>
        <circle cx="152" cy="70" r="16" fill="#B5563A" />
        <text x="152" y="75" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">MK</text>
        <rect x="190" y="54" width="76" height="32" rx="8" fill="#DCE9D9" />
        <rect x="204" y="66" width="48" height="6" rx="3" fill="#1F4D3A" opacity="0.6" />
        <path d="M128 102L144 114L134 116L131 125L128 102Z" fill="#1F4D3A" />
        <rect x="144" y="114" width="38" height="16" rx="8" fill="#1F4D3A" />
        <path d="M214 96L230 108L220 110L217 119L214 96Z" fill="#B5563A" />
        <rect x="230" y="108" width="38" height="16" rx="8" fill="#B5563A" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 360 175" className="w-full h-auto" fill="none" aria-hidden="true">
      <path d="M56 156C18 134 14 78 56 44C102 8 248 6 296 42C344 78 340 132 298 156C252 180 96 178 56 156Z" fill="#DFECDA" />
      <rect x="136" y="42" width="88" height="88" rx="22" fill="#FFFFFF" stroke="#1F4D3A" strokeWidth="2.4" />
      <path d="M180 62L185.5 76.5L200 82L185.5 87.5L180 102L174.5 87.5L160 82L174.5 76.5L180 62Z" fill="#1F4D3A" />
      <circle cx="200" cy="64" r="4" fill="#B5563A" />
      <rect x="52" y="56" width="66" height="24" rx="8" fill="#FFFFFF" stroke="#CFDDCB" strokeWidth="1.5" />
      <rect x="64" y="65" width="42" height="6" rx="3" fill="#82B686" />
      <rect x="242" y="56" width="66" height="24" rx="8" fill="#FFFFFF" stroke="#CFDDCB" strokeWidth="1.5" />
      <rect x="254" y="65" width="42" height="6" rx="3" fill="#1F4D3A" opacity="0.65" />
      <rect x="60" y="102" width="58" height="24" rx="8" fill="#FFFFFF" stroke="#CFDDCB" strokeWidth="1.5" />
      <rect x="72" y="111" width="34" height="6" rx="3" fill="#B5563A" opacity="0.7" />
      <rect x="242" y="102" width="66" height="24" rx="8" fill="#FFFFFF" stroke="#CFDDCB" strokeWidth="1.5" />
      <rect x="254" y="111" width="42" height="6" rx="3" fill="#82B686" />
    </svg>
  )
}

const WELCOME_STEPS = [
  {
    title: 'Welcome to Mirro!',
    description:
      'A simple whiteboard to plan, brainstorm, and work together with your team.',
  },
  {
    title: 'Create Your Workspace',
    description:
      'Keep your boards, projects, and teammates organized inside dedicated workspaces.',
  },
  {
    title: 'Create Your First Board',
    description:
      'Start from a blank canvas or template using sticky notes, shapes, connectors, and frames.',
  },
  {
    title: 'Work Together',
    description:
      'Invite your team with Owner, Editor, Commenter, or Viewer roles and edit live with cursors and chat.',
  },
  {
    title: 'Meet Your AI Assistant',
    description:
      'Cluster ideas automatically, turn text prompts into diagrams, and summarize any board in seconds.',
  },
]

function WelcomeTourModal({
  step,
  onStepChange,
  onSkip,
  onFinish,
}) {
  const total = WELCOME_STEPS.length
  const safeStep = Math.max(0, Math.min(step, total - 1))
  const current = WELCOME_STEPS[safeStep]
  const isFirst = safeStep === 0
  const isLast = safeStep === total - 1

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onSkip()
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        if (isLast) onFinish()
        else onStepChange(safeStep + 1)
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        onStepChange(safeStep - 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [safeStep, isFirst, isLast, onSkip, onFinish, onStepChange])

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#1E2520]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mirro-welcome-title"
    >
      <div className="w-full max-w-[460px] rounded-2xl border border-[#DCE5D8] bg-[#FAF8F4] shadow-[0_20px_60px_rgba(31,77,58,0.22)] p-6 sm:p-7 space-y-5">
        {/* Top Row: Logo, Step Badge, Close */}
        <div className="flex items-center justify-between gap-3">
          <img
            src="/images/mirro-logo.png"
            alt="Mirro"
            className="h-7 w-auto object-contain mix-blend-multiply"
          />
          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-[#D8E2D4] bg-white px-2.5 py-1 text-xs font-semibold text-[#4F5B53]">
              {safeStep + 1} of {total}
            </span>
            <button
              type="button"
              onClick={onSkip}
              aria-label="Close tutorial"
              className="p-1.5 rounded-lg text-[#4F5B53] hover:bg-[#EAECE7] hover:text-[#1F4D3A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Illustration */}
        <div className="rounded-xl bg-[#EDF5EB] border border-[#DCE8D8] px-4 py-3">
          <WelcomeIllustration step={safeStep} />
        </div>

        {/* Heading + Copy */}
        <div className="text-center space-y-2 px-1">
          <h2
            id="mirro-welcome-title"
            className="text-xl sm:text-[22px] font-bold text-[#143D2C]"
          >
            {current.title}
          </h2>
          <p className="text-sm leading-relaxed text-[#4F554F] max-w-[360px] mx-auto">
            {current.description}
          </p>
        </div>

        {/* Progress Dots */}
        <div className="flex items-center justify-center gap-2">
          {WELCOME_STEPS.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              aria-label={`Go to step ${idx + 1}`}
              onClick={() => onStepChange(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === safeStep
                  ? 'w-6 bg-[#1F4D3A]'
                  : 'w-2 bg-[#D3D8D1] hover:bg-[#A6B3A3]'
              }`}
            />
          ))}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            {!isFirst ? (
              <button
                type="button"
                onClick={() => onStepChange(safeStep - 1)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F554F] hover:text-[#1F4D3A] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSkip}
                className="text-xs font-medium text-[#5A5F5A] underline underline-offset-4 hover:text-[#1F4D3A] cursor-pointer"
              >
                Skip Tutorial
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => (isLast ? onFinish() : onStepChange(safeStep + 1))}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F4D3A] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#16382A] transition-colors cursor-pointer"
          >
            {isLast ? (
              <>
                <Check className="w-4 h-4" />
                <span>Finish</span>
              </>
            ) : (
              <>
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default WelcomeTourModal
