import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'

const navLinks = [
  { label: 'Home', id: 'home' },
  { label: 'Features', id: 'features' },
  { label: 'AI Facilitator', id: 'ai-facilitator' },
  { label: 'How It Works', id: 'how-it-works' },
  { label: 'About', id: 'about' },
]

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeId, setActiveId] = useState('home')
  const location = useLocation()
  const navigate = useNavigate()

  // Update active underline while scrolling on the landing page
  useEffect(() => {
    if (location.pathname !== '/') return

    function handleScroll() {
      const scrollPos = window.scrollY + 140
      let current = 'home'
      for (const link of navLinks) {
        const el = document.getElementById(link.id)
        if (el && el.offsetTop <= scrollPos) {
          current = link.id
        }
      }
      setActiveId(current)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [location.pathname])

  function handleNavClick(id) {
    setMenuOpen(false)
    setActiveId(id)

    if (location.pathname !== '/') {
      navigate('/')
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
      }, 80)
      return
    }

    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <header className="sticky top-0 z-50 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-[#E8E6E0]/70">
      <div className="w-full px-6 sm:px-10 lg:px-14 xl:px-20 h-20 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-4">
          <Link
            to="/"
            onClick={() => handleNavClick('home')}
            className="flex items-center shrink-0"
          >
            <img
              src="/images/mirro-logo.png"
              alt="Mirro logo"
              className="h-9 w-auto object-contain mix-blend-multiply"
            />
          </Link>
          <span className="hidden md:block h-6 w-px bg-[#D8D5CE]" />
          <span className="hidden md:block text-sm text-[#4A4A46] font-medium">
            Collaborative Whiteboard with AI
          </span>
        </div>

        {/* Desktop Links */}
        <nav className="hidden lg:flex items-center gap-8">
          {navLinks.map((link) => {
            const isActive =
              location.pathname === '/' && activeId === link.id
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNavClick(link.id)}
                className={`relative text-[15px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#1F4D3A]'
                    : 'text-[#222222] hover:text-[#1F4D3A]'
                }`}
              >
                {link.label}
                {isActive && (
                  <span className="block h-[2px] w-full bg-[#1F4D3A] mt-0.5 rounded-full" />
                )}
              </button>
            )
          })}

          <Link
            to="/login"
            className="ml-2 inline-flex items-center justify-center rounded-full border border-[#222222]/70 px-5 py-2 text-[15px] font-medium text-[#222222] transition-colors hover:border-[#1F4D3A] hover:text-[#1F4D3A]"
          >
            Log In
          </Link>

          <Link
            to="/register"
            className="inline-flex items-center justify-center rounded-full bg-[#1F4D3A] px-6 py-2.5 text-[15px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#16382A]"
          >
            Get Started
          </Link>
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="lg:hidden inline-flex items-center justify-center p-2 rounded-md text-[#222222] hover:bg-[#E8E6E0]/60 transition-colors"
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <div className="lg:hidden border-t border-[#E8E6E0] bg-[#FAF8F4] px-6 py-4 space-y-2.5">
          {navLinks.map((link) => {
            const isActive =
              location.pathname === '/' && activeId === link.id
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNavClick(link.id)}
                className={`block w-full text-left py-1.5 text-[15px] font-medium ${
                  isActive ? 'text-[#1F4D3A]' : 'text-[#222222]'
                }`}
              >
                {link.label}
              </button>
            )
          })}
          <div className="pt-2 flex flex-col gap-2">
            <Link
              to="/login"
              onClick={() => setMenuOpen(false)}
              className="inline-flex w-full items-center justify-center rounded-full border border-[#222222]/70 px-5 py-2.5 text-[15px] font-medium text-[#222222]"
            >
              Log In
            </Link>
            <Link
              to="/register"
              onClick={() => setMenuOpen(false)}
              className="inline-flex w-full items-center justify-center rounded-full bg-[#1F4D3A] px-5 py-2.5 text-[15px] font-semibold text-[#FAF8F4]"
            >
              Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}

export default Navbar
