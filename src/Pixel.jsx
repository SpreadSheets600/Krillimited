// Pixel lettering, frames and icons, all drawn in code.
import { RAMP as R, sculpt } from './pix.js'

const F = {
  A: '.####.,##..##,##..##,######,##..##,##..##,##..##', B: '#####.,##..##,##..##,#####.,##..##,##..##,#####.', C: '.####.,##..##,##....,##....,##....,##..##,.####.',
  D: '#####.,##..##,##..##,##..##,##..##,##..##,#####.', E: '######,##....,##....,#####.,##....,##....,######', F: '######,##....,##....,#####.,##....,##....,##....',
  G: '.####.,##..##,##....,##.###,##..##,##..##,.####.', H: '##..##,##..##,##..##,######,##..##,##..##,##..##', I: '##,##,##,##,##,##,##', J: '....##,....##,....##,....##,....##,##..##,.####.',
  K: '##..##,##..##,##.##.,####..,##.##.,##..##,##..##', L: '##....,##....,##....,##....,##....,##....,######', M: '##...##,###.###,#######,##.#.##,##...##,##...##,##...##',
  N: '##...##,###..##,####.##,##.####,##..###,##...##,##...##', O: '.####.,##..##,##..##,##..##,##..##,##..##,.####.', P: '#####.,##..##,##..##,#####.,##....,##....,##....',
  Q: '.####.,##..##,##..##,##..##,##..##,.####.,...###', R: '#####.,##..##,##..##,#####.,####..,##.##.,##..##', S: '.####.,##..##,##....,.####.,....##,##..##,.####.',
  T: '######,..##..,..##..,..##..,..##..,..##..,..##..', U: '##..##,##..##,##..##,##..##,##..##,##..##,.####.', V: '##..##,##..##,##..##,##..##,##..##,.####.,..##..',
  W: '##...##,##...##,##...##,##.#.##,#######,###.###,##...##', X: '##..##,##..##,.####.,..##..,.####.,##..##,##..##', Y: '##..##,##..##,##..##,.####.,..##..,..##..,..##..', Z: '######,....##,...##.,..##..,.##...,##....,######',
  0: '.####.,##..##,##.###,######,###.##,##..##,.####.', 1: '..##..,.###..,####..,..##..,..##..,..##..,######', 2: '.####.,##..##,....##,...##.,..##..,.##...,######', 3: '.####.,##..##,....##,..###.,....##,##..##,.####.',
  4: '...##.,..###.,.####.,##.##.,######,...##.,...##.', 5: '######,##....,#####.,....##,....##,##..##,.####.', 6: '.####.,##....,##....,#####.,##..##,##..##,.####.', 7: '######,....##,...##.,...##.,..##..,..##..,..##..',
  8: '.####.,##..##,##..##,.####.,##..##,##..##,.####.', 9: '.####.,##..##,##..##,.#####,....##,....##,.####.', '+': '......,..##..,..##..,######,..##..,..##..,......', '!': '##,##,##,##,##,..,##', ',': '..,..,..,..,..,##,.#',
}

const big = (canvas, k = 4) => { // enlarged up front so every browser keeps hard edges
  const c = document.createElement('canvas')
  c.width = canvas.width * k
  c.height = canvas.height * k
  const g = c.getContext('2d')
  g.imageSmoothingEnabled = false
  g.drawImage(canvas, 0, 0, c.width, c.height)
  return c.toDataURL()
}

const glyphs = new Map()
function glyph(ch, ramp) {
  const key = ch + ramp
  if (glyphs.has(key)) return glyphs.get(key)
  const rows = F[ch].split(','), w = rows[0].length, on = (x, y) => rows[y]?.[x] === '#'
  // Doubled with corners cut and filled (EPX), so diagonals and curves come out smooth
  const solid = (X, Y) => {
    const x = X >> 1, y = Y >> 1, dx = X & 1 ? 1 : -1, dy = Y & 1 ? 1 : -1
    const a = on(x + dx, y), b = on(x, y + dy)
    if (on(x, y)) return a || b || on(x - dx, y + dy) || on(x + dx, y - dy) || !on(x - dx, y) || !on(x, y - dy)
    return a && b && !on(x - dx, y) && !on(x, y - dy)
  }
  const sp = sculpt(w * 2 + 2, 20, (s) => {
    for (let y = 0; y < 14; y++) for (let x = 0; x < w * 2; x++) if (solid(x, y)) for (let k = 1; k < 5; k++) s.px(x + 1, y + 1 + k, R[ramp][k < 3 ? 1 : 0])
    for (let y = 0; y < 14; y++) for (let x = 0; x < w * 2; x++) {
      if (!solid(x, y)) continue
      const lit = !solid(x, y - 1) || !solid(x - 1, y), dim = !solid(x, y + 1) || !solid(x + 1, y)
      s.shade(x + 1, y + 1, R[ramp], 0.86 - y * 0.026 + (y === 5 ? 0.14 : 0) + (lit ? 0.24 : dim ? -0.2 : 0))
    }
  })
  const made = { src: big(sp.img), w: sp.w }
  glyphs.set(key, made)
  return made
}

export function PixelText({ children, ramp = 'gold', size = 1, wide = '90vw', bounce, class: cls = '' }) {
  const text = String(children), chars = [...text.toUpperCase()]
  const width = chars.reduce((sum, c) => sum + (F[c] ? glyph(c, ramp).w : 8), 0)
  return (
    <span class={`px-text ${bounce ? 'bounce' : ''} ${cls}`} style={{ '--u': `min(calc(var(--px) * ${size}), calc(${wide} / ${width}))` }}>
      <span class="sr">{text}</span>
      {chars.map((c, i) => F[c]
        ? <img key={i} src={glyph(c, ramp).src} alt="" aria-hidden="true" draggable={false} style={{ '--gw': glyph(c, ramp).w, '--i': i }} />
        : <i key={i} />)}
    </span>
  )
}

const urls = new WeakMap()
export function Sprite({ of, size = 1, class: cls = '' }) {
  if (!urls.has(of)) urls.set(of, big(of.img))
  return <img class={`sprite ${cls}`} src={urls.get(of)} alt="" draggable={false} style={{ width: `calc(var(--px) * ${of.w * size})` }} />
}

const eyes = (s, x, y, gap = 5) => { for (const k of [0, gap]) { s.rect(x + k, y, 3, 3, R.paper, 1, 0); s.px(x + k + 1, y + 1, '#05060f') } }
export const icon = {
  miss: sculpt(18, 18, (s) => { s.ball(9, 8, 7.5, 6.5, R.black, (x, y, u, v) => (v > 0.35 ? null : 0.3)); for (const x of [4, 8, 12]) s.tube([[x, 10, 1], [x + 1, 13, 1], [x, 16, 0.8]], R.steel); eyes(s, 5, 6) }),
  plankton: sculpt(18, 18, (s) => { for (let i = 0; i < 8; i++) { const a = i * 0.785; s.line(9 + Math.cos(a) * 6, 9 + Math.sin(a) * 6, 9 + Math.cos(a) * 8, 9 + Math.sin(a) * 8, R.leaf[4]) } s.ball(9, 9, 6.5, 6.5, R.leaf); eyes(s, 5, 7) }),
  too_clever: sculpt(18, 18, (s) => {
    s.tube([[7, 6, 0.9], [9, 2, 0.9], [14, 2, 0.8]], R.gold); s.ball(15, 3, 2, 2, R.gold, () => 0.5)
    s.ball(8, 11, 7.5, 6, R.gold); s.rect(8, 11, 9, 4, R.black, 0.1, 0); for (const x of [8, 11, 14]) { s.px(x, 11, '#fffdf0'); s.px(x + 1, 11, '#fffdf0'); s.px(x + 1, 14, '#fffdf0') } s.rect(6, 7, 3, 3, R.paper, 1, 0); s.px(8, 8, '#05060f')
  }),
  schooler: sculpt(18, 18, (s) => { s.poly([[0, 4], [5, 9], [0, 14]], R.sea, 0.6); s.ball(10, 9, 7, 5, R.sea, (x) => (x === 9 || x === 6 ? 0.25 : 0)); s.rect(12, 7, 3, 3, R.paper, 1, 0); s.px(14, 8, '#05060f') }),
  rare: sculpt(18, 18, (s) => { for (const [x, d] of [[4, -2], [7, 0], [11, 0], [14, 2]]) s.tube([[x, 10, 1.6], [x + d, 14, 1.3], [x + d * 1.4, 16.5, 0.9]], R.stone); s.ball(9, 7, 6.8, 6.2, R.stone, () => 0.08); eyes(s, 5, 7) }),
  deep_cut: sculpt(18, 18, (s) => { s.poly([[9, 0], [16, 8], [2, 8]], R.crystal, 0.75); s.ball(9, 7, 4.6, 6, R.crystal); for (const x of [5, 8, 10, 13]) s.tube([[x, 11, 1.2], [x + (x - 9) * 0.3, 14, 1], [x, 17, 0.7]], R.crystal); eyes(s, 5, 9) }),
  krillion: sculpt(18, 18, (s) => { s.poly([[1, 7], [4, 3], [7, 6], [9, 1], [11, 6], [14, 3], [17, 7], [15, 14], [3, 14]], R.gold, 0.7); s.rect(3, 13, 12, 3, R.gold, 0.55); s.ball(9, 10, 2.2, 2.2, R.red); s.px(5, 10, R.ice[4]); s.px(13, 10, R.ice[4]) }),
  pearl: sculpt(12, 12, (s) => { s.ball(6, 6, 5, 5, R.pink, () => 0.32); s.rect(3, 3, 2, 2, R.paper, 1, 0) }),
  sound: sculpt(16, 14, (s) => { s.poly([[1, 5], [4, 5], [8, 1], [8, 13], [4, 9], [1, 9]], R.paper, 0.75); s.line(10, 5, 10, 8, '#fbf3dc'); s.line(12, 3, 12, 10, '#fbf3dc'); s.line(14, 2, 14, 11, '#fbf3dc') }),
  mute: sculpt(16, 14, (s) => { s.poly([[1, 5], [4, 5], [8, 1], [8, 13], [4, 9], [1, 9]], R.black, 0.8); s.line(10, 4, 14, 9, '#ff8757'); s.line(14, 4, 10, 9, '#ff8757') }),
}
export const TIER_RAMP = { miss: 'steel', plankton: 'leaf', too_clever: 'gold', schooler: 'sea', rare: 'stone', deep_cut: 'crystal', krillion: 'gold' }

// Nine-slice frames, handed to CSS as --frame-*
const plank = (s, ramp, v) => { // bevelled slab with clipped corners and a dark rim
  s.poly([[2, 0], [22, 0], [24, 2], [24, 22], [22, 24], [2, 24], [0, 22], [0, 2]], R.black, 0, 0)
  s.poly([[3, 1], [21, 1], [23, 3], [23, 21], [21, 23], [3, 23], [1, 21], [1, 3]], ramp, v, 0.22)
}
const key = (ramp, down) => (s) => {
  const lip = down ? 1 : 4
  s.poly([[3, 4], [21, 4], [23, 6], [23, 21], [21, 23], [3, 23], [1, 21], [1, 6]], ramp, 0.2, 0)
  s.poly([[3, 5 - lip], [21, 5 - lip], [23, 7 - lip], [23, 21 - lip + 1], [21, 23 - lip + 1], [3, 23 - lip + 1], [1, 21 - lip + 1], [1, 7 - lip]], ramp, 0.62, 0.2)
}
const FRAMES = {
  panel(s) {
    plank(s, R.brass, 0.5)
    s.rect(3, 3, 18, 18, R.brass, 0.1, 0)
    s.poly([[5, 4], [19, 4], [20, 5], [20, 19], [19, 20], [5, 20], [4, 19], [4, 5]], ['#0b1430', '#101c40', '#16264f'], 0.5, 0)
    for (const [x, y] of [[2, 2], [20, 2], [2, 20], [20, 20]]) { s.rect(x - 1, y - 1, 5, 5, R.brass, 0.62); s.px(x + 1, y + 1, R.brass[0]); s.px(x, y, R.brass[5]) }
  },
  key: key(R.coral), keydown: key(R.coral, true), alt: key(R.sea), altdown: key(R.sea, true), off: key(R.black),
  field(s) { plank(s, R.black, 0.3); s.rect(2, 2, 20, 20, R.paper, 0.9, 0); s.rect(2, 2, 20, 2, R.paper, 0.6, 0) },
  tag(s) { plank(s, R.paper, 0.86) },
  wood(s) { plank(s, R.wood, (x, y) => (y % 6 === 0 ? 0.35 : 0.58)); s.rect(2, 2, 2, 2, R.steel, 0.8, 0); s.rect(20, 2, 2, 2, R.steel, 0.8, 0) },
}
export function paintFrames() {
  for (const [name, draw] of Object.entries(FRAMES)) document.documentElement.style.setProperty(`--frame-${name}`, `url(${big(sculpt(24, 24, draw, { outline: true }).img)})`)
}
