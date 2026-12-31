// Offline orthographic render. Oblique gas bands and a particulate ring plane share a single light.
import sharp from 'sharp'
const W = 2400,
  H = 1400,
  R = 535
const out = Buffer.alloc(W * H * 4)
let seed = 741
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const table = Float32Array.from({ length: 65536 }, () => random() - 0.5)
const clamp = (x) => Math.max(0, Math.min(1, x))
const smooth = (x) => x * x * (3 - 2 * x)
const mix = (x, y, t) => x + (y - x) * t
function noise(u, v) {
  let i = Math.floor(u),
    j = Math.floor(v)
  let x = smooth(u - i),
    y = smooth(v - j)
  const a = (i * 251 + j * 919) & 65535
  return mix(
    mix(table[a], table[(a + 251) & 65535], x),
    mix(table[(a + 919) & 65535], table[(a + 1170) & 65535], x),
    y,
  )
}
function clouds(x, y) {
  let f = 0
  for (let k = 1; k <= 128; k *= 2) f += noise(x * k, y * k) / k ** 0.72
  return f
}
const tilt = 0.285,
  c = Math.cos(tilt),
  s = Math.sin(tilt),
  slope = 0.215
const sun = [-0.86, -0.405, -0.31]
const dot = (x, y, z) => x * sun[0] + y * sun[1] + z * sun[2]
for (let row = 0; row < H; row++)
  for (let col = 0; col < W; col++) {
    const X = (col - W / 2) / R,
      Y = (row - H / 2) / R
    const x = c * X - s * Y,
      y = s * X + c * Y
    const r = Math.sqrt(x * x + y * y)
    const z = Math.sqrt(Math.max(0, 1 - r * r))
    const light = dot(x, y, z)
    const rim = Math.exp(-Math.abs(r - 1) * 77)
    const air = clamp(light + 0.15) ** 1.7
    let a = clamp(air * (Math.exp(-Math.abs(r - 1) * 7) * 0.55 + rim * 0.95)),
      red = 255,
      green = 95 + rim * 90,
      blue = 22 + rim * 64
    if (r < 1) {
      a = 1
      let u = Math.atan2(x, z),
        v = Math.asin(clamp((y * 0.977 - z * slope + 1) / 2) * 2 - 1)
      v += 0.035 * clouds(u * 3, v * 8) + 0.008 * clouds(14 * u, v * 35)
      const f = clouds(u * 1.5, v * 37) + 0.5 * clouds(u * 9, v * 156)
      const layer = clamp(0.57 + noise(v * 12, 4) + f * 0.86 + 0.08 * Math.sin(v * 180))
      const grain = random() - 0.5
      const band = clamp(0.25 + layer * 0.85 + grain * 0.105)
      const fall = clamp(light + 0.028) ** 0.61
      const fire = air * (rim * 1.7 + 0.55 * Math.exp(-z * 3))
      const reflected = clamp(x * 0.8 + y * 0.6) ** 3 * 0.11
      let shadow = 1
      const t = (y - slope * z) / (slope * sun[2] - sun[1])
      const d = Math.hypot(x + t * sun[0], z + t * sun[2])
      if (t > 0 && d > 1.34 && d < 1.89) shadow = 0.36
      const lit = fall * shadow * (0.69 + band * 0.71) + reflected + (0.033 + 0.045 * rim)
      red = 7 + lit * (158 + 103 * band) + fire * 340
      green = 5 + lit * (36 + 136 * band ** 2) + fire * 184
      blue = 6 + lit * (9 + 112 * band ** 3) + fire * 97
    }
    const depth = y / slope,
      d = Math.hypot(x, depth)
    if (d > 1.21 && d < 2.22 && (r > 1 || depth > z)) {
      const shadow =
        dot(x, y, depth) < 0
          ? clamp((Math.sqrt(Math.max(0, d * d - dot(x, y, depth) ** 2)) - 0.96) * 15)
          : 1
      const stripes = noise(d * 850, 1) * 0.36 + noise(d * 142, 3) * 0.49 + noise(d * 49, 2) * 0.65
      const opacity = clamp(
        (d < 1.45
          ? 0.16
          : d < 1.79
            ? 0.81
            : d < 1.83
              ? 0.035
              : d < 2.035
                ? 0.42
                : d < 2.048
                  ? 0.94
                  : 0.062) *
          (1 + stripes + (random() - 0.5) * 0.6),
      )
      const n = opacity + a * (1 - opacity)
      const illumination = (0.16 + 0.84 * shadow) * (0.86 + stripes * 0.41 + 0.1 * random())
      red = mix(red, 255 * illumination, opacity / n)
      green = mix(green, (171 + stripes * 55) * illumination, opacity / n)
      blue = mix(blue, (108 + stripes * 65) * illumination, opacity / n)
      a = n
    }
    let i = (row * W + col) * 4
    for (const channel of [red, green, blue, 255 * a]) out[i++] = Math.round(255 * clamp(channel / 255))
  }
await sharp(out, { raw: { width: W, height: H, channels: 4 } })
  .resize(900)
  .webp({ quality: 90, alphaQuality: 88 })
  .toFile('src/saturn.webp')
