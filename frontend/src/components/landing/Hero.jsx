import { Link } from 'react-router-dom'
import { ArrowRight, History, Layers, Users } from 'lucide-react'
import HeroPreview from './HeroPreview'

const highlights = [
  { icon: Users, line1: 'Real-time', line2: 'collaboration' },
  { icon: Layers, line1: 'AI-powered', line2: 'assistance' },
  { icon: History, line1: 'Version history', line2: '& restore' },
]

function Hero() {
  return (
    <section id="home" className="bg-[#FAF8F4] overflow-x-clip">
      <div className="w-full px-6 sm:px-10 lg:px-14 xl:px-20 lg:min-h-[calc(100vh-80px)] flex flex-col justify-center pt-5 pb-10 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 xl:gap-14 items-center">
          {/* Left Column */}
          <div className="lg:col-span-5">
            <h1 className="font-heading text-[2.75rem] sm:text-[3.5rem] lg:text-[4rem] xl:text-[4.5rem] font-bold leading-[1.06] tracking-[-0.02em] text-[#222222]">
              A collaborative
              <br />
              whiteboard for{' '}
              <span className="relative inline-block italic font-bold text-[#1F4D3A]">
                real work.
                {/* Terracotta hand-drawn underline */}
                <svg
                  viewBox="0 0 320 20"
                  fill="none"
                  preserveAspectRatio="none"
                  className="absolute left-0 -bottom-2.5 w-full h-4 text-[#B5563A]"
                  aria-hidden="true"
                >
                  <path
                    d="M3 13C75 5 188 3 317 9"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-7 text-[17px] sm:text-[18px] leading-[1.6] text-[#3F3F3A] max-w-[460px]">
              Plan, design and build together on an infinite canvas. Work in
              real time with your team and get AI help to organize ideas, create
              diagrams and summarize discussions.
            </p>

            {/* CTA Buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Link
                to="/register"
                className="inline-flex items-center gap-2.5 rounded-md bg-[#1F4D3A] px-6 py-3.5 text-[15px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#16382A]"
              >
                <span>Start a Free Board</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <a
                href="#how-it-works"
                className="text-[15px] font-semibold text-[#222222] underline underline-offset-4 decoration-[#222222]/50 hover:text-[#1F4D3A] hover:decoration-[#1F4D3A] transition-colors"
              >
                See How It Works
              </a>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-7">
            <HeroPreview />
          </div>
        </div>

        {/* Bottom Highlight Strip */}
        <div className="mt-7 lg:mt-5 flex flex-wrap items-center gap-x-8 gap-y-4">
          {highlights.map(({ icon: Icon, line1, line2 }) => (
            <div
              key={line1}
              className="flex items-center gap-3 pl-4 border-l-2 border-[#1F4D3A]/60"
            >
              <Icon className="w-6 h-6 text-[#222222] shrink-0" strokeWidth={1.6} />
              <div className="text-[13.5px] font-medium leading-tight text-[#222222]">
                <div>{line1}</div>
                <div>{line2}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Hero
