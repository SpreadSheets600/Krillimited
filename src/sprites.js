import { RAMP as R, rng, sculpt } from './pix.js'

const { cos, sin, PI, round, floor, abs } = Math
const noise = (x, y) => { const n = sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - floor(n) }
const grain = (x, y) => (noise(floor(x / 5), y) - 0.5) * 0.22
const speck = (x, y) => (noise(x, y) - 0.5) * 0.16

/* ---------- Things that fall ---------- */

const item = (draw) => sculpt(38, 38, draw)

const ITEMS = {
  everyday: [
    () => item((s) => { // kettle
      s.tube([[12, 12, 1.6], [14, 5, 1.6], [24, 5, 1.6], [27, 12, 1.6]], R.black)
      s.tube([[27, 22, 3], [33, 15, 2], [36, 12, 2]], R.steel)
      s.ball(19, 23, 12, 11, R.red, (x, y, u, v) => (abs(v - 0.55) < 0.07 ? -0.2 : 0))
      s.poly([[8, 30], [30, 30], [28, 35], [10, 35]], R.steel, 0.4)
      s.ball(19, 12.5, 7, 2.6, R.steel)
      s.ball(19, 9.5, 2, 2, R.brass)
      s.line(11, 19, 11, 23, '#ffd9c4')
    }),
    () => item((s) => { // toaster
      s.poly([[11, 12], [17, 12], [17, 3], [10, 4]], R.sand, (x, y) => (y < 5 ? 0.35 : 0.7))
      s.poly([[20, 12], [27, 12], [27, 5], [21, 4]], R.sand, (x, y) => (y < 6 ? 0.35 : 0.65))
      s.poly([[6, 14], [9, 10], [29, 10], [32, 14], [32, 32], [6, 32]], R.steel, (x, y) => 0.95 - abs(x - 13) * 0.035)
      s.rect(9, 11, 20, 2, R.black, 0.1, 0)
      s.rect(32, 17, 3, 5, R.black, 0.5)
      s.rect(7, 32, 5, 2, R.black, 0.3)
      s.rect(26, 32, 5, 2, R.black, 0.3)
      s.ball(26, 26, 2.6, 2.6, R.red)
      s.rect(10, 27, 10, 1, R.steel, 0.2, 0)
      s.rect(10, 24, 10, 1, R.steel, 0.2, 0)
    }),
  ],
  food: [
    () => item((s) => { // cheese
      s.poly([[3, 20], [27, 7], [35, 17], [35, 20]], R.gold, 0.78, 0.12)
      s.poly([[3, 20], [35, 20], [35, 33], [3, 33]], R.gold, (x, y) => 0.62 - (y - 20) * 0.012)
      for (const [x, y, r] of [[10, 27, 3], [20, 30, 2.4], [27, 25, 3.4], [17, 23, 1.5], [33, 31, 2]]) s.ball(x, y, r, r, R.gold, (a, b, u, v) => -0.3 + (u + v) * 0.35)
      s.ball(25, 14, 3, 1.6, R.gold, () => -0.2)
    }),
    () => item((s) => { // burger
      s.poly([[4, 27], [34, 27], [31, 34], [7, 34]], R.sand, 0.5)
      s.tube([[6, 26, 2.6], [32, 26, 2.6]], R.wood, speck)
      for (let i = 0; i < 8; i++) s.ball(5 + i * 4, 22.5 + (i % 2), 2.6, 1.8, R.leaf, () => 0.1)
      s.poly([[6, 20], [32, 20], [28, 25], [24, 21], [16, 25], [12, 21]], R.gold, 0.75, 0.05)
      s.tube([[7, 19, 1.8], [31, 19, 1.8]], R.red)
      s.ball(19, 17, 15, 12, R.sand, (x, y, u, v) => (v > 0.1 ? null : -0.12))
      for (const [x, y] of [[12, 10], [18, 7], [25, 9], [15, 14], [22, 13], [29, 14]]) s.rect(x, y, 2, 1, R.paper, 0.9, 0)
    }),
  ],
  science: [
    () => item((s) => { // flask
      s.poly([[15, 5], [23, 5], [23, 15], [34, 31], [31, 35], [7, 35], [4, 31], [15, 15]], R.ice, (x, y) => 0.42 + (x < 17 ? 0.28 : 0))
      s.glowing(() => s.poly([[12, 21], [26, 21], [32, 31], [30, 33], [8, 33], [6, 31]], R.leaf, (x, y) => 0.98 - (y - 21) * 0.035, 0.1))
      s.glowing(() => { for (const [x, y] of [[14, 27], [20, 24], [24, 29], [18, 30]]) s.ball(x, y, 1.6, 1.6, R.paper, () => 0.2) })
      s.rect(13, 3, 12, 3, R.ice, 0.85)
      s.line(16, 8, 16, 15, '#ffffff')
    }),
    () => item((s) => { // magnet
      const arc = []
      for (let i = 0; i <= 14; i++) arc.push([19 - cos((i / 14) * PI) * 11, 17 - sin((i / 14) * PI) * 11, 4.6])
      s.tube([[8, 26, 4.6], ...arc, [30, 26, 4.6]], R.red)
      s.rect(3, 25, 10, 8, R.steel, 0.75)
      s.rect(25, 25, 10, 8, R.steel, 0.75)
    }),
  ],
  'pop culture': [
    () => item((s) => { // arcade cabinet
      s.poly([[9, 3], [30, 3], [30, 12], [28, 20], [33, 24], [33, 35], [9, 35]], R.crystal, 0.4)
      s.poly([[5, 5], [9, 3], [9, 35], [5, 35]], R.crystal, 0.2, 0.1)
      s.glowing(() => { s.rect(11, 5, 17, 4, R.gold, 0.72); s.rect(11, 11, 16, 9, R.ice, 0.18, 0) })
      s.glowing(() => s.map(12, 12, ['..k..k.......', '.kkkkkk...y..', 'kk.kk.kk.....', 'kkkkkkkk..y..', '.k....k......', '..........g..', '.y.......ggg.'], { k: '#ff6fa5', y: '#ffe066', g: '#93cf5b' }))
      s.poly([[11, 21], [28, 21], [33, 25], [11, 25]], R.steel, 0.35)
      s.ball(16, 20.5, 1.6, 1.6, R.red)
      s.line(16, 22, 16, 23, '#e9f7f7')
      s.px(23, 23, '#ffe066'); s.px(26, 23, '#ff6fa5')
      s.rect(15, 28, 11, 4, R.black, 0.35)
    }),
    () => item((s) => { // television
      s.line(18, 11, 11, 3, '#b4cdda'); s.line(20, 11, 28, 2, '#b4cdda')
      s.ball(11, 3, 1.6, 1.6, R.brass); s.ball(28, 3, 1.6, 1.6, R.brass)
      s.poly([[3, 12], [5, 10], [33, 10], [35, 12], [35, 31], [33, 33], [5, 33], [3, 31]], R.wood, (x, y) => 0.55 + grain(x, y))
      s.rect(6, 13, 20, 16, R.black, 0.3)
      const bars = ['#ffe066', '#3fd0cf', '#93cf5b', '#ff6fa5', '#e0453f', '#38a0dc']
      s.glowing(() => { for (let y = 14; y < 28; y++) for (let x = 7; x < 25; x++) s.px(x, y, bars[floor((x - 7) / 3)]) })
      s.ball(30, 16, 2.2, 2.2, R.brass); s.ball(30, 22, 2.2, 2.2, R.brass)
      s.rect(28, 27, 5, 1, R.wood, 0.1, 0); s.rect(28, 29, 5, 1, R.wood, 0.1, 0)
      s.rect(8, 33, 3, 3, R.wood, 0.3); s.rect(27, 33, 3, 3, R.wood, 0.3)
    }),
  ],
  geography: [
    () => item((s) => { // globe
      const arc = []
      for (let i = 0; i <= 14; i++) arc.push([18 + cos(-1.1 + (i / 14) * 3.2) * 15.5, 16 + sin(-1.1 + (i / 14) * 3.2) * 15.5, 1.5])
      s.tube(arc, R.brass)
      s.ball(18, 16, 12.5, 12.5, R.sea)
      s.ball(18, 16, 12.5, 12.5, R.leaf, (x, y, u, v) => (sin(u * 5 + 1.3) + sin(v * 6 + u * 3) + sin((u - v) * 7) > 0.55 ? 0.05 : null))
      s.rect(17, 31, 3, 3, R.brass, 0.6)
      s.poly([[9, 36], [12, 33], [25, 33], [28, 36]], R.wood, 0.6)
    }),
    () => item((s) => { // snowy mountain
      s.poly([[2, 34], [14, 8], [19, 3], [25, 12], [36, 34]], R.stone, (x, y) => (x < 19 + (y - 3) * 0.12 + sin(y) * 1.2 ? 0.62 : 0.28) + speck(x, y))
      s.poly([[13, 11], [19, 3], [25, 12], [22, 11], [20, 15], [17, 11], [14, 16]], R.paper, (x) => (x < 19 ? 0.95 : 0.65))
      for (const x of [6, 11, 28, 32]) s.poly([[x - 3, 35], [x, 26 + (x % 3)], [x + 3, 35]], R.leaf, 0.45)
      s.poly([[2, 34], [36, 34], [33, 36], [5, 36]], R.leaf, 0.35)
    }),
  ],
  language: [
    () => item((s) => { // book stack
      const book = (x, y, w, ramp) => {
        s.rect(x, y, w, 8, ramp, 0.55)
        s.rect(x + 3, y + 2, w - 3, 4, R.paper, (a, b) => (b % 2 ? 0.55 : 0.8), 0)
        s.rect(x, y, 4, 8, ramp, 0.7)
        s.line(x + 1, y + 2, x + 1, y + 5, '#ffe066')
      }
      book(3, 27, 31, R.sea); book(6, 19, 27, R.red); book(2, 11, 28, R.leaf)
      s.poly([[9, 10], [27, 3], [30, 9], [14, 12]], R.crystal, 0.55)
    }),
    () => item((s) => { // letter block
      s.poly([[4, 12], [12, 4], [35, 4], [27, 12]], R.sand, 0.85)
      s.poly([[27, 12], [35, 4], [35, 27], [27, 35]], R.sand, 0.3)
      s.rect(4, 12, 23, 23, R.sand, 0.65)
      s.rect(7, 15, 17, 17, R.red, 0.62)
      s.map(11, 18, ['..www....', '..www....', '.ww.ww...', '.ww.ww...', '.ww.ww...', 'wwwwwww..', 'wwwwwww..', 'ww...ww..', 'ww...ww..', 'ww...ww..', 'ww...ww..'], { w: '#fff6c8' })
    }),
  ],
  tech: [
    () => item((s) => { // computer
      s.poly([[4, 6], [7, 3], [31, 3], [34, 6], [34, 27], [4, 27]], R.paper, 0.58)
      s.rect(7, 6, 24, 17, R.black, 0.25)
      s.glowing(() => {
        s.rect(8, 7, 22, 15, R.leaf, 0.12, 0)
        ;[9, 15, 12, 6, 17].forEach((n, i) => s.line(10, 9 + i * 2.5, 10 + n, 9 + i * 2.5, '#93cf5b'))
        s.px(18, 19, '#dcf08a'); s.px(19, 19, '#dcf08a')
      })
      s.rect(28, 24, 3, 2, R.leaf, 0.7, 0)
      s.poly([[2, 29], [36, 29], [36, 35], [2, 35]], R.paper, 0.45)
      for (let i = 0; i < 10; i++) { s.rect(4 + i * 3, 30, 2, 1, R.paper, 0.85, 0); s.rect(4 + i * 3, 32, 2, 1, R.paper, 0.85, 0) }
    }),
    () => item((s) => { // robot
      s.line(19, 2, 19, 7, '#7d9ab5')
      s.glowing(() => s.ball(19, 2.5, 2, 2, R.red, () => 0.3))
      s.rect(8, 7, 22, 15, R.steel, (x) => 0.8 - abs(x - 14) * 0.03)
      s.rect(11, 11, 16, 7, R.black, 0.2)
      s.glowing(() => { s.ball(15, 14.5, 2, 2, R.ice, () => 0.4); s.ball(23, 14.5, 2, 2, R.ice, () => 0.4) })
      s.poly([[11, 23], [27, 23], [29, 32], [9, 32]], R.brass, 0.6)
      s.ball(19, 27, 2.5, 2.5, R.red)
      s.tube([[8, 24, 2], [4, 29, 2]], R.steel); s.tube([[30, 24, 2], [34, 29, 2]], R.steel)
      s.rect(11, 33, 6, 3, R.steel, 0.4); s.rect(21, 33, 6, 3, R.steel, 0.4)
    }),
  ],
  nature: [
    () => item((s) => { // cactus
      const rib = (x, y, t, u) => (abs(((u + 1) * 2.4) % 1 - 0.5) < 0.16 ? -0.2 : 0)
      s.tube([[19, 28, 5.5], [19, 8, 5]], R.leaf, rib)
      s.tube([[19, 21, 2.6], [9, 21, 2.8], [8, 12, 2.6]], R.leaf)
      s.tube([[19, 17, 2.4], [28, 18, 2.6], [30, 9, 2.4]], R.leaf)
      s.ball(19, 3.5, 3.4, 2.4, R.pink, () => 0.1)
      s.ball(30, 6.5, 2.2, 1.7, R.pink, () => 0.1)
      s.poly([[10, 28], [28, 28], [26, 36], [12, 36]], R.coral, 0.45)
      s.rect(9, 26, 20, 3, R.coral, 0.65)
    }),
    () => item((s) => { // toadstool
      s.tube([[19, 34, 6], [19, 20, 4.6]], R.paper)
      s.ball(19, 17, 17, 14, R.red, (x, y, u, v) => (v > 0.25 ? null : 0))
      s.ball(19, 20, 13, 2.6, R.paper, () => -0.35)
      for (const [x, y, r] of [[12, 10, 3], [22, 7, 2.4], [28, 14, 2.8], [18, 15, 2], [6, 16, 1.7]]) s.ball(x, y, r, r * 0.85, R.paper, () => 0.12)
      s.poly([[8, 36], [10, 31], [13, 35], [16, 32], [19, 36]], R.leaf, 0.6)
    }),
  ],
  history: [
    () => item((s) => { // amphora
      s.tube([[13, 9, 1.4], [6, 12, 1.4], [10, 19, 1.4]], R.coral)
      s.tube([[25, 9, 1.4], [32, 12, 1.4], [28, 19, 1.4]], R.coral)
      s.ball(19, 20, 11, 13, R.coral, (x, y, u, v) => {
        if (abs(v + 0.1) < 0.2) return (x + (y > 18 ? 2 : 0)) % 5 < 2 ? -0.42 : -0.1
        return abs(v - 0.3) < 0.05 || abs(v + 0.45) < 0.05 ? -0.4 : 0
      })
      s.rect(15, 5, 8, 6, R.coral, (x) => 0.75 - (x - 15) * 0.05, 0)
      s.rect(13, 3, 12, 3, R.coral, 0.65)
      s.rect(14, 32, 10, 4, R.coral, 0.4)
    }),
    () => item((s) => { // crested helmet
      s.tube([[6, 16, 3.4], [9, 6, 3.6], [19, 3.6, 3.4], [30, 7, 3.4], [34, 18, 3]], R.red, (x, y, t) => (floor(t / 2) % 2 ? -0.16 : 0.05))
      s.ball(20, 18, 12, 12, R.brass, (x, y, u, v) => (v > 0.35 ? null : 0))
      s.poly([[8, 19], [32, 19], [31, 34], [25, 35], [22, 24], [18, 24], [15, 35], [9, 32]], R.brass, (x) => 0.75 - abs(x - 13) * 0.025)
      s.poly([[11, 21], [18, 22], [17, 25], [12, 24]], R.black, 0.05, 0)
      s.poly([[23, 22], [30, 21], [29, 24], [24, 25]], R.black, 0.05, 0)
      s.line(20, 17, 20, 27, '#fff6c8')
    }),
  ],
  other: [
    () => item((s) => { // mystery crate
      s.rect(4, 5, 30, 30, R.wood, (x, y) => ((y - 5) % 8 === 7 ? 0.1 : 0.58 + grain(x, y)))
      for (const [x, y, w, h] of [[4, 5, 30, 4], [4, 31, 30, 4], [4, 5, 4, 30], [30, 5, 4, 30]]) s.rect(x, y, w, h, R.wood, 0.75)
      for (const [x, y] of [[5, 6], [31, 6], [5, 32], [31, 32]]) s.rect(x, y, 2, 2, R.brass, 0.8)
      s.map(14, 11, ['..yyyyyy..', '.yyyyyyyy.', '.yy....yy.', '.......yy.', '......yyy.', '.....yyy..', '....yyy...', '....yy....', '..........', '....yy....', '....yy....'], { y: '#ffe066' })
    }),
  ],
}

/* ---------- The krill sub ---------- */

const subBody = () => sculpt(104, 58, (s) => {
  // tail fan
  for (const [x, y] of [[4, 24], [3, 32], [6, 40]]) s.tube([[20, 32, 3], [x, y, 3.6]], R.coral, (a, b, t) => (floor(t / 3) % 2 ? -0.12 : 0.06))
  // little legs under the shell
  for (let i = 0; i < 6; i++) s.tube([[30 + i * 7, 42, 1.6], [25 + i * 7, 51 - abs(i - 3), 1]], R.coral)
  // overlapping shell plates, tail to head
  const spine = [[20, 32, 7], [28, 29, 10], [37, 26, 13], [47, 24.5, 15.5], [58, 25, 17], [70, 27, 17]]
  spine.forEach(([x, y, r], i) => s.ball(x, y, r * 0.95, r, R.coral, (a, b, u, v) => {
    if (u < -0.8 && i) return -0.3
    return (v > 0.62 ? -0.12 : 0) + (abs(v - 0.3) < 0.05 ? -0.14 : 0) + (noise(a, b) > 0.965 ? 0.25 : 0)
  }))
  // brass keel and rivets
  s.tube([[34, 41, 2.4], [52, 43.5, 2.8], [74, 42, 2.6]], R.brass)
  for (let i = 0; i < 6; i++) s.px(37 + i * 7, 41 + (i > 1 ? 1 : 0), '#fff6c8')
  // cabin dome
  s.ball(76, 25, 15.5, 15.5, R.brass)
  s.ball(77, 25, 13, 13, R.black, () => -0.2)
  s.glowing(() => s.ball(77, 25, 12, 12, R.gold, (x, y, u, v) => 0.02 - v * 0.25 - u * 0.1))
  // captain krill at the wheel
  s.map(69, 17, [
    '......bb..........',
    '....bbbbbb........',
    '...bbbbbbbb.......',
    '...cccccccc.......',
    '..cccccccccc......',
    '..ccccwwccww......',
    '..ccccwkccwk......',
    '..cccccccccc......',
    '...ccccccccc......',
    '....ccccccc...ww..',
    '..ccccccccc..w..w.',
    '.cccccccccccww..w.',
    '.ccccccccccc.w..w.',
    '..cccccccccc..ww..',
  ], { b: '#1d2f66', c: '#c23b4a', w: '#fff6c8', k: '#1a1020' })
  s.tube([[68, 15, 1], [72, 13.5, 1.2]], R.paper)
  // twin eyes on stalks, long antennae, top hatch
  s.tube([[62, 10, 2.6], [66, 4, 2]], R.coral); s.glowing(() => s.ball(66.5, 4, 3.4, 3.4, R.ice, () => 0.12))
  s.rect(43, 6, 11, 5, R.brass, 0.6); s.rect(45, 3, 7, 3, R.brass, 0.75)
  s.line(48, 3, 46, 0, '#7a431f')
  s.line(86, 14, 95, 6, '#f0655a'); s.line(95, 6, 103, 5, '#ff9a7b')
  s.line(88, 17, 97, 13, '#f0655a'); s.line(97, 13, 103, 14, '#ff9a7b')
  // portholes
  for (const [x, y, r] of [[38, 25, 3.4], [50, 23, 4]]) { s.ball(x, y, r + 1.4, r + 1.4, R.brass); s.glowing(() => s.ball(x, y, r, r, R.gold, () => 0.08)) }
  // headlamp
  s.ball(84, 41, 5, 4.4, R.brass); s.glowing(() => s.ball(86.5, 42, 3, 3, R.gold, () => 0.3))
})

const propeller = (k) => sculpt(12, 30, (s) => {
  const h = [13, 8, 2, 8][k]
  s.poly([[4, 15 - h], [8, 15 - h], [7, 15], [5, 15]], R.brass, 0.7)
  s.poly([[4, 15 + h], [8, 15 + h], [7, 15], [5, 15]], R.brass, 0.4)
  s.ball(6, 15, 3, 3, R.brass)
})

const claw = (open) => sculpt(44, 22, (s) => {
  const spread = open ? 18 : 13
  for (const d of [-1, 1]) {
    s.tube([[22, 5, 2.4], [22 + d * spread, 9, 2.2], [22 + d * (spread + 1), 14, 1.9], [22 + d * (spread - (open ? 1 : 5)), 20, 1.3]], R.steel)
    s.ball(22 + d * spread, 9, 2.2, 2.2, R.brass)
  }
  s.ball(22, 5, 5, 4.6, R.brass)
  s.glowing(() => s.ball(22, 5, 2, 2, open ? R.leaf : R.red, () => 0.25))
})

/* ---------- Shelves, one per tier ---------- */

export const TILE = 16
const tile = (h, draw) => [0, 1, 2, 3].map((k) => sculpt(TILE, h, (s) => draw(s, k), { outline: false }))
const under = (s, y0, ramp, color, k) => { for (let x = 0; x < TILE; x++) { const n = noise(x + k * 16, 3) * 5; for (let y = 0; y < n; y++) s.shade(x, y0 + y, ramp, 0.4 - y * 0.06) } }

const SHELVES = {
  plankton: () => tile(16, (s, k) => { // a bouncy mat of algae
    s.rect(0, 4, 16, 6, R.leaf, (x, y) => 0.75 - (y - 4) * 0.09 + speck(x + k * 16, y) * 2, 0)
    for (let i = 0; i < 5; i++) s.ball(noise(i, k) * 16, 4, 2.4, 2.2, R.leaf, () => 0.12)
    under(s, 10, R.leaf, 0, k)
    s.glowing(() => { for (let i = 0; i < 3; i++) s.px(noise(k, i) * 16, 4 + noise(i, k + 4) * 5, '#dcf08a') })
  }),
  schooler: () => tile(16, (s, k) => { // ship's deck
    s.rect(0, 2, 16, 5, R.wood, (x, y) => (y === 2 ? 0.95 : 0.66) + grain(x + k * 16, y), 0)
    s.rect(0, 8, 16, 4, R.wood, (x, y) => 0.42 + grain(x + k * 7, y), 0)
    s.rect(0, 7, 16, 1, R.wood, 0.05, 0); s.rect(0, 12, 16, 1, R.wood, 0.05, 0)
    if (k % 2) s.rect(7, 2, 1, 5, R.wood, 0.1, 0); else s.rect(12, 8, 1, 4, R.wood, 0.05, 0)
    s.px(k % 2 ? 5 : 2, 4, '#7d9ab5'); s.px(k % 2 ? 9 : 14, 4, '#7d9ab5')
  }),
  rare: () => tile(18, (s, k) => { // carved ruin blocks
    s.rect(0, 2, 16, 13, R.stone, (x, y) => 0.6 - (y - 2) * 0.02 + speck(x + k * 16, y), 0.22)
    s.rect(3, 6, 10, 6, R.stone, 0.32, -0.15)
    const rune = [['.x.x', 'x.x.', '.x.x'], ['xxxx', 'x..x', 'x.xx'], ['x..x', '.xx.', 'x..x'], ['xx.x', '.x.x', 'xxxx']][k]
    s.glowing(() => s.map(6, 8, rune, { x: '#7fd4f5' }))
    under(s, 15, R.leaf, 0, k)
  }),
  deep_cut: () => tile(20, (s, k) => { // crystal bridge
    s.rect(0, 5, 16, 8, R.crystal, (x, y) => 0.42 + ((x + y) % 7 < 3 ? 0.16 : 0), 0.2)
    s.glowing(() => {
      s.poly([[1, 6], [4, 0], [7, 6]], R.crystal, (x) => (x < 4 ? 0.95 : 0.6), 0)
      s.poly([[8, 6], [12, 2 - (k % 2)], [15, 6]], R.crystal, (x) => (x < 12 ? 0.85 : 0.5), 0)
    })
    s.poly([[2, 13], [5, 19 - k], [8, 13]], R.crystal, 0.45); s.poly([[9, 13], [12, 16 + (k % 3)], [15, 13]], R.crystal, 0.35)
  }),
  krillion: () => tile(28, (s, k) => { // the temple floor
    s.rect(0, 1, 16, 5, R.gold, (x, y) => 0.95 - (y - 1) * 0.08, 0)
    s.rect(0, 6, 16, 2, R.gold, 0.2, 0)
    s.rect(0, 8, 16, 14, R.gold, (x, y) => 0.52 + speck(x, y) * 0.6, 0.2)
    s.glowing(() => s.map(3, 10, ['...xxxx...', '..xxxxxx.x', '.xx..xxxxx', 'xx..xx.xxx', 'xx.xx....x', 'x..x.x.x..', '..x..x.x..'], { x: '#fffbd0' }))
    s.rect(0, 22, 16, 3, R.gold, 0.32, 0)
    for (let x = 0; x < 16; x += 4) s.poly([[x, 25], [x + 4, 25], [x + 2, 28]], R.gold, 0.55, 0)
  }),
}

/* ---------- Creatures ---------- */

const angler = (open) => sculpt(128, 100, (s) => {
  const dark = (x, y) => speck(x, y) * 1.6
  s.poly([[4, 34], [28, 48], [28, 58], [5, 76], [12, 55]], R.night, (x, y) => 0.5 + ((x + y) % 5 < 2 ? -0.15 : 0))
  s.tube([[22, 54, 9], [48, 52, 22]], R.night, dark)
  s.poly([[38, 32], [48, 14], [56, 22], [62, 12], [70, 28]], R.night, (x) => 0.45 + (x % 4 < 2 ? 0.1 : -0.1))
  s.ball(68, 54, 40, 34, R.night, (x, y, u, v) => dark(x, y) + (sin(u * 9) * sin(v * 9) > 0.7 ? 0.12 : 0))
  s.poly([[46, 62], [32, 80], [44, 84], [56, 72]], R.night, (x) => 0.6 + (x % 4 < 2 ? 0.1 : -0.12))
  // the mouth
  const hinge = [62, 60], top = open ? [112, 18] : [112, 53], low = open ? [108, 96] : [110, 66]
  if (open) {
    s.poly([hinge, top, [122, 50], low], R.red, (x) => 0.42 - (112 - x) * 0.008, 0)
    s.ball(88, 70, 14, 7, R.pink, () => -0.05, 0.5)
  }
  const lip = (to, ramp) => s.tube([[hinge[0], hinge[1], 3], [to[0], to[1], 4.5]], ramp, dark)
  lip(top, R.night); lip(low, R.night)
  if (open) { s.tube([[64, 62, 7], [84, 84, 9], [104, 95, 5]], R.night, dark) }
  for (let i = 1; i < 9; i++) {
    const f = i / 9 + 0.04, long = (i % 2 ? 15 : 9) * (open ? 1 : 0.8), dir = open ? 1 : 0.6
    const ux = hinge[0] + (top[0] - hinge[0]) * f, uy = hinge[1] + (top[1] - hinge[1]) * f + 2
    const lx = hinge[0] + (low[0] - hinge[0]) * f, ly = hinge[1] + (low[1] - hinge[1]) * f - 2
    s.poly([[ux - 2.5, uy], [ux + 2.5, uy], [ux + 1, uy + long * dir]], R.bone, 0.85)
    s.poly([[lx - 2.5, ly], [lx + 2.5, ly], [lx + 1, ly - long * dir * 0.9]], R.bone, 0.7)
  }
  // eye, brow, lure stalk
  s.ball(74, 36, 8, 8, R.night, () => -0.25)
  s.glowing(() => { s.ball(75, 36, 6, 6, R.gold, () => 0.1); s.rect(76, 32, 2, 8, R.black, 0, 0) })
  s.tube([[64, 26, 3], [84, 29, 3]], R.night, () => 0.1)
  s.tube([[62, 24, 2], [66, 8, 1.6], [84, 3, 1.4], [98, 8, 1.2]], R.night, () => 0.15)
  s.glowing(() => s.ball(101, 12, 5, 5, R.gold, () => 0.3))
})

const jelly = (ramp, r) => sculpt(r * 2 + 6, floor(r * 1.5) + 6, (s) => {
  const c = r + 3
  s.glowing(() => {
    s.ball(c, r + 2, r, r, ramp, (x, y, u, v) => (v > 0.05 ? null : -0.08 + (abs(sin(u * 7)) < 0.2 ? 0.14 : 0)))
    s.ball(c, r + 2, r, r * 0.3, ramp, (x, y, u) => (floor((u + 1) * 5) % 2 ? -0.3 : -0.18))
    s.ball(c, r * 0.72, r * 0.42, r * 0.28, ramp, (x, y, u, v) => 0.26)
  })
})

const fish = (body, stripe, w = 18) => [0, 1].map((k) => sculpt(w, w * 0.7 | 0, (s) => {
  const h = (w * 0.7 | 0) / 2
  s.poly([[1, h - 4 + k], [w * 0.36, h], [1, h + 4 - k]], stripe, 0.55)
  s.poly([[w * 0.4, h - 1], [w * 0.55, 0.5], [w * 0.75, h - 2]], stripe, 0.6)
  s.ball(w * 0.6, h, w * 0.33, h * 0.68, body, (x, y, u) => (abs(u + 0.1) < 0.13 ? -0.28 : 0))
  s.px(w * 0.8, h - 1, '#ffffff'); s.px(w * 0.8 + 1, h - 1, '#0a0a1c')
}))

const turtle = () => [0, 1].map((k) => sculpt(46, 32, (s) => {
  s.ball(40, 14, 5, 4, R.leaf); s.px(42, 13, '#0a0a1c')
  s.tube([[30, 18, 3.4], [k ? 26 : 34, k ? 29 : 27, 2]], R.leaf, speck); s.tube([[12, 18, 2.6], [k ? 5 : 8, 25, 1.6]], R.leaf)
  s.ball(22, 15, 16, 10.5, R.kelp, (x, y, u, v) => (v > 0.55 ? 0.25 : abs(sin(u * 6 + v)) < 0.16 || abs(v + 0.15) < 0.06 ? -0.24 : 0.05))
}))

const manta = () => [0, 1, 2].map((k) => sculpt(70, 34, (s) => {
  const f = [-10, 0, 9][k]
  s.poly([[14, 17], [30, 17 + f], [40, 10 + f * 0.4], [58, 14], [62, 18], [56, 21], [38, 24 - f * 0.1]], R.sea, (x, y) => 0.5 - (y - 12) * 0.018)
  s.poly([[28, 14], [36, 16 + f * 1.4 < 2 ? 2 : 16 + f * 1.4], [48, 15]], R.sea, 0.72)
  s.line(16, 17, 1, 20, '#12407a'); s.px(56, 15, '#ffffff')
  s.poly([[58, 20], [66, 21], [60, 23]], R.sea, 0.35)
}))

const squid = () => [0, 1].map((k) => sculpt(74, 40, (s) => {
  for (let i = 0; i < 6; i++) s.tube([[30, 14 + i * 2, 2.4], [16, 10 + i * 4 + k * 2, 1.8], [3 + (i % 2) * 5, 6 + i * 5.4 - k * 3, 1]], R.red)
  s.poly([[58, 19], [66, 4], [72, 19], [66, 34]], R.red, 0.55)
  s.ball(48, 19, 20, 9, R.red, (x, y) => (noise(x, y) > 0.9 ? 0.2 : 0))
  s.ball(32, 19, 7, 7, R.red)
  s.glowing(() => s.ball(32, 18, 4, 4, R.gold, () => 0.1)); s.rect(31, 17, 3, 3, R.black, 0, 0)
}))

const dumbo = () => [0, 1].map((k) => sculpt(40, 36, (s) => {
  for (let i = 0; i < 6; i++) s.tube([[10 + i * 4, 22, 2.6], [6 + i * 5.6, 31 + ((i + k) % 2) * 2, 1.4]], R.pink)
  s.poly([[7, 12], [0, 6 + k * 6], [4, 16]], R.pink, 0.7); s.poly([[33, 12], [39, 6 + k * 6], [36, 16]], R.pink, 0.45)
  s.ball(20, 14, 14, 12, R.pink)
  s.ball(14, 18, 2.4, 3, R.black, () => -0.3); s.ball(27, 18, 2.4, 3, R.black, () => -0.3)
  s.px(14, 17, '#fff'); s.px(27, 17, '#ffffff')
}))

const gulper = () => [0, 1].map((k) => sculpt(100, 40, (s) => {
  const pts = []
  for (let i = 0; i <= 12; i++) pts.push([3 + i * 5.4, 20 + sin(i * 0.9 + k * PI) * (7 - i * 0.4), 0.8 + i * 0.6])
  s.tube(pts, R.night, (x, y, t) => (floor(t / 4) % 2 ? -0.06 : 0.04))
  s.poly([[66, 20], [96, 8], [98, 14], [80, 38], [70, 30]], R.night, 0.5)
  s.poly([[72, 21], [94, 13], [80, 34]], R.red, 0.3, 0)
  s.glowing(() => { s.px(84, 11, '#9df5e0'); s.px(85, 11, '#9df5e0'); s.ball(4, 21, 2, 2, R.pink, () => 0.3) })
}))

const krill = () => [0, 1].map((k) => sculpt(20, 13, (s) => {
  s.glowing(() => {
    s.tube([[2, 9, 1.3], [6, 6, 2], [11, 5, 2.4], [15, 6, 2.2]], R.pink, (x, y, t) => (floor(t / 2) % 2 ? -0.12 : 0.08))
    for (let i = 0; i < 4; i++) s.line(7 + i * 2, 8, 5 + i * 2 + k, 11, '#ff6fa5')
    s.line(16, 5, 19, 2 + k, '#ffa9c0'); s.line(16, 6, 19, 5 + k, '#ffa9c0')
  })
  s.px(15, 5, '#0a0a1c')
}))

/* ---------- Scenery that sits on ledges (anchored bottom-centre) ---------- */

const tree = (s, r, x, y, a, len, rad, ramp, depth, spread = 0.55, tips) => {
  const x2 = x + cos(a) * len, y2 = y + sin(a) * len
  s.tube([[x, y, rad], [x2, y2, rad * 0.78]], ramp)
  if (!depth) { if (tips) s.ball(x2, y2, rad + 0.5, rad + 0.5, tips, () => 0.15); return }
  const n = r() > 0.75 ? 3 : 2
  for (let i = 0; i < n; i++) tree(s, r, x2, y2, a + (i - (n - 1) / 2) * spread * 2 + (r() - 0.5) * 0.3, len * (0.68 + r() * 0.2), rad * 0.78, ramp, depth - 1, spread, tips)
}
const prism = (s, x, y, a, len, wd, ramp) => {
  const dx = cos(a), dy = sin(a), nx = -dy, ny = dx, e = len - wd * 1.4
  const p = (l, w) => [x + dx * l + nx * w, y + dy * l + ny * w]
  s.poly([p(0, -wd), p(e, -wd), p(len, 0), p(e, wd * 0.2), p(0, wd * 0.2)], ramp, 0.78, 0.1)
  s.poly([p(0, wd * 0.2), p(e, wd * 0.2), p(len, 0), p(e, wd), p(0, wd)], ramp, 0.38, 0.05)
}
const cluster = (seed, ramp, size = 1, glow = true) => sculpt(46 * size | 0, 44 * size | 0, (s) => {
  const r = rng(seed), cx = 23 * size, y = 43 * size
  const go = () => { for (let i = 0; i < 7; i++) { const a = -PI / 2 + (i - 3) * 0.24 + (r() - 0.5) * 0.16; prism(s, cx + (i - 3) * 3.6 * size, y, a, (18 + r() * 20 - abs(i - 3) * 3) * size, (2.4 + r() * 2) * size, ramp) } }
  glow ? s.glowing(go) : go()
})
const column = (seed, h, broken, ramp = R.ruin) => sculpt(26, h, (s) => {
  const r = rng(seed)
  s.poly([[6, 6], [20, 6], [20, h - 5], [6, h - 5]], ramp, (x, y) => {
    if (broken && y < 12 + sin(x * 0.9) * 4 + (x % 5)) return null
    return 0.85 - abs(x - 9) * 0.05 + (x % 3 === 0 ? -0.16 : 0) + speck(x, y) - (y % 22 === 0 ? 0.3 : 0)
  }, 0)
  if (!broken) { s.rect(2, 1, 22, 4, ramp, 0.75); s.rect(4, 5, 18, 3, ramp, 0.45) }
  s.rect(3, h - 6, 20, 3, ramp, 0.65); s.rect(1, h - 3, 24, 3, ramp, 0.5)
  for (let i = 0; i < 3; i++) { const y = 14 + r() * (h - 28); s.tube([[6, y, 1.6], [12 + r() * 6, y + 7, 1.2]], R.leaf) }
})

const DECOR = {
  // 0 sunlit reef
  branch: () => [[11, R.pink, R.paper], [22, R.coral, R.sand], [35, R.crystal, R.pink], [48, R.gold, R.paper]].map(([k, ramp, tips]) => sculpt(44, 40, (s) => { const r = rng(k); for (const a of [-2.1, -1.57, -1.05]) tree(s, r, 22 + (a + 1.57) * 6, 39, a, 11, 2.7, ramp, 3, 0.42, tips) })),
  brain: () => [R.leaf, R.sand, R.pink].map((ramp, k) => sculpt(34, 22, (s) => s.ball(17, 20, 15, 18, ramp, (x, y, u, v) => (y > 21 ? null : sin(x * 0.9 + sin(y * 0.7 + k) * 2.2) > 0.45 ? -0.26 : 0.06)))),
  tubes: () => [R.gold, R.crystal, R.ice].map((ramp, k) => sculpt(34, 38, (s) => { const r = rng(k + 5); for (let i = 0; i < 5; i++) { const x = 6 + i * 5.5, h = 14 + r() * 19, l = (i - 2) * 1.2; s.tube([[x, 38, 2.6], [x + l, 38 - h, 3.4]], ramp, (a, b, t) => (floor(t / 3) % 2 ? -0.07 : 0.05)); s.ball(x + l, 38 - h, 3, 1.6, R.black, () => -0.2) } })),
  fan: () => [R.red, R.crystal].map((ramp, k) => sculpt(40, 40, (s) => { s.ball(20, 18, 18, 17, ramp, (x, y, u, v) => { const a = Math.atan2(y - 38, x - 20), d = Math.hypot(y - 38, x - 20); return abs(sin(a * 13 + sin(d * 0.35) * 0.6)) < 0.42 || floor(d) % 5 === 0 ? 0 : null }); s.tube([[20, 40, 1.8], [20, 24, 1.2]], ramp) })),
  anemone: () => [R.pink, R.leaf].map((ramp, k) => sculpt(34, 24, (s) => { for (let i = 0; i < 13; i++) { const x = 5 + i * 2; s.tube([[x, 20, 1.5], [x + (i - 6) * 0.7, 6 + abs(i - 6) * 0.8 + (i % 2) * 3, 1.5]], ramp, (a, b, t) => (t > 9 ? 0.3 : 0)) } s.ball(17, 22, 12, 5, R.coral) })),
  clam: () => [sculpt(32, 24, (s) => { s.ball(16, 21, 14, 7, R.crystal, (x, y, u) => (floor((u + 1) * 5) % 2 ? -0.12 : 0.05)); s.ball(16, 16, 12, 3.5, R.pink, () => -0.1); s.glowing(() => s.ball(16, 14, 3.2, 3.2, R.paper, () => 0.2)); s.ball(16, 11, 14, 9, R.crystal, (x, y, u, v) => (v > 0 ? null : floor((u + 1) * 5) % 2 ? -0.12 : 0.08)) })],
  star: () => [R.gold, R.pink].map((ramp) => sculpt(20, 14, (s) => { for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i * 2 * PI) / 5; s.tube([[10, 8, 3], [10 + cos(a) * 8, 8 + sin(a) * 6, 1.2]], ramp) } })),
  // 1 kelp forest
  fern: () => [1, 2, 3].map((k) => sculpt(40, 44, (s) => { const r = rng(k); for (let i = 0; i < 6; i++) { const l = (i - 2.5) * 5, h = 18 + r() * 22; s.tube([[20 + l * 0.3, 44, 2], [20 + l, 44 - h * 0.6, 2.4], [20 + l * 1.5, 44 - h, 0.8]], R.kelp, (x, y, t) => (floor(t / 3) % 2 ? -0.1 : 0.08)) } })),
  urchin: () => [R.crystal, R.red].map((ramp) => sculpt(26, 22, (s) => { for (let i = 0; i < 15; i++) { const a = PI + (i / 14) * PI; s.line(13, 15, 13 + cos(a) * 12, 15 + sin(a) * 13, ramp[i % 2 ? 3 : 4]) } s.ball(13, 16, 6.5, 6, ramp) })),
  shroom: () => [R.ice, R.leaf, R.pink].map((ramp, k) => sculpt(36, 34, (s) => { for (const [x, h, r] of [[9, 14, 6], [24, 26, 9], [16, 9, 4]]) { s.tube([[x + 2, 34, 1.8], [x, 34 - h, 1.6]], R.bone, () => -0.1); s.glowing(() => s.ball(x, 34 - h, r, r * 0.8, ramp, (a, b, u, v) => (v > 0.15 ? null : sin(u * 8) > 0.8 ? 0.25 : 0.05))) } })),
  // 2 wreck field
  crate: () => [ITEMS.other[0](), sculpt(24, 22, (s) => s.rect(1, 2, 22, 20, R.wood, (x, y) => ((y - 2) % 6 === 5 ? 0.08 : 0.5 + grain(x, y))))],
  barrel: () => [sculpt(24, 30, (s) => s.ball(12, 16, 12, 24, R.wood, (x, y, u) => (y < 2 || y > 28 ? null : y % 11 < 2 ? 0.25 : floor((u + 1) * 4) % 2 ? -0.12 : 0.02)))],
  anchor: () => [sculpt(36, 44, (s) => { s.tube([[18, 9, 2.4], [18, 38, 2.6]], R.steel, speck); s.tube([[9, 13, 1.8], [27, 13, 1.8]], R.steel); s.tube([[3, 26, 1.4], [7, 35, 2.6], [18, 40, 3], [29, 35, 2.6], [33, 26, 1.4]], R.steel, speck); for (let i = 0; i < 12; i++) s.ball(18 + cos(i / 2) * 4, 5 + sin(i / 2) * 4, 1.3, 1.3, R.steel); s.tube([[14, 18, 1.4], [20, 26, 1.2]], R.leaf) })],
  chest: () => [sculpt(38, 32, (s) => { s.glowing(() => { for (let i = 0; i < 16; i++) s.ball(6 + noise(i, 1) * 26, 15 + noise(i, 2) * 4, 2.3, 2.2, R.gold, () => 0.12) }); s.rect(2, 18, 34, 13, R.wood, (x, y) => 0.5 + grain(x, y)); for (const x of [2, 17, 32]) s.rect(x, 18, 4, 13, R.brass, 0.65); s.poly([[2, 15], [5, 3], [33, 3], [36, 15], [32, 13], [6, 13]], R.wood, 0.4); s.rect(17, 3, 4, 10, R.brass, 0.6); s.rect(17, 21, 4, 5, R.brass, 0.9) })],
  cannon: () => [sculpt(48, 28, (s) => { s.tube([[8, 17, 6.5], [42, 9, 4.6]], R.black, () => 0.08); s.ball(42, 9, 3, 3, R.black, () => -0.3); s.ball(17, 21, 6.5, 6.5, R.wood, (x, y, u, v) => (abs(u) < 0.14 || abs(v) < 0.14 ? 0.15 : u * u + v * v < 0.5 ? -0.3 : 0)) })],
  mast: () => [sculpt(56, 80, (s) => { s.tube([[24, 80, 3], [30, 4, 2.2]], R.wood, grain); s.tube([[6, 22, 1.8], [52, 28, 1.8]], R.wood); s.poly([[8, 24], [50, 29], [46, 50], [38, 44], [30, 56], [20, 46], [10, 52]], R.paper, (x, y) => 0.42 - (y - 24) * 0.007 + (x % 9 === 0 ? -0.15 : 0)); s.map(24, 33, ['.xxxxx.', 'xxxxxxx', 'x..x..x', 'xxx.xxx', '.xxxxx.', '.x.x.x.'], { x: '#4a3b4f' }) })],
  // 3 sunken ruins
  column: () => [column(1, 58, false), column(2, 40, true), column(3, 28, true)],
  urn: () => [ITEMS.history[0]()],
  brazier: () => [sculpt(26, 40, (s) => { s.glowing(() => { s.ball(13, 11, 6.5, 8, R.ice, () => 0.12); s.poly([[8, 9], [12, 0], [15, 8]], R.ice, 0.9, 0); s.poly([[14, 9], [18, 3], [19, 10]], R.ice, 0.7, 0) }); s.poly([[3, 15], [23, 15], [18, 22], [8, 22]], R.brass, 0.55); s.tube([[13, 22, 2], [13, 35, 2]], R.brass); s.rect(6, 36, 14, 4, R.ruin, 0.6) })],
  idol: () => [sculpt(40, 60, (s) => { // seated krill god
    s.rect(3, 50, 34, 9, R.ruin, (x, y) => 0.55 + speck(x, y)); s.rect(7, 45, 26, 5, R.ruin, 0.7)
    s.tube([[28, 45, 6], [30, 32, 8], [22, 20, 8]], R.ruin, (x, y, t) => (floor(t / 5) % 2 ? -0.15 : 0.05) + speck(x, y))
    s.ball(18, 17, 11, 9, R.ruin, speck)
    for (let i = 0; i < 4; i++) s.tube([[24, 28 + i * 4, 1.8], [11, 32 + i * 4, 1.5]], R.ruin)
    s.tube([[13, 10, 1.4], [6, 1, 1]], R.ruin); s.tube([[18, 9, 1.4], [18, 0, 1]], R.ruin)
    s.glowing(() => s.ball(13, 16, 3, 3, R.ice, () => 0.25))
  })],
  // 4 crystal caves
  shard: () => [cluster(3, R.crystal), cluster(9, R.ice), cluster(14, R.pink), cluster(21, R.crystal, 0.6), cluster(28, R.ice, 0.6)],
  geode: () => [R.crystal, R.ice].map((ramp) => sculpt(38, 28, (s) => { s.ball(19, 16, 18, 14, R.basalt, (x, y) => (y > 26 ? null : speck(x, y))); s.glowing(() => s.ball(20, 15, 12, 9, ramp, (x, y) => ((x + y) % 5 < 2 ? 0.2 : (x - y + 40) % 6 < 2 ? -0.2 : 0))) })),
  // 5 vents
  smoker: () => [[60, 1], [42, 2], [76, 3]].map(([h, k]) => sculpt(38, h, (s) => { const r = rng(k), pts = [[19, h, 13]]; for (let i = 1; i < 6; i++) pts.push([19 + (r() - 0.5) * 7, h - (i * (h - 6)) / 5, 12 - i * 1.5]); s.tube(pts, R.basalt, (x, y) => (noise(x >> 1, y >> 1) - 0.5) * 0.4); const [tx, ty] = pts.at(-1); s.glowing(() => { s.ball(tx, ty - 1, 4, 2, R.red, () => 0.2); for (let i = 0; i < 7; i++) { const y = 12 + r() * (h - 18); s.line(19 + (r() - 0.5) * 10, y, 19 + (r() - 0.5) * 12, y + 5, '#ff8757') } }) })),
  worms: () => [1, 2].map((k) => sculpt(38, 42, (s) => { const r = rng(k + 3); for (let i = 0; i < 8; i++) { const x = 5 + i * 4, h = 14 + r() * 20, t = x + (r() - 0.5) * 6; s.tube([[x, 42, 1.8], [t, 42 - h, 1.8]], R.paper, (a, b, l) => (floor(l / 3) % 2 ? -0.18 : -0.02)); s.ball(t, 40 - h, 2.8, 4, R.red, () => 0.12) } })),
  ember: () => [1, 2].map((k) => sculpt(34, 20, (s) => { s.ball(17, 18, 16, 16, R.basalt, (x, y) => (y > 19 ? null : (noise(x >> 1, y >> 1) - 0.5) * 0.3)); s.glowing(() => { const r = rng(k); for (let i = 0; i < 4; i++) { const x = 6 + r() * 20; s.line(x, 19, x + 3, 13, '#ff8757'); s.line(x + 3, 13, x + r() * 6, 6 + r() * 4, '#ffc987') } }) })),
  // 6 hadal bones
  skull: () => [sculpt(56, 44, (s) => { // long-dead leviathan
    s.tube([[22, 26, 12], [50, 32, 5]], R.bone, speck); s.ball(18, 20, 17, 16, R.bone, speck)
    s.ball(20, 20, 6, 7, R.black, () => -0.4); s.ball(40, 28, 2.6, 2, R.black, () => -0.4)
    for (let i = 0; i < 6; i++) s.poly([[27 + i * 4.4, 36], [31 + i * 4.4, 36], [29 + i * 4.4, 43 - (i % 2) * 2]], R.bone, 0.8)
    s.glowing(() => s.ball(21, 21, 1.8, 1.8, R.ice, () => 0.3))
  })],
  ribs: () => [sculpt(60, 52, (s) => { for (let i = 0; i < 5; i++) s.tube([[8 + i * 11, 52, 2], [3 + i * 11, 26, 2.4], [12 + i * 11, 6, 2.2], [22 + i * 9, 3, 1.4]], R.bone, speck); s.tube([[4, 8, 2.4], [58, 5, 2.4]], R.bone, (x, y, t) => (floor(t / 5) % 2 ? -0.2 : 0.06)) })],
  lantern: () => [sculpt(22, 40, (s) => { s.tube([[11, 40, 1.8], [11, 18, 1.6]], R.gold); s.rect(4, 6, 14, 3, R.gold, 0.7); s.glowing(() => s.rect(6, 9, 10, 9, R.gold, 0.9)); s.rect(4, 18, 14, 2, R.gold, 0.5); s.line(6, 9, 6, 17, '#8a3d10'); s.line(15, 9, 15, 17, '#8a3d10'); s.poly([[5, 6], [11, 0], [17, 6]], R.gold, 0.6) })],
  gold: () => [sculpt(44, 20, (s) => { s.glowing(() => { for (let i = 0; i < 46; i++) { const u = noise(i, 5) * 2 - 1; s.ball(22 + u * 19, 19 - noise(i, 6) * 15 * (1 - u * u), 2.4, 2, R.gold, () => 0.08 * (i % 3)) } }) })],
}

/* ---------- Set pieces for the far layer ---------- */

const BACK = {
  arch: () => sculpt(250, 190, (s) => {
    const rock = (x, y) => (noise(x >> 2, y >> 2) - 0.5) * 0.24
    s.tube([[24, 190, 30], [34, 110, 26], [74, 44, 26], [140, 34, 24], [198, 66, 26], [216, 130, 26], [222, 190, 34]], R.stone, rock)
    const r = rng(8)
    for (let i = 0; i < 22; i++) { const x = 14 + r() * 220, top = abs(x - 125) < 70 ? 14 : 60 + r() * 70; s.ball(x, top + 6 + r() * 10, 7 + r() * 8, 5 + r() * 5, [R.pink, R.gold, R.crystal, R.leaf, R.coral][i % 5], (a, b) => (sin(a * 1.2 + sin(b)) > 0.4 ? -0.2 : 0)) }
    for (let i = 0; i < 6; i++) tree(s, r, 40 + i * 34, 30 + abs(i - 2.5) * 12, -1.57 + (r() - 0.5) * 0.5, 9, 2.4, [R.coral, R.pink, R.gold][i % 3], 2, 0.45)
  }),
  whale: () => sculpt(230, 90, (s) => {
    s.poly([[4, 26], [34, 44], [6, 64], [18, 45]], R.sea, 0.5)
    s.tube([[26, 45, 5], [70, 42, 18], [130, 42, 31], [186, 44, 28], [208, 46, 18]], R.sea, (x, y, t, u, v) => (v > 0.35 ? 0.3 + (y % 4 < 2 ? -0.16 : 0) : speck(x, y)))
    s.poly([[142, 58], [116, 88], [126, 88], [164, 62]], R.sea, 0.4); s.poly([[92, 26], [80, 12], [106, 20]], R.sea, 0.6)
    s.ball(196, 44, 2.6, 2.6, R.black, () => -0.3); s.px(196, 43, '#ffffff')
    s.line(222, 54, 176, 60, '#0b2447')
  }),
  galleon: () => sculpt(270, 210, (s) => {
    const plank = (x, y) => ((y + (x >> 4)) % 8 === 0 ? 0.12 : 0.46 + grain(x, y))
    s.tube([[92, 150, 4], [80, 8, 2.6]], R.wood, grain); s.tube([[160, 150, 4.4], [168, 22, 3]], R.wood, grain); s.tube([[216, 140, 3], [238, 54, 2]], R.wood, grain)
    s.tube([[40, 44, 2], [122, 34, 2]], R.wood); s.tube([[126, 52, 2], [210, 62, 2]], R.wood); s.tube([[54, 86, 2], [122, 80, 2]], R.wood)
    const sail = (pts) => s.poly(pts, R.paper, (x, y) => { const h = noise(x >> 3, y >> 3); return h > 0.86 ? null : 0.4 + sin(x * 0.12) * 0.1 }, 0.08)
    sail([[44, 46], [118, 36], [116, 74], [100, 68], [80, 82], [52, 74]]); sail([[130, 54], [206, 64], [198, 108], [176, 96], [160, 112], [136, 98]])
    s.poly([[14, 118], [44, 128], [200, 128], [204, 96], [258, 92], [250, 160], [216, 196], [70, 198], [36, 166]], R.wood, plank)
    s.poly([[116, 150], [150, 144], [158, 176], [138, 190], [112, 178]], R.black, 0.05, -0.15)
    s.tube([[14, 118, 2.4], [44, 128, 2.6], [200, 128, 2.6]], R.wood, () => 0.15); s.tube([[204, 96, 2.6], [258, 92, 2.6]], R.wood, () => 0.15)
    for (let i = 0; i < 6; i++) if (i !== 3 && i !== 2) s.rect(58 + i * 24, 144, 9, 8, R.black, 0.1, -0.1)
    s.glowing(() => { s.rect(220, 106, 9, 10, R.gold, 0.6); s.rect(236, 105, 9, 10, R.gold, 0.6) })
    s.tube([[14, 118, 3], [2, 106, 1.5]], R.brass)
  }),
  colossus: () => sculpt(230, 250, (s) => {
    const old = (x, y) => (noise(x >> 1, y >> 1) - 0.5) * 0.18 + (y % 24 === 0 ? -0.18 : 0)
    for (const x of [8, 40, 176, 208]) { s.rect(x, 70, 15, 170, R.ruin, (a, b) => 0.68 - (a - x) * 0.028 + (a % 4 === 0 ? -0.14 : 0) + old(a, b), 0); s.rect(x - 4, 62, 23, 8, R.ruin, 0.7) }
    s.poly([[0, 62], [115, 6], [230, 62]], R.ruin, (x, y) => 0.5 + old(x, y)); s.poly([[34, 56], [115, 18], [196, 56]], R.ruin, 0.24, -0.12)
    s.rect(0, 236, 230, 14, R.ruin, (x, y) => 0.55 + old(x, y))
    s.tube([[150, 236, 26], [156, 180, 30], [138, 130, 28], [112, 108, 24]], R.ruin, (x, y, t) => (floor(t / 14) % 2 ? -0.1 : 0.04) + old(x, y))
    s.ball(100, 106, 30, 24, R.ruin, old)
    for (let i = 0; i < 5; i++) s.tube([[128, 150 + i * 16, 5], [82, 158 + i * 16, 4], [74, 172 + i * 14, 3]], R.ruin, old)
    s.tube([[86, 88, 3], [58, 50, 2], [60, 30, 1.4]], R.ruin); s.tube([[100, 84, 3], [94, 48, 2], [104, 28, 1.4]], R.ruin)
    s.ball(84, 102, 9, 9, R.ruin, () => -0.3); s.glowing(() => s.ball(84, 102, 6, 6, R.ice, () => 0.2))
  }),
  cavern: () => sculpt(240, 200, (s) => {
    const r = rng(77)
    for (let i = 0; i < 17; i++) { const a = -PI / 2 + (r() - 0.5) * 1.5, ramp = [R.crystal, R.ice, R.crystal, R.pink][i % 4]; const go = () => prism(s, 40 + r() * 160, 200, a, 70 + r() * 120, 6 + r() * 11, ramp); i % 3 ? go() : s.glowing(go) }
  }),
  volcano: () => sculpt(260, 200, (s) => {
    s.poly([[0, 200], [70, 90], [102, 34], [150, 30], [186, 88], [260, 200]], R.basalt, (x, y) => (x < 124 ? 0.55 : 0.3) + (noise(x >> 2, y >> 3) - 0.5) * 0.3)
    s.glowing(() => {
      s.ball(126, 34, 24, 6, R.red, () => 0.3)
      const r = rng(4)
      for (let i = 0; i < 7; i++) { let x = 106 + r() * 40, y = 36; const drift = (x - 126) * 0.05; while (y < 196) { const nx = x + drift * 2 + (r() - 0.5) * 9, ny = y + 6 + r() * 10; s.tube([[x, y, 2.2 - y * 0.007], [nx, ny, 2 - y * 0.007]], R.red, () => 0.28 - y * 0.001); x = nx; y = ny; if (r() > 0.93) break } }
    })
    for (const [x, h] of [[24, 60], [214, 74], [240, 44]]) s.tube([[x, 200, 14], [x + 3, 200 - h, 7]], R.basalt, (a, b) => (noise(a >> 1, b >> 1) - 0.5) * 0.3)
  }),
  leviathan: () => sculpt(300, 170, (s) => {
    const spine = []
    for (let i = 0; i <= 20; i++) spine.push([20 + i * 11, 50 - sin(i * 0.19) * 34 + (i > 14 ? (i - 14) * 5 : 0), 3 + sin((i / 20) * PI) * 4])
    for (let i = 3; i < 17; i++) { const [x, y] = spine[i], l = 40 + sin((i / 20) * PI) * 70; s.tube([[x, y, 2.6], [x - 12, y + l * 0.45, 2.4], [x + 2, y + l, 1.4]], R.bone, () => -0.12) }
    s.tube(spine, R.bone, (x, y, t) => (floor(t / 5) % 2 ? -0.25 : 0.04))
    s.ball(252, 64, 24, 21, R.bone, speck); s.tube([[262, 70, 13], [294, 86, 5]], R.bone, speck); s.tube([[250, 88, 5], [288, 104, 3]], R.bone)
    s.ball(258, 60, 8, 9, R.black, () => -0.4); s.glowing(() => s.ball(259, 61, 3, 3, R.ice, () => 0.3))
    for (let i = 0; i < 6; i++) s.poly([[264 + i * 5, 80 + i], [268 + i * 5, 80 + i], [266 + i * 5, 92 + i]], R.bone, 0.75)
  }),
  mound: () => sculpt(330, 92, (s) => { // floating crag that the set pieces stand on
    const r = rng(77)
    for (let row = 5; row >= 0; row--) for (let i = 0, n = 15 - row * 2; i < n; i++) {
      const w = 158 * (1 - row * 0.155), x = 165 + ((i + 0.5) / n - 0.5) * 2 * w + (r() - 0.5) * 8
      s.ball(x, 14 + row * 12 + r() * 5, 13 + r() * 5, 10 + r() * 7, R.stone, (a, b, u, v) => speck(a, b) * 1.6 - (v > 0.3 ? 0.15 : 0))
    }
    for (let i = 0; i < 46; i++) { const x = 14 + i * 6.6; s.ball(x, 7 + r() * 3, 6 + r() * 3, 3 + r() * 2, R.kelp, (a, b) => speck(a, b) * 2) }
    for (let i = 0; i < 16; i++) { const x = 20 + r() * 290; s.tube([[x, 10, 1.6], [x + r() * 4 - 2, 18 + r() * 18, 0.7]], R.kelp) }
  }),
  palace: () => sculpt(300, 260, (s) => {
    const wall = (x, y) => 0.42 + speck(x, y) + ((x + (floor(y / 8) % 2) * 8) % 16 === 0 || y % 8 === 0 ? -0.14 : 0)
    const tower = (x, w, y) => { s.rect(x, y, w, 260 - y, R.gold, wall, 0); s.ball(x + w / 2, y, w / 2 + 4, w * 0.7, R.gold, (a, b, u, v) => (v > 0 ? null : floor((u + 1) * 4) % 2 ? -0.14 : 0.05)); s.tube([[x + w / 2, y - w * 0.7, 1.6], [x + w / 2, y - w * 0.7 - 16, 0.8]], R.gold); s.glowing(() => { for (let b = y + 14; b < 230; b += 26) s.rect(x + w / 2 - 3, b, 6, 10, R.gold, 0.95, 0) }) }
    tower(20, 34, 120); tower(246, 34, 120); tower(66, 40, 78); tower(194, 40, 78); tower(118, 64, 52)
    s.rect(0, 190, 300, 70, R.gold, wall)
    s.ball(150, 258, 40, 62, R.gold, () => -0.2); s.glowing(() => s.ball(150, 260, 30, 50, R.gold, (x, y, u) => (x % 8 === 0 ? -0.35 : 0.15)))
  }),
}

/* ---------- Surface ---------- */

const palm = (flip) => sculpt(150, 96, (s) => {
  const f = (x) => (flip ? 150 - x : x)
  s.ball(75, 98, 72, 26, R.sand, speck); s.ball(75, 90, 46, 14, R.leaf, (x, y) => speck(x, y) * 2)
  for (const [x, tx, ty] of [[70, 52, 24], [84, 104, 36]]) {
    s.tube([[f(x), 84, 3.4], [f((x + tx) / 2 + 3), (84 + ty) / 2, 2.6], [f(tx), ty, 2]], R.wood, (a, b) => (b % 4 === 0 ? -0.18 : 0.05))
    for (let i = 0; i < 7; i++) { const a = PI + (i / 6) * PI, l = 20; s.tube([[f(tx), ty, 2], [f(tx + cos(a) * l * 0.6), ty + sin(a) * l * 0.5 - 2, 2.4], [f(tx + cos(a) * l), ty + sin(a) * l * 0.3 + 8, 0.9]], R.leaf, (x, y, t) => (floor(t / 2) % 2 ? -0.12 : 0.06)) }
    s.ball(f(tx - 2), ty + 3, 2.4, 2.4, R.wood); s.ball(f(tx + 3), ty + 4, 2.4, 2.4, R.wood)
  }
})
const cloud = (seed, w) => sculpt(w, 34, (s) => { const r = rng(seed); for (let i = 0; i < 9; i++) { const u = i / 8; s.ball(12 + u * (w - 24), 26 - sin(u * PI) * 10 + r() * 3, 9 + r() * 5, 7 + r() * 4, ['#8a4d8a', '#c56a8c', '#f09a90', '#ffc6a0', '#ffe8c4'], (x, y) => (y > 30 ? null : 0)) } }, { outline: false })
const gull = () => [0, 1].map((k) => sculpt(17, 9, (s) => s.map(1, 1, k ? ['.......ww......', 'ww....wwww..ww.', '.wwwwwwwwwwww..', '...ww.www......'] : ['..w.......w....', '...ww...ww.....', '....wwwww......', '.....www.......'], { w: '#fff6ee' })))

/* ---------- Build on first use, then keep ---------- */

const cache = new Map()
const lazy = (table) => new Proxy({}, { get: (_, name) => {
  const id = table[name]
  if (!id) return undefined
  if (!cache.has(id)) cache.set(id, id())
  return cache.get(id)
} })

export const decor = lazy(DECOR)
export const back = lazy(BACK)
export const shelf = lazy(SHELVES)
export const art = lazy({
  sub: subBody, prop: () => [0, 1, 2, 3].map(propeller), claw: () => [claw(false), claw(true)],
  angler: () => [angler(true), angler(false)], jelly: () => jelly(R.pink, 44),
  jellies: () => [jelly(R.pink, 11), jelly(R.ice, 14), jelly(R.crystal, 9)],
  clown: () => fish(R.coral, R.paper), tang: () => fish(R.sea, R.gold, 20), gild: () => fish(R.gold, R.coral, 14), ghost: () => fish(R.bone, R.ice, 16),
  turtle, manta, squid, dumbo, gulper, krill,
  palms: () => [palm(false), palm(true)], clouds: () => [cloud(2, 90), cloud(5, 130), cloud(9, 64)], gull,
  bubble: () => [sculpt(5, 5, (s) => s.map(0, 0, ['.xx.', 'x..x', 'x..x', '.xx.'], { x: '#dcf8ff' }), { outline: false }), sculpt(8, 8, (s) => s.map(0, 0, ['..xxx..', '.x...x.', 'x.w...x', 'x.....x', 'x.....x', '.x...x.', '..xxx..'], { x: '#dcf8ff', w: '#ffffff' }), { outline: false })],
})

// The object a player keeps for a whole run. Each run moves the seed on; the step of 7 gives a crew of 8 different objects.
const LIST = Object.values(ITEMS).flat()
const itemCache = new Map()
export function itemAt(seed, player) {
  const i = (seed + player * 7) % LIST.length
  if (!itemCache.has(i)) itemCache.set(i, LIST[i]())
  return itemCache.get(i)
}
