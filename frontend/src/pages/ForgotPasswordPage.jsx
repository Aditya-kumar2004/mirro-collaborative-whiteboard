import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import api from '../lib/api'
import OtpInput from '../components/auth/OtpInput'
import AuthIllustration from '../components/auth/AuthIllustration'
import CaptchaBox from '../components/auth/CaptchaBox'

const recoveryBenefits = [
  {
    icon: Mail,
    title: 'Secure & quick recovery',
    description: 'Get a 6-digit verification code on your email.',
  },
  {
    icon: ShieldCheck,
    title: 'Your data stays safe',
    description: 'We use secure, time-limited verification codes.',
  },
  {
    icon: Zap,
    title: 'Back to work in minutes',
    description: 'Reset your password and continue collaborating on Mirro.',
  },
]

function ForgotPasswordPage({ illustrationSrc = '/images/forgot-password-illustration.jpg' }) {
  const [step, setStep] = useState(1) // 1: email, 2: otp, 3: new password, 4: success
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [captchaId, setCaptchaId] = useState('')
  const [captchaText, setCaptchaText] = useState('')
  const [captchaRefresh, setCaptchaRefresh] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(30)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleCaptchaLoad = useCallback((id) => {
    setCaptchaId(id)
  }, [])

  useEffect(() => {
    if (step !== 2 || secondsLeft <= 0) return
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [step, secondsLeft])

  const hasMinLen = newPassword.length >= 8
  const hasNumber = /\d/.test(newPassword)
  const hasLetter = /[a-zA-Z]/.test(newPassword)

  async function handleSendOtp(e) {
    e.preventDefault()
    setError('')
    if (!email.trim()) {
      setError('Please enter your registered email address.')
      return
    }
    if (!captchaText.trim()) {
      setError('Please enter the security captcha code.')
      return
    }
    try {
      setLoading(true)
      await api.post('/auth/forgot-password', {
        email: email.trim(),
        captchaId,
        captchaText: captchaText.trim(),
      })
      setSecondsLeft(30)
      setStep(2)
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to send verification code right now.'
      )
      setCaptchaRefresh((n) => n + 1)
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault()
    setError('')
    if (otp.length !== 6) {
      setError('Please enter the 6-digit verification code.')
      return
    }
    try {
      setLoading(true)
      await api.post('/auth/verify-reset-otp', { email: email.trim(), otp })
      setStep(3)
    } catch (err) {
      setError(
        err.response?.data?.message || 'Invalid or expired verification code.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault()
    setError('')
    if (!hasMinLen || !hasNumber || !hasLetter) {
      setError('Please meet all password requirements.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    try {
      setLoading(true)
      await api.post('/auth/reset-password', {
        email: email.trim(),
        otp,
        new_password: newPassword,
      })
      setStep(4)
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to reset password right now.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    if (secondsLeft > 0) return
    setError('')
    try {
      await api.post('/auth/resend-otp', {
        email: email.trim(),
        purpose: 'reset_password',
      })
      setSecondsLeft(30)
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to resend code.')
    }
  }

  return (
    <div className="relative min-h-screen lg:h-screen lg:overflow-hidden bg-[#FAF8F4] text-[#222222] overflow-x-hidden flex flex-col">
      {/* Top Right Accent */}
      <div
        className="hidden lg:block absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#1F4D3A] pointer-events-none"
        aria-hidden="true"
      />

      {/* Top Bar */}
      <header className="relative z-10 w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-5 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/" className="inline-block shrink-0">
            <img
              src="/images/mirro-logo.png"
              alt="Mirro logo"
              className="h-9 w-auto object-contain mix-blend-multiply"
            />
          </Link>
          <span className="hidden md:block h-5 w-px bg-[#D8D5CE]" />
          <span className="hidden md:block text-sm text-[#4A4A46] font-medium">
            Collaborative Whiteboard with AI
          </span>
        </div>

        {step < 4 && (
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#222222] hover:text-[#1F4D3A] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Login</span>
          </Link>
        )}
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-center w-full px-6 sm:px-10 lg:px-14 xl:px-20 pb-14 lg:pb-16">
        {step === 4 ? (
          <div className="mx-auto w-full max-w-[520px] rounded-2xl border border-[#E8E6E0] bg-white p-10 sm:p-12 text-center shadow-[0_12px_36px_rgba(34,34,34,0.05)]">
            <div className="mx-auto w-16 h-16 rounded-full bg-[#DCE9D9] text-[#1F4D3A] flex items-center justify-center mb-6">
              <Check className="w-8 h-8" strokeWidth={2.5} />
            </div>
            <h1 className="font-heading text-[2rem] sm:text-[2.35rem] font-bold leading-tight text-[#222222]">
              Password changed
              <br />
              <span className="italic text-[#1F4D3A]">successfully!</span>
            </h1>
            <p className="mt-4 text-[15.5px] text-[#4F4F49] max-w-sm mx-auto">
              Your password has been updated. You can now log in to your Mirro
              account with your new password.
            </p>
            <Link
              to="/login"
              className="mt-8 inline-flex items-center justify-center gap-2 rounded-lg bg-[#1F4D3A] px-7 py-3 text-[15px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#16382A]"
            >
              <span>Go to Login</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 xl:gap-10 items-center w-full">
            {/* Column 1: Copy + Benefits */}
            <div className="lg:col-span-4 space-y-5">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#C9D6C5] bg-[#EFF4EC] px-3.5 py-1.5 text-xs font-semibold text-[#1F4D3A]">
                <Lock className="w-3.5 h-3.5" />
                <span>Account Recovery</span>
              </span>

              <div>
                <h1 className="font-heading text-[2.45rem] sm:text-[2.95rem] xl:text-[3.35rem] font-bold leading-[1.06] tracking-[-0.02em] text-[#222222]">
                  {step === 1 && (
                    <>
                      Forgot your
                      <br />
                      <span className="italic text-[#1F4D3A]">password?</span>
                    </>
                  )}
                  {step === 2 && (
                    <>
                      Check your
                      <br />
                      <span className="italic text-[#1F4D3A]">email</span>
                    </>
                  )}
                  {step === 3 && (
                    <>
                      Set a new
                      <br />
                      <span className="italic text-[#1F4D3A]">password</span>
                    </>
                  )}
                </h1>
                <span className="mt-2.5 block h-[3px] w-12 bg-[#B5563A] rounded-full" />
              </div>

              <p className="text-[15px] leading-[1.6] text-[#3F3F3A] max-w-sm">
                {step === 1 &&
                  "No worries. Enter your registered email and we'll send you a verification code to reset your password."}
                {step === 2 &&
                  "We've sent a 6-digit verification code to your email address."}
                {step === 3 && 'Create a new password for your Mirro account.'}
              </p>

              {/* 3 Trust Benefits */}
              <div className="pt-1 space-y-3.5">
                {recoveryBenefits.map(({ icon: Icon, title, description }) => (
                  <div key={title} className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#E5EFE2] text-[#1F4D3A] flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" strokeWidth={1.8} />
                    </div>
                    <div>
                      <p className="text-[13.5px] font-bold text-[#222222] leading-snug">
                        {title}
                      </p>
                      <p className="text-[12.5px] text-[#555550] leading-snug">
                        {description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Column 2: Center Illustration */}
            <div className="hidden lg:flex lg:col-span-3 items-center justify-center">
              {illustrationSrc && step === 1 ? (
                <img
                  src={illustrationSrc}
                  alt="Account recovery illustration"
                  className="w-full max-w-[300px] h-auto object-contain mix-blend-multiply"
                />
              ) : (
                <AuthIllustration
                  variant={
                    step === 1
                      ? 'laptop-lock'
                      : step === 2
                        ? 'envelope-otp'
                        : 'padlock-reset'
                  }
                  size="lg"
                />
              )}
            </div>

            {/* Column 3: Stepper Form Card */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-full max-w-[490px] rounded-2xl border border-[#E8E6E0] bg-white p-7 sm:p-9 shadow-[0_14px_40px_rgba(34,34,34,0.06)]">
                {/* 3-Step Indicator */}
                <div className="flex items-center justify-between mb-7">
                  {[
                    { num: 1, label: 'Enter Email' },
                    { num: 2, label: 'Verify Email' },
                    { num: 3, label: 'Reset Password' },
                  ].map((item, idx) => {
                    const done = step > item.num
                    const active = step === item.num
                    return (
                      <div key={item.num} className="contents">
                        <div className="flex flex-col items-center gap-1.5">
                          <span
                            className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center ${
                              done || active
                                ? 'bg-[#1F4D3A] text-white'
                                : 'border border-[#D8D5CE] text-[#6B6B65]'
                            }`}
                          >
                            {done ? (
                              <Check className="w-4 h-4" strokeWidth={2.5} />
                            ) : (
                              item.num
                            )}
                          </span>
                          <span
                            className={`text-[11px] whitespace-nowrap ${
                              active
                                ? 'font-bold text-[#222222]'
                                : 'font-medium text-[#6B6B65]'
                            }`}
                          >
                            {item.label}
                          </span>
                        </div>
                        {idx < 2 && (
                          <span
                            className={`flex-1 h-[2px] mx-2 -mt-5 ${
                              step > item.num ? 'bg-[#1F4D3A]' : 'bg-[#E8E6E0]'
                            }`}
                          />
                        )}
                      </div>
                    )
                  })}
                </div>

                {error && (
                  <div className="mb-4 rounded-lg border border-[#B5563A]/40 bg-[#B5563A]/10 px-4 py-2.5 text-sm text-[#8B3E28]">
                    {error}
                  </div>
                )}

                {/* Stage 1: Email */}
                {step === 1 && (
                  <form onSubmit={handleSendOtp} className="space-y-5">
                    <div>
                      <h2 className="font-heading text-[1.9rem] font-bold text-[#222222]">
                        Enter your email
                      </h2>
                      <span className="mt-1.5 block h-[3px] w-12 bg-[#B5563A] rounded-full" />
                      <p className="mt-2.5 text-sm text-[#4F4F49]">
                        We&apos;ll send a 6-digit verification code to your
                        email.
                      </p>
                    </div>
                    <div>
                      <label
                        htmlFor="fp-email"
                        className="block text-sm font-semibold text-[#222222] mb-1.5"
                      >
                        Email address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#6B6B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="fp-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Enter your registered email"
                          className="w-full rounded-lg border border-[#D8D5CE] bg-white pl-10 pr-4 py-3 text-[15px] text-[#222222] placeholder:text-[#8E8E87] outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
                        />
                      </div>
                    </div>
                    {/* Security Captcha */}
                    <CaptchaBox
                      value={captchaText}
                      onChange={setCaptchaText}
                      onCaptchaLoad={handleCaptchaLoad}
                      refreshTrigger={captchaRefresh}
                    />

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1F4D3A] px-5 py-3.5 text-[15px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#16382A] disabled:opacity-60"
                    >
                      <span>
                        {loading ? 'Sending...' : 'Send Verification Code'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}

                {/* Stage 2: OTP */}
                {step === 2 && (
                  <form onSubmit={handleVerifyOtp} className="space-y-6">
                    <div>
                      <h2 className="font-heading text-[1.9rem] font-bold text-[#222222]">
                        Verify your email
                      </h2>
                      <span className="mt-1.5 block h-[3px] w-12 bg-[#B5563A] rounded-full" />
                      <p className="mt-2.5 text-sm text-[#4F4F49]">
                        Enter the 6-digit code we sent to{' '}
                        <span className="font-bold text-[#222222]">
                          {email}
                        </span>
                        .
                      </p>
                    </div>

                    <OtpInput value={otp} onChange={setOtp} />

                    <p className="text-center text-sm text-[#4F4F49]">
                      Didn&apos;t receive the code?{' '}
                      {secondsLeft > 0 ? (
                        <span className="font-medium">
                          Resend code ({secondsLeft}s)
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
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1F4D3A] px-5 py-3.5 text-[15px] font-semibold text-[#FAF8F4] hover:bg-[#16382A] disabled:opacity-60"
                    >
                      <span>{loading ? 'Verifying...' : 'Verify Code'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}

                {/* Stage 3: New Password */}
                {step === 3 && (
                  <form onSubmit={handleResetPassword} className="space-y-4">
                    <div>
                      <h2 className="font-heading text-[1.9rem] font-bold text-[#222222]">
                        Create new password
                      </h2>
                      <span className="mt-1.5 block h-[3px] w-12 bg-[#B5563A] rounded-full" />
                    </div>

                    <div>
                      <label
                        htmlFor="new-password"
                        className="block text-sm font-semibold text-[#222222] mb-1.5"
                      >
                        New password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#6B6B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="new-password"
                          type={showPassword ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Enter new password"
                          className="w-full rounded-lg border border-[#D8D5CE] bg-white pl-10 pr-11 py-2.5 text-[15px] text-[#222222] placeholder:text-[#8E8E87] outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label="Toggle password visibility"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6B65]"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="confirm-new-password"
                        className="block text-sm font-semibold text-[#222222] mb-1.5"
                      >
                        Confirm password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#6B6B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="confirm-new-password"
                          type={showPassword ? 'text' : 'password'}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Confirm new password"
                          className="w-full rounded-lg border border-[#D8D5CE] bg-white pl-10 pr-4 py-2.5 text-[15px] text-[#222222] placeholder:text-[#8E8E87] outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
                        />
                      </div>
                    </div>

                    <ul className="space-y-1 pt-1 text-xs">
                      <li
                        className={`flex items-center gap-2 ${
                          hasMinLen ? 'text-[#1F4D3A] font-medium' : 'text-[#6B6B65]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>At least 8 characters</span>
                      </li>
                      <li
                        className={`flex items-center gap-2 ${
                          hasNumber ? 'text-[#1F4D3A] font-medium' : 'text-[#6B6B65]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Includes a number (0–9)</span>
                      </li>
                      <li
                        className={`flex items-center gap-2 ${
                          hasLetter ? 'text-[#1F4D3A] font-medium' : 'text-[#6B6B65]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Includes a letter (A–Z or a–z)</span>
                      </li>
                    </ul>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1F4D3A] px-5 py-3 text-[15px] font-semibold text-[#FAF8F4] hover:bg-[#16382A] disabled:opacity-60"
                    >
                      <span>{loading ? 'Updating...' : 'Update Password'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Subtle Bottom Wave Accent */}
      <svg
        viewBox="0 0 1440 120"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 left-0 w-full h-16 sm:h-20"
        aria-hidden="true"
      >
        <path
          d="M0 40C180 20 320 95 560 95C820 95 980 70 1180 85C1300 94 1390 50 1440 20V120H0V40Z"
          fill="#DCE9D9"
          fillOpacity="0.65"
        />
        <path
          d="M0 78C200 50 380 115 680 110C960 105 1180 80 1440 52V120H0V78Z"
          fill="#1F4D3A"
        />
      </svg>
    </div>
  )
}

export default ForgotPasswordPage
