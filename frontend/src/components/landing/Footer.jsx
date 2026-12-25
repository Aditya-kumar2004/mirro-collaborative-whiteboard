import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../lib/api'
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  Code2,
  FileText,
  GraduationCap,
  Handshake,
  Info,
  LayoutGrid,
  Mail,
  Megaphone,
  Shield,
  Sparkles,
  Tag,
  Upload,
  Users,
} from 'lucide-react'

const productLinks = [
  { icon: LayoutGrid, label: 'Features', href: '#features' },
  { icon: Sparkles, label: 'AI Facilitator', href: '#ai-facilitator' },
  { icon: Users, label: 'Collaboration', href: '#features' },
  { icon: Shield, label: 'Security', href: '#features' },
  { icon: Tag, label: 'Pricing', href: '#home' },
]

const resourceLinks = [
  { icon: FileText, label: 'Documentation', href: '#how-it-works' },
  { icon: BookOpen, label: 'Guides & Tutorials', href: '#how-it-works' },
  { icon: Code2, label: 'API Reference', href: '#how-it-works' },
  { icon: GraduationCap, label: 'Blog', href: '#home' },
  { icon: Upload, label: 'Release Notes', href: '#home' },
]

const companyLinks = [
  { icon: Info, label: 'About Mirro', href: '#home' },
  { icon: Users, label: 'Our Team', href: '#home' },
  { icon: Briefcase, label: 'Careers', href: '#home' },
  { icon: Handshake, label: 'Partners', href: '#home' },
  { icon: Megaphone, label: 'News & Updates', href: '#home' },
]

function SocialIcons() {
  return (
    <div className="flex items-center gap-3 mt-5">
      <a
        href="https://github.com"
        target="_blank"
        rel="noreferrer"
        aria-label="GitHub"
        className="w-9 h-9 rounded-full border border-white/30 flex items-center justify-center text-white/90 hover:bg-white/10 transition-colors"
      >
        <Code2 className="w-4 h-4" />
      </a>
      <a
        href="https://linkedin.com"
        target="_blank"
        rel="noreferrer"
        aria-label="LinkedIn"
        className="w-9 h-9 rounded-full border border-white/30 flex items-center justify-center text-white/90 hover:bg-white/10 transition-colors text-xs font-bold"
      >
        in
      </a>
      <a
        href="https://x.com"
        target="_blank"
        rel="noreferrer"
        aria-label="X"
        className="w-9 h-9 rounded-full border border-white/30 flex items-center justify-center text-white/90 hover:bg-white/10 transition-colors text-xs font-bold"
      >
        X
      </a>
    </div>
  )
}

function FooterIllustration() {
  return (
    <div className="relative w-full mt-2 overflow-hidden select-none" aria-hidden="true">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[#0E3724] via-[#0E3724]/60 to-transparent z-10" />
      <img
        src="/images/footer-illustration.png"
        alt=""
        className="w-full h-auto max-h-[260px] object-contain object-bottom mx-auto mix-blend-lighten"
      />
    </div>
  )
}

function Footer() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // 'idle' | 'loading' | 'success' | 'error'
  const [feedback, setFeedback] = useState('')

  async function handleSubscribe(e) {
    e.preventDefault()
    if (!email.trim()) return

    try {
      setStatus('loading')
      setFeedback('')
      const res = await api.post('/subscribe', { email: email.trim() })
      setStatus('success')
      setFeedback(res.data.message || "Thanks! You're on the list.")
      setEmail('')
    } catch (err) {
      setStatus('error')
      setFeedback(
        err.response?.data?.message ||
          'Unable to subscribe right now. Please try again.'
      )
    }
  }

  return (
    <div id="about" className="bg-[#FAF8F4] pt-4">
      <footer className="relative bg-[#0E3724] text-[#FAF8F4] rounded-t-[20px] sm:rounded-t-[28px] pt-12 lg:pt-14 pb-6 overflow-hidden">
        {/* Big White Brush M Mark (above illustration layer) */}
        <svg
          viewBox="0 0 280 250"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none select-none absolute -right-8 top-4 z-10 w-56 sm:w-64 lg:w-72 h-auto text-white opacity-[0.20] overflow-visible"
        >
          <path
            d="M42 200C62 144 92 74 120 56C136 46 144 64 136 96C130 120 124 142 132 146C140 150 158 124 178 94C200 60 220 34 232 40C242 45 234 80 226 118C218 154 212 176 220 184"
            stroke="currentColor"
            strokeWidth="30"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <div className="relative z-10 w-full px-6 sm:px-10 lg:px-14 xl:px-20">
        {/* Top Columns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-3">
            <img
              src="/images/mirro-logo.png"
              alt="Mirro"
              className="h-9 w-auto object-contain brightness-0 invert"
            />
            <p className="mt-4 text-[14px] leading-[1.6] text-white/80 max-w-[260px]">
              A collaborative whiteboard with AI for modern teams. Ideate, plan,
              design, and turn ideas into action — together.
            </p>
            <SocialIcons />
          </div>

          {/* Product */}
          <div className="lg:col-span-2 lg:pl-6 lg:border-l lg:border-white/15">
            <h3 className="font-body text-[15px] font-bold text-white mb-4">
              Product
            </h3>
            <ul className="space-y-3">
              {productLinks.map(({ icon: Icon, label, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    className="inline-flex items-center gap-2.5 text-[14px] text-white/80 hover:text-white transition-colors"
                  >
                    <Icon className="w-4 h-4 text-[#9FD196] shrink-0" strokeWidth={1.7} />
                    <span>{label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div className="lg:col-span-2 lg:pl-6 lg:border-l lg:border-white/15">
            <h3 className="font-body text-[15px] font-bold text-white mb-4">
              Resources
            </h3>
            <ul className="space-y-3">
              {resourceLinks.map(({ icon: Icon, label, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    className="inline-flex items-center gap-2.5 text-[14px] text-white/80 hover:text-white transition-colors"
                  >
                    <Icon className="w-4 h-4 text-[#9FD196] shrink-0" strokeWidth={1.7} />
                    <span>{label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div className="lg:col-span-2 lg:pl-6 lg:border-l lg:border-white/15">
            <h3 className="font-body text-[15px] font-bold text-white mb-4">
              Company
            </h3>
            <ul className="space-y-3">
              {companyLinks.map(({ icon: Icon, label, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    className="inline-flex items-center gap-2.5 text-[14px] text-white/80 hover:text-white transition-colors"
                  >
                    <Icon className="w-4 h-4 text-[#9FD196] shrink-0" strokeWidth={1.7} />
                    <span>{label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Stay in the loop */}
          <div className="lg:col-span-3 lg:pl-6 lg:border-l lg:border-white/15">
            <h3 className="font-body text-[15px] font-bold text-white mb-2">
              Stay in the loop
            </h3>
            <p className="text-[13.5px] leading-[1.55] text-white/75 mb-4">
              Get product updates and new features in your inbox.
            </p>

            {status === 'success' ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-[#8AD082]/40 bg-[#8AD082]/15 px-3.5 py-2.5 text-[13px] font-medium text-[#CFEACA]">
                <Check className="w-4 h-4 shrink-0" />
                <span>{feedback}</span>
              </div>
            ) : (
              <form
                onSubmit={handleSubscribe}
                className="flex items-center rounded-lg border border-white/25 bg-white/5 overflow-hidden focus-within:border-[#9FD196]"
              >
                <div className="flex items-center gap-2 flex-1 px-3 py-2 min-w-0">
                  <Mail className="w-4 h-4 text-white/60 shrink-0" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (status === 'error') setStatus('idle')
                    }}
                    placeholder="Enter your email"
                    className="w-full bg-transparent text-[13.5px] text-white placeholder:text-white/55 outline-none min-w-0"
                  />
                </div>
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="inline-flex items-center gap-1.5 bg-[#FAF8F4] px-3.5 py-2.5 text-[13px] font-semibold text-[#0E3724] hover:bg-[#DCE9D9] transition-colors shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <span>{status === 'loading' ? 'Saving...' : 'Subscribe'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            )}

            {status === 'error' && feedback && (
              <p className="mt-2 text-[12.5px] text-[#F4B8A4]">{feedback}</p>
            )}

            <p className="mt-3 text-[12.5px] text-white/65">
              Support: <span className="text-white/85">support@mirro.app</span>
            </p>
          </div>
        </div>

        {/* Illustrated Band */}
        <FooterIllustration />

        {/* Bottom Legal Bar */}
        <div className="pt-5 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-white/75">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1">
            <span>© 2026 Mirro. All rights reserved.</span>
            <span className="hidden sm:inline text-white/30">|</span>
            <span>Built for teams who think, create, and build together.</span>
          </div>

          <div className="flex items-center gap-4">
            <Link to="/terms" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
            <span className="text-white/30">|</span>
            <Link to="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <span className="text-white/30">|</span>
            <Link to="/cookies" className="hover:text-white transition-colors">
              Cookie Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
    </div>
  )
}

export default Footer
