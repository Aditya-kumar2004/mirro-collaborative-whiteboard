function AuthIllustration({ variant = 'laptop-lock' }) {
  return (
    <div className="w-[210px] h-[165px] sm:w-[240px] sm:h-[185px] select-none" aria-hidden="true">
      {variant === 'laptop-lock' && (
        <svg viewBox="0 0 260 190" fill="none" className="w-full h-full">
          {/* Pale halo */}
          <circle cx="130" cy="100" r="76" fill="#F0EEE8" />
          {/* Leaves left */}
          <path
            d="M66 150C40 132 32 104 38 86C58 98 70 124 66 150Z"
            fill="#DCE9D9"
          />
          <path
            d="M64 150C38 148 18 134 16 118C34 114 54 128 64 150Z"
            fill="#B7D1B2"
          />
          {/* Leaves right */}
          <path
            d="M196 150C222 132 230 104 224 86C204 98 192 124 196 150Z"
            fill="#DCE9D9"
          />
          <path
            d="M198 150C224 148 244 134 246 118C228 114 208 128 198 150Z"
            fill="#B7D1B2"
          />
          {/* Terracotta burst */}
          <path
            d="M198 54L208 36M212 62L230 48M218 76L238 72"
            stroke="#B5563A"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Laptop screen */}
          <rect
            x="66"
            y="54"
            width="128"
            height="86"
            rx="10"
            fill="#1F4D3A"
          />
          <rect x="75" y="63" width="110" height="68" rx="4" fill="#FAF8F4" />
          {/* Padlock on screen */}
          <path
            d="M118 96V86C118 79.37 123.37 74 130 74C136.63 74 142 79.37 142 86V96"
            stroke="#1F4D3A"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect x="110" y="94" width="40" height="28" rx="6" fill="#1F4D3A" />
          <circle cx="130" cy="106" r="3.5" fill="#FAF8F4" />
          <rect x="128.5" y="108" width="3" height="7" rx="1.5" fill="#FAF8F4" />
          {/* Laptop base */}
          <rect x="46" y="140" width="168" height="11" rx="5.5" fill="#1F4D3A" />
          <rect x="112" y="140" width="36" height="4" rx="2" fill="#DCE9D9" />
        </svg>
      )}

      {variant === 'envelope-otp' && (
        <svg viewBox="0 0 260 190" fill="none" className="w-full h-full">
          {/* Pale halo */}
          <circle cx="130" cy="102" r="76" fill="#F0EEE8" />
          {/* Leaves left */}
          <path
            d="M66 154C38 134 30 104 38 86C58 98 70 126 66 154Z"
            fill="#DCE9D9"
          />
          <path
            d="M62 154C36 152 16 138 14 120C34 116 54 132 62 154Z"
            fill="#B7D1B2"
          />
          {/* Leaves right */}
          <path
            d="M196 154C224 134 232 104 224 86C204 98 192 126 196 154Z"
            fill="#DCE9D9"
          />
          <path
            d="M200 154C226 152 246 138 248 120C228 116 208 132 200 154Z"
            fill="#B7D1B2"
          />
          {/* Terracotta burst */}
          <path
            d="M188 46L196 26M202 54L220 38M210 68L230 62"
            stroke="#B5563A"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Back flap */}
          <path
            d="M62 92L130 48L198 92V152H62V92Z"
            fill="#ECE8DF"
            stroke="#1F4D3A"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Rising OTP Card */}
          <rect
            x="78"
            y="58"
            width="104"
            height="68"
            rx="8"
            fill="#FFFFFF"
            stroke="#1F4D3A"
            strokeWidth="3.5"
          />
          {/* Five asterisks/dots */}
          {[96, 113, 130, 147, 164].map((x) => (
            <circle key={x} cx={x} cy="84" r="4.5" fill="#1F4D3A" />
          ))}
          {/* Front envelope flaps */}
          <path
            d="M62 94L130 134L198 94V152C198 156 194 160 190 160H70C66 160 62 156 62 152V94Z"
            fill="#ECE8DF"
            stroke="#1F4D3A"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M64 157L112 123M196 157L148 123"
            stroke="#1F4D3A"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      )}

      {variant === 'padlock-reset' && (
        <svg viewBox="0 0 260 190" fill="none" className="w-full h-full">
          {/* Pale halo */}
          <circle cx="130" cy="100" r="76" fill="#F0EEE8" />
          {/* Leaves left */}
          <path
            d="M74 152C44 130 34 98 44 76C64 90 78 122 74 152Z"
            fill="#B7D1B2"
          />
          <path
            d="M70 154C42 150 20 134 18 116C38 114 60 130 70 154Z"
            fill="#DCE9D9"
          />
          {/* Leaves right */}
          <path
            d="M188 152C216 132 226 102 218 82C200 94 186 124 188 152Z"
            fill="#DCE9D9"
          />
          {/* Terracotta burst */}
          <path
            d="M186 58L198 40M200 68L220 56M206 82L226 80"
            stroke="#B5563A"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Padlock shackle */}
          <path
            d="M100 92V66C100 49.43 113.43 36 130 36C146.57 36 160 49.43 160 66V92"
            stroke="#1F4D3A"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Padlock body */}
          <rect x="82" y="88" width="96" height="68" rx="14" fill="#1F4D3A" />
          {/* Keyhole */}
          <circle cx="130" cy="116" r="8" fill="#FAF8F4" />
          <rect x="126.5" y="120" width="7" height="16" rx="3.5" fill="#FAF8F4" />
          {/* Password pill */}
          <rect
            x="64"
            y="142"
            width="132"
            height="32"
            rx="16"
            fill="#FFFFFF"
            stroke="#1F4D3A"
            strokeWidth="3.5"
          />
          {[92, 111, 130, 149, 168].map((x) => (
            <circle key={x} cx={x} cy="158" r="4.5" fill="#1F4D3A" />
          ))}
        </svg>
      )}
    </div>
  )
}

export default AuthIllustration
