import './Spuddy.css'

export type Mood = 'idle' | 'thinking' | 'talking'

const INK = '#241a2e'

/** Spuddy: our own smug potato. Blinks when idle, wobbles while thinking, flaps its mouth while talking. */
export function Spuddy({ mood }: { mood: Mood }) {
  return (
    <svg
      className={`spuddy spuddy--${mood}`}
      viewBox="0 0 220 250"
      role="img"
      aria-label={
        mood === 'thinking' ? 'Spuddy is thinking very hard' : 'Spuddy, a smug potato'
      }
    >
      <defs>
        <radialGradient id="spuddy-skin" cx="38%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#f6c987" />
          <stop offset="50%" stopColor="#dc9d58" />
          <stop offset="100%" stopColor="#b0733a" />
        </radialGradient>
        <clipPath id="spuddy-eye-left">
          <ellipse cx="82" cy="110" rx="24" ry="27" />
        </clipPath>
        <clipPath id="spuddy-eye-right">
          <ellipse cx="142" cy="104" rx="24" ry="27" />
        </clipPath>
      </defs>

      <ellipse className="spuddy__shadow" cx="110" cy="238" rx="64" ry="8" />

      <g className="spuddy__body">
        <path
          d="M110 20 C152 15 190 44 198 94 C205 136 198 178 172 206 C148 232 100 238 66 220 C32 202 17 162 21 120 C25 76 52 25 110 20 Z"
          fill="url(#spuddy-skin)"
          stroke={INK}
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <ellipse cx="76" cy="58" rx="22" ry="11" fill="#fff" opacity="0.25" transform="rotate(-30 76 58)" />

        {/* The potato's own "eyes": little dark dimples. */}
        <g fill="#8f5a2b" opacity="0.75">
          <ellipse cx="152" cy="52" rx="5" ry="3" />
          <ellipse cx="44" cy="150" rx="4" ry="6" />
          <ellipse cx="176" cy="160" rx="6" ry="3.5" />
          <ellipse cx="88" cy="206" rx="5" ry="3" />
          <ellipse cx="186" cy="110" rx="3" ry="4.5" />
        </g>

        <g fill="#ff7a8a" opacity="0.45">
          <ellipse cx="56" cy="148" rx="13" ry="7" />
          <ellipse cx="170" cy="142" rx="13" ry="7" />
        </g>

        <g className="spuddy__brows" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M60 74 Q82 68 102 76" />
          <path d="M122 62 Q144 48 166 60" />
        </g>

        <Eye side="left" cx={82} cy={110} tilt={-7} />
        <Eye side="right" cx={142} cy={104} tilt={9} />

        <g className="spuddy__smirk" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M90 164 Q114 176 140 156" />
          <path d="M136 152 Q143 155 146 149" />
        </g>
        <g className="spuddy__mouth">
          <ellipse cx="115" cy="164" rx="17" ry="12" fill="#3b1a0c" stroke={INK} strokeWidth="4" />
          <ellipse cx="115" cy="170" rx="9" ry="4" fill="#e86a7a" />
        </g>
      </g>
    </svg>
  )
}

function Eye({ side, cx, cy, tilt }: { side: 'left' | 'right'; cx: number; cy: number; tilt: number }) {
  return (
    <g className="spuddy__eye">
      <g clipPath={`url(#spuddy-eye-${side})`}>
        <ellipse cx={cx} cy={cy} rx="24" ry="27" fill="#fffdf7" />
        <g className="spuddy__pupil">
          <circle cx={cx + 4} cy={cy + 6} r="10" fill={INK} />
          <circle cx={cx + 8} cy={cy + 2} r="3.5" fill="#fff" />
        </g>
        {/* Heavy, smug eyelid. Slides down to blink. */}
        <g className="spuddy__lid" style={{ rotate: `${tilt}deg` }}>
          <rect x={cx - 32} y={cy - 27 - 56} width="64" height="56" fill="#d8954f" />
          <line x1={cx - 32} y1={cy - 27} x2={cx + 32} y2={cy - 27} stroke={INK} strokeWidth="4" />
        </g>
      </g>
      <ellipse cx={cx} cy={cy} rx="24" ry="27" fill="none" stroke={INK} strokeWidth="4" />
    </g>
  )
}
