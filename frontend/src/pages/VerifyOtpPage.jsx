import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Infinity as InfinityIcon,
  Layers,
  Users,
} from 'lucide-react'
import api from '../lib/api'
import OtpInput from '../components/auth/OtpInput'
import AuthIllustration from '../components/auth/AuthIllustration'

const bottomItems = [
  { icon: Users, text: 'Join your team' },
  { icon: Layers, text: 'Collaborate in real time' },
  { icon: InfinityIcon, text: 'Create without limits' },
]

function VerifyOtpPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const pendingEmail = useSelector((state) => state.auth.pendingEmail)
  const email = location.state?.email || pendingEmail || 'you@example.com'

  const [otp, setOtp] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(30)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (secondsLeft <= 0) return
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [secondsLeft])

  async function handleVerify(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    if (otp.length !== 6) {
      setError('Please enter the complete 6-digit verification code.')
      return
    }

    try {
      setLoading(true)
      await api.post('/auth/verify-otp', { email, otp })
      navigate('/login', { state: { verified: true } })
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Invalid or expired code. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    if (secondsLeft > 0) return
    setError('')
    setMessage('')
    try {
      await api.post('/auth/resend-otp', { email, purpose: 'verify_email' })
      setSecondsLeft(30)
      setMessage('A new 6-digit code has been sent to your email.')
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to resend code right now.'
      )
    }
  }

  const formattedTime = `00:${String(secondsLeft).padStart(2, '0')}`

  return (
    <div className="relative min-h-screen lg:h-screen lg:overflow-hidden bg-[#FAF8F4] text-[#222222] overflow-x-hidden flex items-center">
      {/* Decorative corners */}
      <div
        className="hidden lg:block absolute -top-20 -right-24 w-56 h-56 rounded-full bg-[#1F4D3A] pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="hidden lg:block absolute -bottom-24 -left-20 w-64 h-36 rounded-[100%] bg-[#1F4D3A] rotate-12 pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 xl:gap-16 items-center">
          {/* Left Column */}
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
              <h1 className="font-heading text-[2.4rem] sm:text-[3rem] xl:text-[3.35rem] font-bold leading-[1.06] tracking-[-0.02em] text-[#222222]">
                Verify your
                <br />
                <span className="italic text-[#1F4D3A]">email address.</span>
              </h1>
              <p className="mt-3 text-[15.5px] leading-[1.55] text-[#3F3F3A] max-w-md">
                We&apos;ve sent a 6-digit verification code to your email to
                confirm your account.
              </p>
            </div>

            <AuthIllustration variant="envelope-otp" />

            <div className="pt-1 flex flex-wrap items-center gap-x-7 gap-y-3">
              {bottomItems.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2.5">
                  <Icon className="w-5 h-5 text-[#1F4D3A] shrink-0" strokeWidth={1.7} />
                  <span className="text-[13px] font-medium text-[#222222]">
                    {text}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: OTP Card */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="w-full max-w-[520px] rounded-2xl border border-[#E8E6E0] bg-white p-7 sm:p-10 shadow-[0_12px_36px_rgba(34,34,34,0.05)]">
              {/* Stepper */}
              <div className="flex items-center justify-between mb-8">
                <div className="flex flex-col items-center gap-1.5">
                  <span className="w-7 h-7 rounded-full bg-[#1F4D3A] text-white flex items-center justify-center">
                    <Check className="w-4 h-4" strokeWidth={2.5} />
                  </span>
                  <span className="text-[11px] font-medium text-[#4F4F49]">
                    Account Details
                  </span>
                </div>
                <span className="flex-1 h-[2px] bg-[#1F4D3A] mx-2 -mt-5" />
                <div className="flex flex-col items-center gap-1.5">
                  <span className="w-7 h-7 rounded-full bg-[#1F4D3A] text-white text-xs font-bold flex items-center justify-center">
                    2
                  </span>
                  <span className="text-[11px] font-bold text-[#222222]">
                    Verify OTP
                  </span>
                </div>
                <span className="flex-1 h-[2px] bg-[#E8E6E0] mx-2 -mt-5" />
                <div className="flex flex-col items-center gap-1.5">
                  <span className="w-7 h-7 rounded-full border border-[#D8D5CE] text-[#6B6B65] text-xs font-bold flex items-center justify-center">
                    3
                  </span>
                  <span className="text-[11px] font-medium text-[#6B6B65]">
                    Complete
                  </span>
                </div>
              </div>

              <h2 className="font-heading text-[2rem] font-bold text-[#222222]">
                Verify OTP
              </h2>
              <span className="mt-2 block h-[3px] w-12 bg-[#B5563A] rounded-full" />
              <p className="mt-3 text-[15px] text-[#4F4F49]">
                Enter the 6-digit code we sent to{' '}
                <span className="font-bold text-[#222222]">{email}</span>.
              </p>

              {error && (
                <div className="mt-5 rounded-lg border border-[#B5563A]/40 bg-[#B5563A]/10 px-4 py-2.5 text-sm text-[#8B3E28]">
                  {error}
                </div>
              )}

              {message && (
                <div className="mt-5 rounded-lg border border-[#1F4D3A]/30 bg-[#DCE9D9]/55 px-4 py-2.5 text-sm text-[#1F4D3A]">
                  {message}
                </div>
              )}

              <form onSubmit={handleVerify} className="mt-6 space-y-6">
                <OtpInput value={otp} onChange={setOtp} />

                <p className="text-center text-sm text-[#4F4F49]">
                  Didn&apos;t receive the code?{' '}
                  {secondsLeft > 0 ? (
                    <span>
                      Resend code in{' '}
                      <span className="font-bold text-[#B5563A]">
                        {formattedTime}
                      </span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResend}
                      className="font-semibold text-[#1F4D3A] underline underline-offset-4"
                    >
                      Resend code
                    </button>
                  )}
                </p>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1F4D3A] px-5 py-3 text-[15px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#16382A] disabled:opacity-60"
                >
                  <span>
                    {loading ? 'Verifying...' : 'Verify & Create Account'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="mt-6 text-center">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F4D3A] hover:underline"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Registration</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default VerifyOtpPage
