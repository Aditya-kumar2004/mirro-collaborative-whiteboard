import { useRef } from 'react'

function OtpInput({ value, onChange }) {
  const inputsRef = useRef([])
  const digits = value.padEnd(6, '').slice(0, 6).split('')

  function handleChange(index, e) {
    const raw = e.target.value.replace(/\D/g, '')
    if (!raw) {
      const next = [...digits]
      next[index] = ''
      onChange(next.join('').trimEnd())
      return
    }

    const next = [...digits]
    next[index] = raw[raw.length - 1]
    onChange(next.join(''))

    if (index < 5) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  function handleKeyDown(index, e) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus()
    }
  }

  function handlePaste(e) {
    const pasted = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, 6)
    if (pasted) {
      e.preventDefault()
      onChange(pasted)
      const targetIndex = Math.min(pasted.length, 5)
      inputsRef.current[targetIndex]?.focus()
    }
  }

  return (
    <div className="flex items-center justify-between gap-2 sm:gap-3" onPaste={handlePaste}>
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digits[index] === ' ' ? '' : digits[index] || ''}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          aria-label={`OTP digit ${index + 1}`}
          className="w-11 h-12 sm:w-12 sm:h-13 rounded-lg border border-[#D8D5CE] bg-white text-center text-lg font-bold text-[#222222] outline-none focus:border-[#1F4D3A] focus:ring-2 focus:ring-[#1F4D3A]/15 transition-all"
        />
      ))}
    </div>
  )
}

export default OtpInput
