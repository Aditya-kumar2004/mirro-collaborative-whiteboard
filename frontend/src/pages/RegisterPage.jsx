import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import {
  ArrowRight,
  Eye,
  EyeOff,
  Infinity as InfinityIcon,
  Layers,
  Lock,
  Mail,
  User,
  Users,
} from 'lucide-react'
import api from '../lib/api'
import { setPendingEmail } from '../store/authSlice'
import AuthPreviewCard from '../components/auth/AuthPreviewCard'

const features = [
  { icon: Users, line1: 'Collaborate', line2: 'with your team' },
  { icon: Layers, line1: 'Use AI to', line2: 'organize ideas' },
  { icon: InfinityIcon, line1: 'Work from', line2: 'anywhere' },
]

function RegisterPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim()) {
      setError('Please fill in all required fields.')
      return
    }
    if (form.password.length < 8 || !/\d/.test(form.password) || !/[a-zA-Z]/.test(form.password)) {
      setError('Password must be at least 8 characters with a letter and a number.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {
      setLoading(true)
      await api.post('/auth/register', {
        first_name: form.firstName.trim(),
        last_name: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
      })
      dispatch(setPendingEmail(form.email.trim()))
      navigate('/verify-otp', { state: { email: form.email.trim() } })
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to create account right now. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen lg:h-screen lg:overflow-hidden bg-[#FAF8F4] text-[#222222] overflow-x-hidden flex items-center">
      {/* Decorative corner accents */}
      <div
        className="hidden lg:block absolute -top-20 -right-24 w-56 h-56 rounded-full bg-[#1F4D3A] pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="hidden lg:block absolute -bottom-24 -left-20 w-64 h-36 rounded-[100%] bg-[#1F4D3A] rotate-12 pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 xl:gap-16 items-center">
          {/* Left Side */}
          <div className="lg:col-span-6 space-y-4">
            <div>
              <Link to="/" className="inline-block">
                <img
                  src="/images/mirro-logo.png"
                  alt="Mirro logo"
                  className="h-9 w-auto object-contain mix-blend-multiply"
                />
              </Link>
              <p className="mt-1.5 text-[11px] font-semibold tracking-[0.14em] uppercase text-[#4F4F49]">
                Collaborative Whiteboard with AI
              </p>
              <span className="mt-2 block h-[2.5px] w-10 bg-[#B5563A]" />
            </div>

            <div>
              <h1 className="font-heading text-[2.35rem] sm:text-[2.85rem] xl:text-[3.25rem] font-bold leading-[1.06] tracking-[-0.02em] text-[#222222]">
                Create your free
                <br />
                <span className="italic text-[#1F4D3A]">Mirro</span> account
              </h1>
              <p className="mt-2.5 text-[15px] leading-[1.55] text-[#3F3F3A] max-w-md">
                Join your team, collaborate in real time, and get AI support for
                your ideas.
              </p>
            </div>

            <AuthPreviewCard title="Team Brainstorm" />

            <div className="pt-1 flex flex-wrap items-center gap-x-7 gap-y-3">
              {features.map(({ icon: Icon, line1, line2 }) => (
                <div key={line1} className="flex items-center gap-2.5">
                  <Icon className="w-5 h-5 text-[#1F4D3A] shrink-0" strokeWidth={1.7} />
                  <div className="text-[12.5px] font-medium leading-tight text-[#222222]">
                    <div>{line1}</div>
                    <div>{line2}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Side: Register Card */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="w-full max-w-[540px] rounded-2xl border border-[#E8E6E0] bg-white p-6 sm:p-8 shadow-[0_12px_36px_rgba(34,34,34,0.05)]">
              <h2 className="font-heading text-[1.75rem] sm:text-[1.95rem] font-bold text-[#222222] leading-tight">
                Sign up for <span className="italic text-[#1F4D3A]">Mirro</span>
              </h2>
              <span className="mt-1.5 block h-[3px] w-12 bg-[#B5563A] rounded-full" />
              <p className="mt-2 text-[14px] text-[#4F4F49]">
                Start creating, collaborating and planning together.
              </p>

              {error && (
                <div className="mt-3 rounded-lg border border-[#B5563A]/40 bg-[#B5563A]/10 px-3.5 py-2 text-xs text-[#8B3E28]">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="firstName"
                      className="block text-sm font-semibold text-[#222222] mb-1.5"
                    >
                      First name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#6B6B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="firstName"
                        name="firstName"
                        type="text"
                        value={form.firstName}
                        onChange={handleChange}
                        placeholder="Enter first name"
                        className="w-full rounded-lg border border-[#D8D5CE] bg-white pl-10 pr-3 py-2.5 text-[15px] text-[#222222] placeholder:text-[#8E8E87] outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="lastName"
                      className="block text-sm font-semibold text-[#222222] mb-1.5"
                    >
                      Last name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#6B6B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="lastName"
                        name="lastName"
                        type="text"
                        value={form.lastName}
                        onChange={handleChange}
                        placeholder="Enter last name"
                        className="w-full rounded-lg border border-[#D8D5CE] bg-white pl-10 pr-3 py-2.5 text-[15px] text-[#222222] placeholder:text-[#8E8E87] outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
                      />
                    </div>
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-sm font-semibold text-[#222222] mb-1.5"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#6B6B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-email"
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="Enter your email"
                      autoComplete="email"
                      className="w-full rounded-lg border border-[#D8D5CE] bg-white pl-10 pr-4 py-2.5 text-[15px] text-[#222222] placeholder:text-[#8E8E87] outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-sm font-semibold text-[#222222] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6B6B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={handleChange}
                      placeholder="Create a password"
                      autoComplete="new-password"
                      className="w-full rounded-lg border border-[#D8D5CE] bg-white pl-10 pr-11 py-2.5 text-[15px] text-[#222222] placeholder:text-[#8E8E87] outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label="Toggle password visibility"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6B65] hover:text-[#222222]"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-[#6B6B65]">
                    Use at least 8 characters with a number and a letter.
                  </p>
                </div>

                {/* Confirm Password */}
                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="block text-sm font-semibold text-[#222222] mb-1.5"
                  >
                    Confirm password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6B6B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      value={form.confirmPassword}
                      onChange={handleChange}
                      placeholder="Confirm your password"
                      autoComplete="new-password"
                      className="w-full rounded-lg border border-[#D8D5CE] bg-white pl-10 pr-4 py-2.5 text-[15px] text-[#222222] placeholder:text-[#8E8E87] outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1F4D3A] px-5 py-3 text-[15px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#16382A] disabled:opacity-60"
                >
                  <span>{loading ? 'Creating account...' : 'Create account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-[#4F4F49]">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="font-semibold text-[#1F4D3A] underline underline-offset-4 hover:text-[#16382A]"
                >
                  Log in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default RegisterPage
