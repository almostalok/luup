const muscleMesh = []
function loft(rings, tone = 0, s = 1) {
  let prev = null
  for (let k = 0; k < rings.length; k++) {
    let [y, x, z, rx, rz] = rings[k],
      row = []
    for (let j = 0; j <= 24; j++) {
      let a = (j * Math.PI) / 12,
        co = Math.cos(a),
        si = Math.sin(a),
        u = rx * co,
        v = rz * si
      let f = rings[Math.min(k + 1, rings.length - 1)],
        b = rings[Math.max(0, k - 1)],
        dy = f[0] - b[0],
        nx = co / rx,
        nz = si / rz,
        ny = -(nx * (f[1] - b[1] + co * (f[3] - b[3])) + nz * (f[2] - b[2] + si * (f[4] - b[4]))) / dy,
        r = Math.hypot(nx, ny, nz)
      row.push([(x + u) * s, y, z + v, (nx * s) / r, ny / r, nz / r, tone])
      if (prev && j) {
        muscleMesh.push([prev[j - 1], prev[j], row[j]], [prev[j - 1], row[j], row[j - 1]])
      }
    }
    prev = row
  }
}
loft([
  [3, 0, -1, 1, 1],
  [4, 0, -1, 6, 6],
  [8, 0, 0, 10, 10],
  [14, 0, 0, 11, 11],
  [19, 0, 1, 10, 11],
  [24, 0, 2, 9, 9],
  [30, 0, 4, 6, 8],
  [32, 0, 5, 4, 5],
])
loft(
  [
    [23, 0, -2, 7, 7],
    [34, 0, -2, 8, 8],
    [39, 0, -2, 16, 10],
    [45, 0, -2, 27, 12],
    [54, 0, -1, 29, 14],
    [65, 0, 0, 26, 14],
    [78, 0, 0, 21, 12],
    [90, 0, 0, 18, 11],
    [101, 0, -1, 20, 12],
    [110, 0, -2, 22, 14],
    [119, 0, -1, 19, 13],
    [127, 0, 0, 8, 9],
  ],
  1,
)
for (let s of [-1, 1]) {
  let add = (r, t = 0) => loft(r, t, s)
  add(
    [
      [42, 14, 10, 7, 1],
      [45, 13, 10, 11, 4],
      [50, 13, 11, 12.5, 5],
      [56, 12.5, 11, 12, 6],
      [60, 11, 11, 10.5, 5],
      [62, 9, 11, 7, 2],
    ],
    'chest',
  )
  add([
    [65, 18, 7, 2, 1],
    [70, 16, 9, 5, 3],
    [82, 14, 9, 3, 3],
    [96, 12, 10, 1, 1],
  ])
  add([
    [75, 19, 6, 1, 1],
    [82, 17, 7, 3, 3],
    [93, 15, 9, 3, 2],
    [104, 11, 10, 1, 1],
  ])
  add(
    [
      [120, 21, 4, 2, 1],
      [133, 23, 5, 4, 6],
      [144, 22, 5, 4, 5],
      [158, 18, 6, 2, 1],
    ],
    'thighs',
  )
  add(
    [
      [135, 10, 5, 1, 1],
      [147, 10, 7, 4, 5],
      [155, 11, 7, 4, 5],
      [161, 13, 6, 2, 1],
    ],
    'thighs',
  )
  add([
    [161, 15, 7, 2, 1],
    [166, 15, 8, 4, 2],
    [171, 15, 6, 2, 1],
  ])
  add([
    [168, 19, 1, 1, 1],
    [184, 21, 2, 3, 5],
    [193, 21, 2, 3, 4],
    [217, 19, 1, 1, 1],
  ])
  add([
    [63, 37, 2, 2, 1],
    [70, 40, 1, 3, 6],
    [78, 41, 2, 2, 4],
    [84, 41, 2, 1, 1],
  ])
  add([
    [118, 8, 7, 1, 1],
    [128, 10, 9, 4, 4],
    [142, 14, 11, 2, 3],
    [150, 15, 9, 1, 1],
  ])
  add([
    [19, 10, 0, 1, 1],
    [21, 11, 0, 1.8, 2],
    [25, 10, 0, 1, 1],
  ])
  add([
    [33, 6, 1, 1, 1],
    [38, 8, 2, 2, 3],
    [44, 3, 9, 2, 1],
  ])
  add(
    [
      [40, 28, 0, 1, 1],
      [42, 28, 0, 5, 5],
      [44, 30, 0, 8, 9],
      [51, 31, 0, 10, 12],
      [59, 32, 1, 9, 10],
      [67, 33, 1, 6, 6],
      [71, 34, 0, 2, 2],
    ],
    'shoulders',
  )
  add([
    [53, 32, 0, 7, 7],
    [64, 35, -1, 8, 9],
    [76, 38, -2, 7, 8],
    [87, 41, -3, 5, 6],
    [96, 43, 0, 7, 8],
    [105, 46, 2, 6, 6],
    [119, 51, 6, 4, 4],
    [123, 52, 7, 4, 4],
    [129, 53, 9, 5, 4],
    [134, 54, 10, 4, 3],
  ])
  add(
    [
      [60, 33, 6, 2, 2],
      [68, 35, 6, 5, 6],
      [76, 38, 6, 5, 5],
      [84, 40, 2, 2, 2],
    ],
    'arms',
  )
  add(
    [
      [85, 42, 1, 2, 2],
      [92, 44, 3, 5, 6],
      [102, 47, 5, 5, 4],
      [116, 51, 8, 1, 1],
    ],
    0,
  )
  for (let j = 0; j < 4; j++) {
    let x = 50 + j * 2.3
    add([
      [131, x, 10, 1.25, 2],
      [137, x + 0.6, 11, 1, 1.7],
      [141 + (j === 1 ? 2 : 0), x, 10, 0.6, 1],
    ])
  }
  add([
    [124, 49, 9, 1, 2],
    [130, 48, 11, 1.6, 2],
    [135, 48, 12, 1, 1],
  ])
  for (let j = 0; j < 4; j++) {
    let y = 63 + j * 9
    add(
      [
        [y, 6, 11, 4, 1],
        [y + 3, 6, 12, 5.6, 3],
        [y + 8, 6, 12, 5, 2.7],
        [y + 10, 6, 11, 3, 1],
      ],
      'core',
    )
  }
  add(
    [
      [44, 16, -8, 8, 3],
      [54, 14, -11, 13, 6],
      [70, 12, -10, 11, 5],
      [88, 7, -8, 5, 3],
    ],
    'back',
  )
  add(
    [
      [102, 12, -6, 5, 3],
      [112, 12, -9, 11, 8],
      [121, 12, -9, 11, 8],
      [129, 13, -5, 9, 5],
    ],
    'glutes',
  )
  add([
    [101, 11, 0, 5, 6],
    [108, 12, 0, 9, 10],
    [113, 12, 0, 11, 12],
    [122, 13, 0, 12, 14],
    [137, 15, 1, 12, 14],
    [150, 16, 1, 10, 11],
    [162, 15, 2, 7, 8],
    [171, 15, 1, 6, 7],
    [184, 16, -2, 8, 9],
    [194, 16, -3, 8, 8],
    [212, 16, -3, 5, 5],
    [227, 16, -2, 4, 5],
    [232, 17, 2, 5, 9],
    [237, 18, 6, 7, 14],
    [240, 18, 7, 7, 14],
  ])
  add(
    [
      [115, 15, 6, 3, 3],
      [129, 17, 9, 8, 7],
      [139, 17, 10, 8, 6],
      [151, 16, 9, 6, 4],
      [160, 15, 6, 2, 3],
    ],
    'thighs',
  )
  add(
    [
      [168, 17, -4, 2, 2],
      [179, 17, -8, 6, 6],
      [191, 17, -8, 6, 6],
      [208, 16, -5, 2, 2],
    ],
    'calves',
  )
  add([
    [170, 16, 4, 2, 2],
    [184, 17, 4, 4, 4],
    [199, 16, 4, 3, 2],
    [220, 16, 2, 1, 1],
  ])
}
const verts = [...new Set(muscleMesh.flat())],
  ids3 = new Map(verts.map((v, i) => [v, i])),
  tri = muscleMesh.map((t) => t.map((v) => ids3.get(v)))

const surfaces = verts.map((v) => v[6])
let groups = null
function selectMuscles(selected) {
  if (groups === selected) return
  groups = selected
  const active = new Set(selected.split(' '))
  for (let i = 0; i < verts.length; i++) {
    const surface = surfaces[i]
    verts[i][6] = typeof surface === 'number' ? surface : active.has(surface) ? 2 : 0
  }
}
function renderAnatomy(el, theta, verts, tri) {
  const W = el.width,
    H = el.height,
    ctx = el.getContext('2d'),
    im = ctx.createImageData(W, H),
    pixels = im.data,
    zbuf = new Float32Array(W * H).fill(-1000),
    ct = Math.cos(theta),
    st = Math.sin(theta),
    scale = H / 248
  let vs = verts.map(([x, y, z, a, b, c, t]) => {
    let X = x * ct + z * st,
      Z = z * ct - x * st,
      A = a * ct + c * st,
      C = c * ct - a * st,
      li = Math.max(0, -0.52 * A - 0.48 * b + 0.69 * C),
      edge = (1 - Math.abs(C)) ** 2,
      shine = Math.max(0, -0.29 * A - 0.23 * b + 0.923 * C) ** 24,
      fill = 0.24 + 0.65 * li + 0.11 * Math.max(0, A)
    return [
      W / 2 + X * scale,
      (y + 3) * scale,
      Z,
      ...(t === 2 ? [255, 105, 37] : t === 1 ? [132, 113, 107] : [191, 175, 161]).map((v, j) =>
        Math.min(
          255,
          v * fill + shine * [94, 77, 61][j] + edge * [124, 60, 27][j] + (t === 2 ? [74, 16, 1][j] : 0),
        ),
      ),
    ]
  })
  for (let t of tri) {
    let a = vs[t[0]],
      b = vs[t[1]],
      c = vs[t[2]],
      x1 = b[0] - a[0],
      y1 = b[1] - a[1],
      x2 = c[0] - a[0],
      y2 = c[1] - a[1],
      d = x1 * y2 - x2 * y1
    if (Math.abs(d) < 0.001) continue
    let maxx = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0]))),
      maxy = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], c[1]))),
      minx = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])))
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= maxy; y++)
      for (let x = minx; x <= maxx; x++) {
        let u = ((x - a[0]) * y2 - (y - a[1]) * x2) / d,
          v = ((y - a[1]) * x1 - (x - a[0]) * y1) / d,
          r = 1 - u - v
        if (u < 0 || v < 0 || r < 0) continue
        let i = x + y * W,
          z = r * a[2] + u * b[2] + v * c[2]
        if (z < zbuf[i]) continue
        zbuf[i] = z
        for (let j = 0; j < 3; j++) pixels[i * 4 + j] = a[3 + j] * r + b[3 + j] * u + c[3 + j] * v
        pixels[i * 4 + 3] = 255
      }
  }
  ctx.putImageData(im, 0, 0)
}
function spin(el, draw, angle) {
  let last = 0,
    raf = 0
  const update = () => {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0
        draw(angle)
      })
  }
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId)
    last = e.clientX
  }
  el.onpointermove = (e) => {
    if (el.hasPointerCapture(e.pointerId)) {
      angle += (e.clientX - last) * 0.026
      last = e.clientX
      update()
    }
  }
  el.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) {
      e.preventDefault()
      angle = e.key === 'Home' ? 0 : angle + (e.key === 'ArrowRight' ? 0.25 : -0.25)
      update()
    }
  }
  draw(angle)
}
let boneMode = false,
  boneData,
  gpuRenderer,
  sharedCanvas = null,
  currentAngle = -0.29
function boneModel() {
  let vs = [],
    ix = []
  const unit = (v) => {
      let r = Math.hypot(...v) || 1
      return v.map((x) => x / r)
    },
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  function pipe(path, t = 3, s = 1, fac = 1) {
    let n = 10,
      base = vs.length,
      side
    for (let k = 0; k < path.length; k++) {
      let [x, y, z, r] = path[k],
        a = path[Math.max(0, k - 1)],
        b = path[Math.min(path.length - 1, k + 1)],
        axis = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
      if (!side) side = Math.abs(axis[2]) < 0.92 ? [0, 0, 1] : [1, 0, 0]
      let v = unit(cross(axis, side))
      side = unit(cross(v, axis))
      for (let j = 0; j < n; j++) {
        let u = (j * 6.283185) / n,
          dir = v.map((val, i) => val * Math.sin(u) + side[i] * Math.cos(u)),
          d = (b[3] - a[3]) / Math.max(0.01, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])),
          normal = unit(dir.map((val, i) => val - axis[i] * d))
        vs.push([
          (x + dir[0] * r) * s,
          y + dir[1] * r,
          z + dir[2] * r * fac,
          s * normal[0],
          normal[1],
          normal[2],
          t,
        ])
        if (k) {
          let a = base + k * n + j,
            b = base + k * n + ((j + 1) % n)
          ix.push([a - n, b - n, b], [a - n, b, a])
        }
      }
    }
  }
  function ball(x, y, z, r, t = 3, s = 1, H = 1, D = 1) {
    pipe(
      Array.from({ length: 9 }, (_, j) => {
        let a = (Math.PI * j) / 8
        return [x, y - r * Math.cos(a) * H, z, Math.max(0.04, r * Math.sin(a))]
      }),
      t,
      s,
      D,
    )
  }
  function shaft(a, b, r, s = 1) {
    pipe(
      [0, 0.045, 0.12, 0.35, 0.65, 0.87, 0.96, 1].map((u, i) => [
        ...a.map((v, j) => v + (b[j] - v) * u),
        r * [0.15, 1.65, 1.27, 0.83, 0.78, 1.3, 1.6, 0.15][i],
      ]),
      3,
      s,
    )
  }
  ball(0, 14, -2, 10.9, 3, 1, 1.06, 1.14)
  ball(0, 20, 4, 8.4, 3, 1, 0.76, 0.91)
  pipe([[17, 24, 0, 1]].slice(0, 0))
  for (let s of [-1, 1]) {
    ball(4.45, 18.4, 10.6, 3.45, 4, s, 0.87, 0.56)
    ball(4.2, 15.7, 10.1, 4, 3, s, 0.35, 0.48)
    ball(7.1, 21.3, 7.7, 2.6, 3, s, 0.82, 1.25)
    pipe(
      [
        [8, 20, 2, 0.6],
        [8, 25, 5, 1.1],
        [6, 28, 9, 1.4],
        [3, 29.5, 11, 1.4],
        [0, 29.6, 11, 1.1],
      ],
      3,
      s,
    )
    for (let i = 0; i < 5; i++) ball(0.7 + i * 1.3, 26.2, 11.6 - i * i * 0.13, 0.71, 3, s, 1.9, 0.84)
    pipe(
      [
        [0, 43, 12, 1.5],
        [7, 42, 11, 1.55],
        [15, 40, 8, 1.2],
        [20, 40, 4, 1.4],
        [27, 43, 0, 1.7],
      ],
      3,
      s,
    )
    pipe(
      [
        [8, 43, -9, 1],
        [16, 46, -10, 8],
        [18, 53, -10, 6],
        [13, 65, -8, 1],
      ],
      3,
      s,
      0.25,
    )
    for (let i = 0; i < 12; i++) {
      let r = 12 + Math.sin((Math.PI * i) / 13) * 11,
        y = 42 + i * 3.5,
        end = i < 7 ? 3 : i < 10 ? 5 + 2 * (i - 7) : 14
      let line = Array.from({ length: 22 }, (_, j) => {
        let u = j / 21,
          a = -1.51 + u * (Math.PI - Math.asin(end / r) + 1.51 - Math.PI / 2)
        return [
          r * Math.cos(a),
          y + Math.sin(u * Math.PI) * 6 + u * (i < 7 ? 3 : 6),
          Math.sin(a) * (10.8 + Math.sin(i * 0.29) * 4.1),
          0.65 + 0.24 * Math.sin(u * Math.PI),
        ]
      })
      pipe(line, 3, s)
    }
    pipe(
      [
        [8, 92, -3, 1],
        [14, 95, -4, 7],
        [14, 100, -3, 8],
        [12, 107, -1, 6],
        [13, 112, 0, 4],
        [12, 116, 1, 1],
      ],
      3,
      s,
      0.57,
    )
    pipe(
      [
        [13, 108, 1, 3],
        [14, 114, 0, 2.1],
        [10, 121, 1, 2],
        [5, 122, 5, 1.6],
        [2, 117, 8, 1.4],
        [10, 112, 5, 2.3],
      ],
      3,
      s,
    )
    shaft([28, 44, 0], [41, 86, -2], 2.35, s)
    ball(28, 46, 0, 4.4, 3, s)
    shaft([39, 86, -1], [50, 119, 6], 1.2, s)
    shaft([43, 86, -1], [53, 119, 5], 1.05, s)
    ball(52, 120, 6, 3, 3, s, 0.9, 0.72)
    for (let j = 0; j < 5; j++) {
      let x = 47 + j * 2.35,
        y = 130 - Math.abs(2 - j),
        dx = (j - 2) * 0.45
      shaft([50 + j, 121, 6], [x, y, 8], 0.57, s)
      for (let k = 0; k < 3; k++) {
        let len = [4.7, 3.1, 2.3][k] * (j === 0 ? 0.64 : j === 4 ? 0.8 : 1)
        shaft([x, y, 8 + k], [x + dx, y + len, 9 + k], 0.49, s)
        x += dx
        y += len
      }
    }
    ball(12, 112, 0, 3.8, 3, s)
    shaft([16, 113, 0], [14, 166, 1], 3.15, s)
    ball(16, 115, 0, 4.25, 3, s)
    ball(14, 166, 6, 3, 3, s, 1.18, 0.5)
    shaft([14, 168, 1], [16, 225, -1], 2.62, s)
    shaft([19, 171, -1], [20, 225, -2], 1.08, s)
    ball(17, 229, -1, 4.8, 3, s, 1, 1.44)
    for (let j = 0; j < 5; j++) {
      let x = 12 + j * 2.28
      shaft([15 + j, 230, 1], [x, 235, 12], 0.91, s)
      shaft([x, 235, 12], [x, 236, 18 - j], 0.75, s)
    }
  }
  ball(0, 22, 11.6, 1.45, 4, 1, 1.65, 0.6)
  pipe(
    [
      [0, 41, 11, 1],
      [0, 46, 13, 3],
      [0, 52, 14, 2],
      [0, 68, 14, 1.8],
      [0, 73, 12, 0.1],
    ],
    3,
    1,
    0.47,
  )
  for (let i = 0; i < 25; i++) {
    let y = 26 + i * 3.35,
      z = -6 - 5 * Math.sin((i - 2) * 0.19),
      r = 2.2 + i * 0.067
    ball(0, y, z, r, 3, 1, 0.48)
    shaft([-r * 1.46, y, z], [r * 1.46, y, z], 0.78)
  }
  return { vs, ix }
}
function setupGL(canvas) {
  let gl = canvas.getContext('webgl', {
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: 'low-power',
  })
  if (!gl) return null
  let program = gl.createProgram()
  function shader(type, source) {
    let sh = gl.createShader(type)
    gl.shaderSource(sh, source)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh))
    gl.attachShader(program, sh)
    gl.deleteShader(sh)
  }
  shader(
    gl.VERTEX_SHADER,
    `attribute vec3 pos,nor;attribute float mat;uniform float rot;varying vec3 normal;varying float material;varying vec3 local;void main(){float c=cos(rot),s=sin(rot);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vec3 p=R*pos;normal=R*nor;local=pos;material=mat;gl_Position=vec4(p.x/63.,(121.-p.y)/125.,-p.z/80.,1.);}`,
  )
  shader(
    gl.FRAGMENT_SHADER,
    `precision mediump float;varying vec3 normal,local;varying float material;uniform vec3 tint;
void main(){vec3 N=normalize(normal);float f=max(0.,dot(N,normalize(vec3(-.55,-.7,.65))));float b=max(0.,dot(N,normalize(vec3(.8,.2,.26))));float rim=pow(1.-abs(N.z),3.);float shine=pow(max(dot(N,normalize(vec3(-.3,-.4,.88))),0.),28.);

  // Cool softbox, warm reflected light and narrow edge lights on brushed metal.
  vec3 R = reflect(vec3(0.,0.,-1.),N);
  float strip = exp(-55.*pow(abs(R.x-.56+.14*R.y),2.));
  float panel = exp(-24.*pow(abs(R.y+.48+.23*R.x),2.));
  float fibers = sin(3.7*local.y+abs(local.x)*1.34+sin(local.z*.6));
  float occlusion = .67+.33*smoothstep(-7.,9.,local.z);
  vec3 rgb = vec3(.33,.35,.39)*(.22+.94*f+.16*b);
  rgb += vec3(.65,.74,.9)*(.21*strip+.24*panel+.42*shine+.33*rim);
  rgb += tint*(.16*b+.31*rim)*smoothstep(-.5,.8,N.x);
  rgb *= occlusion*(.98+.02*fibers);
  if(material>.5) rgb *= .51;
  if(material>1.5){
    rgb = tint*(.5+.68*f+.16*b+.04*fibers)+vec3(1.,.65,.27)*(.38*shine+.28*rim+.12*panel);
  }
  if(material>2.5) rgb=vec3(.94,.88,.79)*(.26+.66*f+.16*b)+.18*shine+rim*tint*.31;
  if(material>3.5) rgb=vec3(.055);
  gl_FragColor=vec4(rgb,1.);}`,
  )
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  gl.viewport(0, 0, canvas.width, canvas.height)
  let rot = gl.getUniformLocation(program, 'rot'),
    tint = gl.getUniformLocation(program, 'tint'),
    cache = []
  return function (angle, bones) {
    let m = cache[+bones]

    if (m && !bones && m.groups !== groups) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.v)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(verts.flat()))
      m.groups = groups
    }
    if (!m) {
      let data = bones ? (boneData ??= boneModel()) : { vs: verts, ix: tri }
      m = { groups, v: gl.createBuffer(), i: gl.createBuffer(), count: data.ix.length * 3 }
      gl.bindBuffer(gl.ARRAY_BUFFER, m.v)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.vs.flat()), gl.STATIC_DRAW)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(data.ix.flat()), gl.STATIC_DRAW)
      cache[+bones] = m
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, m.v)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i)
    for (let [name, size, offset] of [
      ['pos', 3, 0],
      ['nor', 3, 12],
      ['mat', 1, 24],
    ]) {
      let a = gl.getAttribLocation(program, name)
      gl.enableVertexAttribArray(a)
      gl.vertexAttribPointer(a, size, gl.FLOAT, false, 28, offset)
    }
    gl.uniform1f(rot, angle)
    gl.uniform3fv(tint, [1, 0.32, 0.06])
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0)
  }
}
export function mount(host, selected) {
  if (selected !== groups) {
    boneMode = false
    const rear = selected === 'back' || selected === 'glutes' || selected === 'calves'
    if (rear) currentAngle = Math.PI - 0.24
    else if (Math.cos(currentAngle) < 0) currentAngle = -0.29
  }
  selectMuscles(selected)
  const el = document.createElement('canvas')
  el.tabIndex = 0
  host.replaceChildren(el)
  if (!sharedCanvas) {
    sharedCanvas = el
    el.width = 320
    el.height = 640
    try {
      gpuRenderer = setupGL(el)
    } catch (e) {
      console.warn(e)
    }
    if (!gpuRenderer) {
      sharedCanvas = el.cloneNode(false)
      el.replaceWith(sharedCanvas)
      sharedCanvas.width = 210
      sharedCanvas.height = 420
    }
    sharedCanvas.addEventListener('webglcontextlost', (e) => e.preventDefault())
    sharedCanvas.addEventListener('webglcontextrestored', () => {
      gpuRenderer = setupGL(sharedCanvas)
      redrawModel()
    })
  } else el.replaceWith(sharedCanvas)
  let m = sharedCanvas
  m.dataset.engine = gpuRenderer ? 'WebGL' : 'Canvas'
  let bar = document.createElement('div')
  bar.className = 'modebar'
  bar.innerHTML =
    '<button>Muscles</button><button>Skeleton</button><button aria-label="Reset rotation" title="Reset rotation">↺</button>'
  host.append(bar)
  function paintModel(t) {
    currentAngle = t
    if (gpuRenderer) gpuRenderer(t, boneMode)
    else {
      let data = boneMode ? (boneData ??= boneModel()) : { vs: verts, ix: tri }
      renderAnatomy(m, t, data.vs, data.ix)
    }
  }
  function syncBar() {
    bar.children[0].setAttribute('aria-pressed', !boneMode)
    bar.children[1].setAttribute('aria-pressed', boneMode)
    m.setAttribute(
      'aria-label',
      (boneMode
        ? 'Skeleton'
        : 'Muscles' + (groups ? ' · ' + groups.split(' ').join(', ') + ' highlighted' : '')) +
        ' · drag or use arrow keys to rotate',
    )
    let hint = host.querySelector('.modelhint')
    if (hint) hint.textContent = boneMode ? 'Illustrative skeleton · drag to rotate' : 'Drag to rotate'
  }
  for (let j = 0; j < 3; j++)
    bar.children[j].onclick = () => {
      if (j < 2) boneMode = j === 1
      else m.onkeydown({ key: 'Home', preventDefault() {} })
      syncBar()
      paintModel(currentAngle)
    }
  spin(m, paintModel, currentAngle)
  syncBar()
}
function redrawModel() {
  if (sharedCanvas?.isConnected && gpuRenderer) gpuRenderer(currentAngle, boneMode)
}
