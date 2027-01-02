import { memo, useLayoutEffect, useRef } from 'react'
// One static paint per viewport, capped for high-DPI phones and large monitors.
export const Sky = memo(function Sky({ embedded = false }: { embedded?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current!
    const context = canvas.getContext('2d')
    if (!context) return
    const ctx = context
    let previous = ''
    function paint() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight,
        mobile = w < 620
      const r = Math.min(devicePixelRatio, 1.5, Math.sqrt(2400000 / Math.max(1, w * h)))
      const size = [w, h, r].join(':')
      if (!w || !h || size === previous) return
      previous = size
      canvas.width = w * r
      canvas.height = h * r
      ctx.scale(r, r)
      let seed = 3257
      const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296

      for (let i = 0; i < Math.floor((w * h) / 165); i++) {
        let x = rand(),
          v = rand() + rand() + rand() - 1.5,
          y = 0.99 - x * 0.96 + Math.sin(x * 7.5) * 0.085 + v * 0.23
        if (y < 0 || y > 1) continue
        let alpha = (0.07 + rand() * 0.41) * Math.exp(-Math.abs(v) * 2)
        ctx.fillStyle = 'rgba(255,179,125,' + alpha + ')'
        ctx.fillRect(x * w, y * h, rand() * 1.45, 0.85)
      }
      const dot = (x: number, y: number, size: number, opacity: number, flare = false) => {
        const tint = rand() > 0.47 ? '255,215,178' : '255,145,78'
        if (size > 0.87 || flare) {
          const reach = size * (flare ? 10 : 4)
          const g = ctx.createRadialGradient(x, y, 0, x, y, reach)
          g.addColorStop(0, 'rgba(255,142,65,' + opacity * 0.52 + ')')
          g.addColorStop(0.25, 'rgba(255,119,43,' + opacity * 0.15 + ')')
          g.addColorStop(1, 'rgba(255,100,40,0)')
          ctx.fillStyle = g
          ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2)
        }
        if (flare) {
          ctx.fillStyle = 'rgba(255,203,148,.67)'
          ctx.beginPath()
          for (let i = 0; i < 8; i++) {
            let a = (i * Math.PI) / 4,
              l = size * (i % 2 ? 0.55 : i % 4 ? 5 : 3.6)
            ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l)
          }
          ctx.closePath()
          ctx.fill()
        }
        ctx.fillStyle = 'rgba(' + (flare ? '255,246,222' : tint) + ',' + opacity + ')'
        ctx.beginPath()
        ctx.arc(x, y, size, 0, Math.PI * 2)
        ctx.fill()
      }
      for (let i = 0; i < (w * h) / (mobile ? 900 : 1170); i++) {
        let u = rand(),
          v = rand(),
          z = rand()
        if (i % 2 === 0) v = (mobile ? 0.67 : 0.92) - u * 0.86 + (rand() + rand() + rand() - 1.5) * 0.235
        if (v < 0 || v > 1) continue
        let dim = mobile ? (v < 0.2 ? 0.18 : v > 0.56 ? 0.42 : 1) : u < 0.42 && v < 0.24 ? 0.2 : 1
        dot(u * w, v * h, 0.32 + 0.86 * z ** 5, (0.3 + 0.6 * rand()) * dim)
      }
      for (const [x, y, k] of mobile
        ? [
            [0.135, 0.309, 0.87],
            [0.869, 0.47, 1.07],
            [0.78, 0.241, 0.68],
          ]
        : [
            [0.447, 0.163, 0.97],
            [0.685, 0.13, 1.14],
            [0.828, 0.193, 0.74],
            [0.938, 0.109, 0.94],
            [0.47, 0.54, 0.82],
            [0.703, 0.515, 1.11],
            [0.204, 0.604, 0.82],
            [0.589, 0.053, 0.72],
          ]) {
        dot(x * w, y * h, k, 0.99, true)
      }
    }
    paint()
    let timer = 0
    const resize = () => {
      clearTimeout(timer)
      timer = window.setTimeout(paint, 150)
    }
    window.addEventListener('resize', resize)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', resize)
    }
  }, [])
  return <canvas ref={ref} className={embedded ? 'stars' : 'landscape'} aria-hidden="true" />
})
export function Vessel({ level }: { level: number }) {
  return (
    <svg className="glass" viewBox="0 0 94 138" aria-hidden="true">
      <defs>
        <linearGradient id="crystal">
          <stop stopColor="#fff" stopOpacity=".48" />
          <stop offset=".07" stopColor="#fff" stopOpacity=".07" />
          <stop offset=".16" stopColor="#fff" stopOpacity=".24" />
          <stop offset=".39" stopColor="#fff" stopOpacity="0" />
          <stop offset=".84" stopColor="#96d5ff" stopOpacity=".07" />
          <stop offset=".95" stopColor="#d6e9ff" stopOpacity=".4" />
          <stop offset="1" stopColor="#fff" stopOpacity=".12" />
        </linearGradient>
        <linearGradient id="liquid" x2=".16" y2="1">
          <stop stopColor="#9aeaff" />
          <stop offset=".32" stopColor="#54b6f2" />
          <stop offset=".77" stopColor="#227bc8" />
          <stop offset="1" stopColor="#08437f" />
        </linearGradient>
        <linearGradient id="depth">
          <stop stopColor="#023e86" stopOpacity=".82" />
          <stop offset=".12" stopColor="#73eaff" stopOpacity=".45" />
          <stop offset=".33" stopColor="#0765cb" stopOpacity=".2" />
          <stop offset=".66" stopColor="#04398a" stopOpacity=".56" />
          <stop offset=".88" stopColor="#81eaff" stopOpacity=".45" />
          <stop offset="1" stopColor="#002e64" stopOpacity=".9" />
        </linearGradient>
        <radialGradient id="surface" cy=".42" r=".58">
          <stop stopColor="#2067a3" />
          <stop offset=".75" stopColor="#69d4ff" />
          <stop offset="1" stopColor="#cff9ff" />
        </radialGradient>
        <linearGradient id="foot" x2="0" y2="1">
          <stop stopColor="#5496c7" />
          <stop offset=".45" stopColor="#193044" />
          <stop offset=".8" stopColor="#98cced" />
          <stop offset="1" stopColor="#273647" />
        </linearGradient>
        <clipPath id="cup15">
          <path d="M10 10 L17 121 Q47 130 77 121 L84 10Z" />
        </clipPath>
      </defs>
      <ellipse cx="47" cy="131" rx="32" ry="5" fill="#0006" />
      <path
        d="M13 119Q47 128 81 119L80 129Q47 138 14 129Z"
        fill="url(#foot)"
        stroke="#ebf8ff"
        strokeWidth=".7"
      />
      <ellipse cx="47" cy="10" rx="39" ry="6" stroke="#fff9" fill="#fff1" />
      <g clipPath="url(#cup15)">
        <g
          className="level"
          style={{ transform: 'translateY(' + (level ? 125 - 104 * level : 135) + 'px)' }}
        >
          <path d="M5 0Q35 -5 55 1T92 0V140H5Z" fill="url(#liquid)" />
          <path d="M5 0Q35 -5 55 1T92 0V140H5Z" fill="url(#depth)" />
          <ellipse
            cx="47"
            cy="0"
            rx="38"
            ry="4.8"
            fill="url(#surface)"
            stroke="#e4faff"
            strokeWidth="1.2"
          />
          <path d="M9 0Q22 6 40 2T84 0" stroke="#fff" strokeOpacity=".8" fill="none" />
          {Array.from({ length: 20 }, (_, i) => (
            <circle
              key={i}
              cx={19 + ((i * 23) % 56)}
              cy={7 + ((i * 17) % 58)}
              r={(i % 4) * 0.19 + 0.23}
              fill="#fff8"
            />
          ))}
        </g>
      </g>
      <path
        d="M8 10L14 128Q47 137 80 128L86 10Q47 19 8 10Z"
        stroke="#f4f8ffb8"
        strokeWidth="1.2"
        fill="url(#crystal)"
      />
      <path d="M12 13L19 120M80 13L75 121" stroke="#e8f6ff9c" strokeWidth="1.5" />
      <path d="M14 16L20 114 M77 45L73 118" stroke="#fff7" strokeWidth=".85" />
      <path d="M19 118Q39 129 76 118" stroke="#b4eaffaa" fill="none" strokeWidth="2" />
      <path d="M21 17L25 78" stroke="#fff6" strokeWidth="3.5" />
      <path d="M15 124Q47 133 79 124" stroke="#fff9" fill="none" />
      <ellipse cx="47" cy="10" rx="39" ry="5" stroke="#fff9" strokeWidth="1.2" fill="none" />
    </svg>
  )
}
const dust = Array.from({ length: 175 }, (_, j) => {
  const a = j * 2.4,
    d = 124 + Math.pow(((j * 79) % 173) / 173, 2) * 83
  return (
    <circle
      key={j}
      cx={220 + d * Math.cos(a)}
      cy={158 + 0.81 * d * Math.sin(a)}
      r={j % 11 === 0 ? 1 : 0.57}
      fill={j % 7 === 0 ? '#ffd791bb' : '#ff935448'}
    />
  )
})
export const Orbit = memo(function Orbit({ value, rest }: { value: number | null; rest: boolean }) {
  const p = Math.round(value ?? 0)
  const theta = (((Math.ceil(p / 25) - 1) * 90 - 86 + 82 * ((p % 25 || 25) / 25)) * Math.PI) / 180
  const message = rest ? 'Rest day' : value === null ? 'No commitments' : 100 - p + ' pts remaining'
  return (
    <svg
      className="orbit-score"
      viewBox="0 0 440 320"
      role="img"
      aria-label={'Discipline ' + (value === null ? '' : p + '% ') + message}
    >
      <defs>
        <linearGradient id="brass" x1="0" x2=".76" y2="1">
          {[
            '#6c4027',
            '#ffe9c6',
            '#8d5631',
            '#2b1816',
            '#bf7241',
            '#4f2714',
            '#170e0b',
            '#e69a66',
            '#2a1a16',
          ].map((color, i) => (
            <stop key={i} offset={i / 8} stopColor={color} />
          ))}
        </linearGradient>
        <radialGradient id="core" cx=".43" cy=".28" r=".75">
          <stop stopColor="#312727" />
          <stop offset=".6" stopColor="#100c0e" />
          <stop offset=".9" stopColor="#150e0c" />
          <stop offset="1" stopColor="#543022" />
        </radialGradient>
        <radialGradient id="ambient">
          <stop stopColor="#ff591480" />
          <stop offset=".64" stopColor="#fc5a153a" />
          <stop offset="1" stopColor="#ff601100" />
        </radialGradient>
        <linearGradient id="dormant" x1="0" x2="1" y2=".9">
          <stop stopColor="#4d3c34" />
          <stop offset=".7" stopColor="#342927" />
          <stop offset="1" stopColor="#745748" />
        </linearGradient>
        <linearGradient id="bevel" x2=".25" y2="1">
          <stop stopColor="#ffceaaad" />
          <stop offset=".42" stopColor="#a1472333" />
          <stop offset=".75" stopColor="#512e1a66" />
          <stop offset="1" stopColor="#ffaf76aa" />
        </linearGradient>
        <linearGradient id="glassface" x2=".33" y2="1">
          <stop stopColor="#ffffff18" />
          <stop offset="1" stopColor="#ffffff00" />
        </linearGradient>
        <filter id="haze" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>
      <ellipse cx="220" cy="158" rx="212" ry="165" fill="url(#ambient)" />
      {dust}
      <g fill="none" stroke="#ff92507a" strokeWidth=".72" transform="rotate(-24 220 158)">
        <ellipse cx="220" cy="158" rx="217" ry="61" />
        <ellipse cx="220" cy="158" rx="204" ry="55" strokeDasharray="2 5" />
      </g>
      <circle cx="220" cy="158" r="133" stroke="url(#brass)" strokeWidth="5" fill="#120d0d" />
      <circle
        cx="220"
        cy="158"
        r="133"
        stroke="#0008"
        strokeWidth="4"
        strokeDasharray=".7 2"
        fill="none"
      />
      <circle cx="220" cy="158" r="130" stroke="#ffedcc91" strokeWidth=".7" fill="none" />
      <circle cx="220" cy="158" r="129" fill="#130c09a3" stroke="url(#bevel)" strokeWidth="1.1" />
      <circle cx="220" cy="158" r="123" fill="url(#core)" stroke="#ffc09238" />
      {[0, 1, 2, 3].map((i) => {
        const fraction = Math.min(1, Math.max(0, p / 25 - i))
        const arc = (stroke: string, width: number, amount = 1, blur = false) => (
          <circle
            cx="220"
            cy="158"
            r="115"
            pathLength="360"
            stroke={stroke}
            strokeWidth={width}
            strokeLinecap="round"
            strokeDasharray={82 * amount + ' 360'}
            fill="none"
            filter={blur ? 'url(#haze)' : undefined}
            opacity={blur ? 0.75 : 1}
          />
        )
        return (
          <g key={i} transform={'rotate(' + (-86 + i * 90) + ' 220 158)'}>
            {arc('#0e0907', 13)}
            {arc('url(#dormant)', 10)}
            {arc('#ffffff1b', 1)}
            {fraction > 0 && (
              <>
                {arc('#ff4f00', 26, fraction, true)}
                {arc('#ff6718', 12, fraction)}
                {arc('#ffb568', 7, fraction)}
                {arc('#fff4c4', 2.6, fraction)}
              </>
            )}
          </g>
        )
      })}
      <circle cx="220" cy="158" r="106.5" fill="none" stroke="url(#bevel)" />
      {Array.from({ length: 120 }, (_, j) => (
        <path
          key={j}
          transform={'rotate(' + j * 3 + ' 220 158)'}
          d={'M220 55v' + (j % 5 === 0 ? 6 : 3)}
          stroke={j < p * 1.2 ? '#ffad69' : '#ffffff38'}
        />
      ))}
      <path d="M123 153A97 97 0 0 1 302 108 Q201 99 123 169Z" fill="url(#glassface)" />
      {p > 0 && (
        <g
          transform={
            'translate(' + (220 + 115 * Math.cos(theta)) + ' ' + (158 + 115 * Math.sin(theta)) + ')'
          }
        >
          <circle r="12" fill="#ffad6855" />
          <circle r="7" fill="url(#brass)" stroke="#ffac73" />
          <circle r="5" fill="#fff4cf" />
        </g>
      )}
      <g textAnchor="middle" fill="#fff7f1" fontWeight="560">
        <path d="M212 87h16m-8 -4v8" stroke="#ffb579" strokeWidth="1" opacity=".8" />
        <text x="220" y="111" fontSize="11" letterSpacing="2" fill="#ffc094">
          DISCIPLINE
        </text>
        <text x="215" y="178" fontSize={p === 100 ? 63 : 76} fontWeight="630" letterSpacing="-5">
          {value === null ? '—' : p}
          {value !== null && (
            <tspan dy="-24" fontSize="30" letterSpacing="-1">
              %
            </tspan>
          )}
        </text>
        <text x="220" y="206" fontSize="13.5" fill="#ecdbd1">
          {message}
        </text>
        {['Body', 'Mind', 'Work', 'Habits'].map((label, i) => (
          <text key={label} x={[220, 389, 220, 51][i]} y={[15, 163, 314, 163][i]} fontSize="14.5">
            {label}
          </text>
        ))}
      </g>
    </svg>
  )
})
