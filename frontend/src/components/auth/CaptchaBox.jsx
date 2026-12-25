import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, ShieldCheck } from 'lucide-react'
import api from '../../lib/api'

function CaptchaBox({ value, onChange, onCaptchaLoad, refreshTrigger = 0 }) {
  const [svg, setSvg] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(30)
  const [loading, setLoading] = useState(false)

  const loadCaptcha = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get('/auth/captcha')
      setSvg(res.data.svg || '')
      setSecondsLeft(res.data.expiresIn || 30)
      onCaptchaLoad(res.data.captchaId)
      onChange('')
    } catch {
      setSvg('')
      setSecondsLeft(30)
    } finally {
      setLoading(false)
    }
  }, [onCaptchaLoad, onChange])

  useEffect(() => {
    loadCaptcha()
  }, [loadCaptcha, refreshTrigger])

  // Auto-refresh captcha every 30 seconds
  useEffect(() => {
    if (loading) return
    if (secondsLeft <= 0) {
      loadCaptcha()
      return
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [secondsLeft, loading, loadCaptcha])

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-1.5 text-sm font-semibold text-[#222222]">
          <ShieldCheck className="w-4 h-4 text-[#1F4D3A]" />
          <span>Security Captcha</span>
        </label>
        <span className="text-[11.5px] font-medium text-[#6B6B65]">
          Auto-refresh in{' '}
          <span className="font-bold text-[#B5563A]">{secondsLeft}s</span>
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <div
          className="h-[44px] w-[180px] shrink-0 rounded-lg border border-[#D8D5CE] bg-[#F3F5F0] overflow-hidden flex items-center justify-center select-none"
          dangerouslySetInnerHTML={{
            __html:
              svg ||
              '<span style="font-size:12px;color:#6B6B65;">Loading...</span>',
          }}
        />
        <button
          type="button"
          onClick={loadCaptcha}
          disabled={loading}
          title="Refresh captcha"
          aria-label="Refresh captcha"
          className="h-[44px] w-[44px] shrink-0 rounded-lg border border-[#D8D5CE] bg-white text-[#1F4D3A] flex items-center justify-center hover:bg-[#EFF4EC] transition-colors cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Type code"
          maxLength={6}
          autoComplete="off"
          className="flex-1 min-w-0 h-[44px] rounded-lg border border-[#D8D5CE] bg-white px-3 text-[14.5px] font-medium tracking-wider text-[#222222] placeholder:text-[#8E8E87] placeholder:tracking-normal outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15"
        />
      </div>
    </div>
  )
}

export default CaptchaBox
