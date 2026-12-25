import crypto from 'crypto'

const CAPTCHA_CHARS =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
const CAPTCHA_LENGTH = 6
const CAPTCHA_TTL_MS = 35_000 // 30s UI timer + 5s grace window

interface CaptchaEntry {
  code: string
  expiresAt: number
}

const captchaStore = new Map<string, CaptchaEntry>()

function randomText(length: number): string {
  let result = ''
  for (let i = 0; i < length; i++) {
    result += CAPTCHA_CHARS[crypto.randomInt(0, CAPTCHA_CHARS.length)]
  }
  return result
}

function buildCaptchaSvg(code: string): string {
  const width = 180
  const height = 46
  const colors = ['#1F4D3A', '#B5563A', '#222222', '#16382A']

  const lines = Array.from({ length: 4 }, () => {
    const x1 = crypto.randomInt(0, width)
    const y1 = crypto.randomInt(0, height)
    const x2 = crypto.randomInt(0, width)
    const y2 = crypto.randomInt(0, height)
    const color = crypto.randomInt(0, 2) === 0 ? '#C9D6C5' : '#E2C6BA'
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.4" />`
  }).join('')

  const chars = code
    .split('')
    .map((ch, idx) => {
      const x = 18 + idx * 26
      const y = 30 + crypto.randomInt(-3, 4)
      const rotate = crypto.randomInt(-18, 19)
      const color = colors[crypto.randomInt(0, colors.length)]
      return `<text x="${x}" y="${y}" fill="${color}" font-family="Georgia, serif" font-size="22" font-weight="700" transform="rotate(${rotate} ${x} ${y})">${ch}</text>`
    })
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" rx="8" fill="#F3F5F0" />
    ${lines}
    ${chars}
  </svg>`
}

export function createCaptcha() {
  // Clean up expired entries
  const now = Date.now()
  for (const [id, entry] of captchaStore.entries()) {
    if (entry.expiresAt <= now) {
      captchaStore.delete(id)
    }
  }

  const captchaId = crypto.randomUUID()
  const code = randomText(CAPTCHA_LENGTH)

  captchaStore.set(captchaId, {
    code,
    expiresAt: now + CAPTCHA_TTL_MS,
  })

  return {
    captchaId,
    svg: buildCaptchaSvg(code),
    expiresIn: 30,
  }
}

export function verifyCaptcha(captchaId: string, userInput: string): {
  ok: boolean
  message?: string
} {
  const entry = captchaStore.get(captchaId)

  if (!entry) {
    return {
      ok: false,
      message: 'Captcha expired or invalid. Please refresh and try again.',
    }
  }

  // Single-use: always delete after checking
  captchaStore.delete(captchaId)

  if (entry.expiresAt <= Date.now()) {
    return {
      ok: false,
      message: 'Captcha expired. Please enter the new code.',
    }
  }

  // Case-sensitive match (0-9, a-z, A-Z)
  if (entry.code !== userInput.trim()) {
    return {
      ok: false,
      message: 'Incorrect captcha. Please check uppercase/lowercase letters.',
    }
  }

  return { ok: true }
}
