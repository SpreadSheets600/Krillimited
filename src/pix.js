// Software sculpting for pixel art. Shapes are shaded from their surface normals into short colour ramps
// (dark to light), dithered, then given a dark outline taken from whatever they border.

export const RAMP = Object.fromEntries(Object.entries({
  coral: '3d0f2e 7a1f3d c23b4a f0655a ff9a7b ffd0a8',
  brass: '3a1d1a 7a431f b97a2a e8b13f ffe07a fff6c8',
  steel: '141a33 2c3a5c 4d6488 7d9ab5 b4cdda e9f7f7',
  wood: '24121c 4a2626 7a4430 a8683f cf9557 f0c98a',
  leaf: '0c2430 14463f 1f7048 4ba04e 93cf5b dcf08a',
  kelp: '0a1f2b 123b33 1f5a35 4a7d34 86a63f c9cf62',
  stone: '131a30 26355c 3f5687 6480b0 97b4d6 d3e8f5',
  ruin: '12202e 1f3d4a 38636a 5f8f8a 98bfa8 dcecc6',
  crystal: '1d0f3d 43207c 7a3bc2 b36cf0 e0a8ff ffe6ff',
  ice: '08233f 0e4f73 1590a6 3fd0cf 9df5e0 eafff5',
  gold: '40190f 8a3d10 d17a12 ffb52b ffe066 fffbd0',
  bone: '2a2238 54486a 8b7c92 c2b3b0 ebe0cc fffdf0',
  red: '2b0a1d 5e1230 a31f3f e0453f ff8757 ffc987',
  night: '0a0a1c 1b1736 33265a 54397d 7f5aa0 b58fc8',
  sand: '3b2a3a 7a5a50 b98d66 e3bf83 fbe3a8 fffbe0',
  pink: '3a0f3f 7c1f63 c93b86 ff6fa5 ffa9c0 ffe3e0',
  basalt: '0c0a14 1c1624 332734 524049 7d6362 b1958a',
  sea: '0b2447 12407a 1d6bb0 38a0dc 7fd4f5 dcf8ff',
  paper: '4a3b4f 8a7580 c4b1a6 eadcc0 fbf3dc ffffff',
  black: '05060f 0d1020 1a2036 2b3552 47557a 7587a8',
}).map(([k, v]) => [k, v.split(' ').map((c) => '#' + c)]))

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47)
const LX = -0.48, LY = -0.72, LZ = 0.5

const packed = new Map()
const abgr = (hex) => {
  if (!packed.has(hex)) {
    const n = parseInt(hex.slice(1), 16)
    packed.set(hex, (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0)
  }
  return packed.get(hex)
}

export const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const inside = (pts, x, y) => {
  let hit = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

function toCanvas(w, h, data) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.buffer), w, h), 0, 0)
  return c
}

// Returns { img, emi, w, h }. `emi` is black where the sprite is lit by the scene and coloured where it glows by itself.
export function sculpt(w, h, draw, { outline = true } = {}) {
  const px = new Uint32Array(w * h), glow = new Uint8Array(w * h)
  const s = {
    w, h, lit: false, dither: 0.7,
    px(x, y, color) {
      x |= 0; y |= 0
      if (x < 0 || y < 0 || x >= w || y >= h) return
      px[y * w + x] = color ? abgr(color) : 0
      glow[y * w + x] = s.lit ? 1 : 0
    },
    at: (x, y) => px[(y | 0) * w + (x | 0)] !== 0,
    shade(x, y, ramp, v) {
      const n = ramp.length
      s.px(x, y, ramp[Math.max(0, Math.min(n - 1, Math.floor(v * n + BAYER[(y & 3) * 4 + (x & 3)] * s.dither)))])
    },
    // tex(x, y, u, v) nudges the shade, or returns null to cut a hole
    ball(cx, cy, rx, ry, ramp, tex, rot = 0) {
      const R = Math.max(rx, ry) + 1, co = Math.cos(rot), si = Math.sin(rot)
      for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy
        const u = (dx * co + dy * si) / rx, v = (-dx * si + dy * co) / ry, r = u * u + v * v
        if (r > 1) continue
        const t = tex ? tex(x, y, u, v) : 0
        if (t === null) continue
        s.shade(x, y, ramp, 0.46 + 0.52 * ((u * co - v * si) * LX + (u * si + v * co) * LY + Math.sqrt(1 - r) * LZ) + t)
      }
    },
    // points: [x, y, radius]; tex gets the distance along the tube
    tube(points, ramp, tex) {
      const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), R = Math.max(...points.map((p) => p[2])) + 1
      for (let y = Math.floor(Math.min(...ys) - R); y <= Math.max(...ys) + R; y++) for (let x = Math.floor(Math.min(...xs) - R); x <= Math.max(...xs) + R; x++) {
        let best = 1, hit, run = 0
        for (let i = 1; i < points.length; i++) {
          const [ax, ay, ar] = points[i - 1], [bx, by, br] = points[i]
          const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy || 1e-6
          const t = Math.max(0, Math.min(1, ((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / len))
          const ox = x + 0.5 - ax - dx * t, oy = y + 0.5 - ay - dy * t, r = ar + (br - ar) * t, d = (ox * ox + oy * oy) / (r * r)
          if (d < best) { best = d; hit = [ox / r, oy / r, run + t * Math.sqrt(len)] }
          run += Math.sqrt(len)
        }
        if (!hit) continue
        const t = tex ? tex(x, y, hit[2], hit[0], hit[1]) : 0
        if (t !== null) s.shade(x, y, ramp, 0.46 + 0.52 * (hit[0] * LX + hit[1] * LY + Math.sqrt(1 - best) * LZ) + t)
      }
    },
    // Flat face with a lit top-left edge and a dark bottom-right one
    poly(pts, ramp, v = 0.55, bevel = 0.2) {
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
      for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
        const X = x + 0.5, Y = y + 0.5
        if (!inside(pts, X, Y)) continue
        const base = typeof v === 'function' ? v(x, y) : v
        if (base === null) continue
        const edge = !inside(pts, X, Y - 1) || !inside(pts, X - 1, Y) ? bevel : !inside(pts, X, Y + 1) || !inside(pts, X + 1, Y) ? -bevel : 0
        s.shade(x, y, ramp, base + edge)
      }
    },
    rect: (x, y, rw, rh, ramp, v, bevel) => s.poly([[x, y], [x + rw, y], [x + rw, y + rh], [x, y + rh]], ramp, v, bevel),
    line(x0, y0, x1, y1, color) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
      for (let i = 0; i <= n; i++) s.px(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), color)
    },
    map(x, y, rows, colors) {
      rows.forEach((row, j) => [...row].forEach((ch, i) => { if (colors[ch]) s.px(x + i, y + j, colors[ch]) }))
    },
    glowing(fn) { s.lit = true; fn(); s.lit = false },
  }
  draw(s)

  if (outline) {
    const src = px.slice()
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (src[i]) continue
      const n = (x > 0 && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y > 0 && src[i - w]) || (y < h - 1 && src[i + w])
      if (n) px[i] = (0xff000000 | ((((n >> 16) & 255) * 0.24 + 22) << 16) | ((((n >> 8) & 255) * 0.2 + 8) << 8) | ((n & 255) * 0.24 + 8)) >>> 0
    }
  }
  const emi = px.map((p, i) => (p ? (glow[i] ? p : 0xff000000) : 0))
  return { img: toCanvas(w, h, px), emi: toCanvas(w, h, emi), w, h }
}
