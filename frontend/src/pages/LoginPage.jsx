import { useCallback, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import {
  ArrowRight,
  Eye,
  EyeOff,
  History,
  Layers,
  Lock,
  Mail,
  Users,
} from 'lucide-react'
import api from '../lib/api'
import { setCredentials } from '../store/authSlice'
import AuthPreviewCard from '../components/auth/AuthPreviewCard'
import CaptchaBox from '../components/auth/CaptchaBox'

const features = [
  { icon: Users, line1: 'Real-time', line2: 'collaboration' },
  { icon: Layers, line1: 'AI-powered', line2: 'assistance' },
  { icon: History, line1: 'Version history', line2: '& restore' },
]

function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useDispatch()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [captchaId, setCaptchaId] = useState('')
  const [captchaText, setCaptchaText] = useState('')
  const [captchaRefresh, setCaptchaRefresh] = useState(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleCaptchaLoad = useCallback((id) => {
    setCaptchaId(id)
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Please enter your email and password.')
      return
    }
    if (!captchaText.trim()) {
      setError('Please enter the security captcha code.')
      return
    }

    try {
      setLoading(true)
      const res = await api.post('/auth/login', {
        email,
        password,
        remember,
        captchaId,
        captchaText: captchaText.trim(),
      })
      dispatch(setCredentials({ user: res.data.user, token: res.data.token }))
      let pendingInvite = null
      try {
        pendingInvite = sessionStorage.getItem('mirro_pending_invite')
        if (pendingInvite) sessionStorage.removeItem('mirro_pending_invite')
      } catch {
        // Ignore storage errors
      }
      navigate(pendingInvite ? `/invitations/${pendingInvite}` : '/dashboard')
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to log in right now. Please check your credentials and try again.'
      )
      setCaptchaRefresh((n) => n + 1)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen lg:h-screen lg:overflow-hidden bg-[#FAF8F4] text-[#222222] overflow-x-hidden flex items-center">
      {/* Decorative forest green corner shapes */}
      <div
        className="hidden lg:block absolute -top-20 -right-24 w-56 h-56 rounded-full bg-[#1F4D3A] pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="hidden lg:block absolute -bottom-24 -left-20 w-64 h-36 rounded-[100%] bg-[#1F4D3A] rotate-12 pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-6">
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
                Think together,
                <br />
                <span className="italic text-[#1F4D3A]">build better.</span>
              </h1>
              <p className="mt-2.5 text-[15px] leading-[1.55] text-[#3F3F3A] max-w-md">
                Collaborate in real time, visualize ideas, and let AI turn your
                thoughts into action.
              </p>
            </div>

            <AuthPreviewCard title="Product Design" />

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

          {/* Right Side: Login Form Card */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="w-full max-w-[520px] rounded-2xl border border-[#E8E6E0] bg-white p-7 sm:p-10 shadow-[0_12px_36px_rgba(34,34,34,0.05)]">
              <h2 className="font-heading text-[1.85rem] sm:text-[2rem] font-bold text-[#222222] leading-tight">
                Welcome back to{' '}
                <span className="italic text-[#1F4D3A]">Mirro</span>
              </h2>
              <span className="mt-2 block h-[3px] w-12 bg-[#B5563A] rounded-full" />
              <p className="mt-3 text-[15px] text-[#4F4F49]">
                Log in to your workspace and keep collaborating with your team.
              </p>

              {location.state?.verified && !error && (
                <div className="mt-4 rounded-lg border border-[#1F4D3A]/30 bg-[#DCE9D9]/60 px-4 py-2 text-sm text-[#1F4D3A]">
                  Email verified! You can now log in.
                </div>
              )}

              {error && (
                <div className="mt-4 rounded-lg border border-[#B5563A]/40 bg-[#B5563A]/10 px-4 py-2 text-sm text-[#8B3E28]">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
                {/* Email */}
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-sm font-semibold text-[#222222] mb-1.5"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#6B6B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email"
                      autoComplete="email"
                      className="w-full rounded-lg border border-[#D8D5CE] bg-white pl-10 pr-4 py-2.5 text-[15px] text-[#222222] placeholder:text-[#8E8E87] outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-semibold text-[#222222] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6B6B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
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
                </div>

                {/* Security Captcha */}
                <CaptchaBox
                  value={captchaText}
                  onChange={setCaptchaText}
                  onCaptchaLoad={handleCaptchaLoad}
                  refreshTrigger={captchaRefresh}
                />

                {/* Remember & Forgot */}
                <div className="flex items-center justify-between text-sm">
                  <label className="inline-flex items-center gap-2 text-[#4F4F49] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="rounded border-[#D8D5CE] text-[#1F4D3A] focus:ring-[#1F4D3A]"
                    />
                    <span>Remember me</span>
                  </label>

                  <Link
                    to="/forgot-password"
                    className="font-semibold text-[#B5563A] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1F4D3A] px-5 py-3 text-[15px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#16382A] disabled:opacity-60"
                >
                  <span>{loading ? 'Logging in...' : 'Log In'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <p className="mt-7 text-center text-sm text-[#4F4F49]">
                Don&apos;t have an account?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-[#1F4D3A] underline underline-offset-4 hover:text-[#16382A]"
                >
                  Sign up for free
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
