import { RAMP } from './pix.js'
import { TILE, art, back, decor, shelf as tiles } from './sprites.js'
import { LEDGES, LIGHTS, createShader } from './shader.js'
import { GLOW, LANDMARKS, PER_METRE, edge, fallPlan, fauna, hash, ledges, yOf } from './world.js'
import { PLACES, metres } from './places.js'
import { sound } from './sound.js'

const { abs, cos, floor, max, min, PI, random, round, sign, sin } = Math
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, a = 0, b = 1) => max(a, min(b, v))

const RAFT = 108 // y of the first shelf, just under the surface
const FEET = 15 // an object's centre rides this far above its shelf
const HOVER = 56 // the sub's centre, above the shelf its objects stand on
const CHIPS = { miss: 'pink', plankton: 'leaf', too_clever: 'gold', schooler: 'wood', rare: 'stone', deep_cut: 'crystal', krillion: 'gold' }
const SHINE = { miss: [1, 0.5, 0.7], plankton: [0.6, 1, 0.5], too_clever: [1, 0.8, 0.3], schooler: [1, 0.75, 0.45], rare: [0.5, 0.8, 1], deep_cut: [0.8, 0.45, 1], krillion: [1, 0.8, 0.35] }
const calm = matchMedia('(prefers-reduced-motion: reduce)')

let W = 320, H = 240, scale = 3, half = 120
let paint, screen, plates, signs
let main, glow, far // 2D contexts: lit sprites, self-lit pixels, background
let t = 0, last = 0, freeze = 0, trauma = 0, flash = 0, hurry = false, speed = 0, lastY = 0
let mode = 'home', base = 0, lineY = RAFT, panic = 0, panicOn = false, best = 0
const cam = { y: -120, target: -120 }
const sub = { x: 0, y: -6, fx: 0, fy: -6, tx: 0, ty: -6, go: 1, dx: 0 }
let typed, turn, wound = 0 // typed: the tag showing the answer as it is written; turn: whose it is
let shelves = [], fallers = [], beasts = [], bits = [], rings = [], bursts = [], pearls = []
let swarm = 0, landed = null, finish = null
const watchers = new Set()

const lights = new Float32Array(LIGHTS * 4), tints = new Float32Array(LIGHTS * 3), shelfRocks = new Float32Array(LEDGES * 4)
let lightCount = 0
function lamp(x, y, r, [cr, cg, cb], cone = 0) {
  if (lightCount >= LIGHTS || y + r < cam.y || y - (cone ? 0 : r) > cam.y + H) return
  lights.set([x, y, r, cone], lightCount * 4)
  tints.set([cr, cg, cb], lightCount * 3)
  lightCount++
}

/* ---------- Drawing ---------- */

const X = (x) => round(x + W / 2)
const Y = (y) => round(y - cam.y)

// Eight players' lights overlap on a phone; split them or the picture burns out white.
const shared = (color) => color.map((c) => c * min(1, 2 / (fallers.length || 1)))
// Centre-anchored. Drawing `emi` too keeps glowing pixels hidden behind whatever is in front of them.
function put(sp, x, y, { flip = false, rot = 0, sx = 1, sy = 1 } = {}) {
  const px = X(x), py = Y(y), r = max(sp.w, sp.h)
  if (py + r < 0 || py - r > H || px + r < 0 || px - r > W) return
  for (const [ctx, img] of [[main, sp.img], [glow, sp.emi]]) {
    if (!flip && !rot && sx === 1 && sy === 1) { ctx.drawImage(img, px - (sp.w >> 1), py - (sp.h >> 1)); continue }
    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(rot)
    ctx.scale(flip ? -sx : sx, sy)
    ctx.drawImage(img, -(sp.w >> 1), -(sp.h >> 1))
    ctx.restore()
  }
}
function dot(x, y, w, h, color, lit) {
  const px = X(x), py = Y(y)
  if (py < -h || py > H || px < -w || px > W) return
  main.fillStyle = color
  main.fillRect(px, py, w, h)
  glow.fillStyle = lit ? color : '#000'
  glow.fillRect(px, py, w, h)
}
function putFar(sp, x, sy, flip) {
  const px = X(x)
  if (sy + sp.h < 0 || sy - sp.h > H || px + sp.w < 0 || px - sp.w > W) return
  far.save()
  far.translate(px, round(sy))
  if (flip) far.scale(-1, 1)
  far.drawImage(sp.img, -(sp.w >> 1), -(sp.h >> 1))
  far.restore()
}

function drawFar() {
  const mid = cam.y + H / 2
  if (cam.y < 60) {
    art.clouds.forEach((c, i) => putFar(c, ((t * (2 + i) + i * 170) % (W + 160)) - W / 2 - 80, -cam.y * 0.92 - [128, 92, 66][i]))
    const g = art.gull[floor(t * 4) % 2]
    for (let i = 0; i < 3; i++) putFar(g, ((t * 11 + i * 23) % (W + 60)) - W / 2 - 30, -cam.y - 96 - i * 9 - sin(t + i) * 4)
    putFar(art.palms[0], -W / 2 + 34, Y(-32))
    putFar(art.palms[1], W / 2 - 22, Y(-28))
    far.clearRect(0, Y(3), W, H)
  }
  for (const [m, name, x] of LANDMARKS) {
    const sy = H / 2 + (yOf(m) - mid) * 0.5
    if (sy < -160 || sy > H + 160) continue
    const drift = name === 'whale' ? sin(t * 0.09) * W * 0.4 : 0
    if (name !== 'whale' && name !== 'leviathan') putFar(back.mound, x * W * 0.5, sy + back[name].h / 2 + 38)
    putFar(back[name], x * W * 0.5 + drift, sy + (name === 'whale' ? sin(t * 0.6) * 5 : 0), name === 'whale' && cos(t * 0.09) < 0)
  }
  // kelp strands reaching up through the second zone
  const top = 1750 - cam.y * 0.8 + H * 0.1, bottom = 3500 - cam.y * 0.8 + H * 0.1
  if (top < H && bottom > 0) for (let i = 0; i < 11; i++) {
    const x0 = (i / 10 - 0.5) * W * 1.05 + hash(i) * 14, from = max(0, floor((top + hash(i + 40) * 260) / 3)), to = min(H, bottom - hash(i + 60) * 200) / 3
    for (let k = from; k < to; k++) {
      const y = k * 3, wy = y + cam.y * 0.8, x = X(x0 + sin(wy * 0.018 + t * 0.7 + i * 2) * 7), ring = floor(wy / 3)
      far.fillStyle = RAMP.kelp[ring % 5 ? 3 : 2]
      far.fillRect(x, y, 2, 3)
      const n = ring % 6 // one long leaf every 18 px, tapering and drooping towards its tip
      if (n < 4) {
        const d = floor(ring / 6) % 2 ? 1 : -1, len = [9, 13, 8, 4][n], out = [0, 1, 6, 11][n], curl = round(sin(t * 0.9 + ring * 0.4 + i))
        far.fillStyle = RAMP.kelp[4 - (n >> 1)]
        far.fillRect(d > 0 ? x + 2 + out : x - out - len, y + curl, len, 3)
      }
    }
  }
  for (const f of fauna(cam.y, cam.y + H, W, t)) {
    const set = art[f.name], sp = f.name === 'jellies' ? set[f.n % 3] : set[floor(t * 5 + f.n) % set.length]
    putFar(sp, f.x, Y(f.y), f.flip)
    if (f.name === 'jellies') { far.fillStyle = '#ffa9c0'; for (let k = -2; k <= 2; k++) for (let j = 0; j < 9; j++) far.fillRect(X(f.x + k * 3 + sin(t * 2 + j * 0.6 + k) * 2), Y(f.y + sp.h / 2 - 3 + j * 2), 1, 2); lamp(f.x, f.y, 36, [0.8, 0.45, 0.8]) }
  }
}

function drawScenery() {
  shelfRocks.fill(0)
  ledges(cam.y, cam.y + H, half).slice(0, LEDGES).forEach((l, i) => {
    shelfRocks.set([l.y, l.side, l.reach, l.thick], i * 4)
    const set = decor[l.name], sp = set[floor(l.pick * set.length)]
    put(sp, l.x, l.y + 2 - sp.h / 2, { flip: l.side > 0 })
    const g = GLOW[l.name]
    if (g) lamp(l.x, l.y - sp.h * 0.55, g[1] * (1 + sin(t * 5 + l.y) * 0.05), g[0])
    if (l.name === 'smoker') for (let k = 0; k < 9; k++) {
      const age = (t * 0.28 + k / 9) % 1, r = 1 + age * 7, cx = l.x + sin(age * 5 + l.y + t * 0.5) * age * 9, cy = l.y - sp.h - age * 74
      for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x++) if (x * x + y * y < r * r && (floor(x) + floor(y) + 99) % 2 && hash(k + floor(x) * 3.1 + floor(y) * 7.7) > age) dot(cx + x, cy + y, 1, 1, age < 0.12 ? '#ff8757' : '#3a3040', age < 0.12)
    }
  })
}

function drawShelf(s) {
  const y0 = Y(s.y)
  if (y0 < -40 || y0 > H + 20) return
  s.dip = lerp(s.dip, 0, 0.16)
  const set = tiles[s.kind]
  for (const c of s.cells) {
    if (c.gone) continue
    c.off = lerp(c.off, 0, 0.15)
    const sag = s.kind === 'krillion' ? 0 : s.dip * max(0, 1 - abs(c.x - s.hitX) / 70)
    put(set[c.k], c.x + sign(c.x) * c.off * half * 2, s.y + set[0].h / 2 - 3 + sag)
  }
  if (s.kind === 'deep_cut') lamp(0, s.y, 130, [0.5, 0.25, 0.8])
  if (s.kind === 'krillion') lamp(0, s.y - 20, 190, [0.95, 0.65, 0.25])
  for (const h of s.hits) { // cracks spreading out from each impact
    for (let ray = 0; ray < 9; ray++) {
      let x = h.x, y = s.y + 2, a = (ray / 8) * PI
      for (let i = 0; i < h.crack * 26; i++) {
        a += (hash(ray * 31 + i + h.x) - 0.5) * 1.1
        x += cos(a) * 1.5; y += abs(sin(a)) * 0.8
        if (y > s.y + set[0].h - 5 || s.cells.some((c) => c.gone && abs(c.x - x) < 8)) break
        dot(x, y, 1, 1, '#0a0614'); dot(x + 1, y + 1, 1, 1, h.crack > 0.6 ? '#ffffff' : RAMP[CHIPS[s.kind]][5], h.crack > 0.6)
      }
    }
  }
}

function drawSub() {
  const bob = mode === 'home' ? sin(t * 1.4) * 2 : sin(t * 1.8) * 2.5
  const x = sub.x + sub.dx, y = sub.y + bob - (fallers[0]?.lift ?? 0)
  if (Y(y) > H + 90 || Y(y) < -90) return
  const moving = sub.go < 1, tilt = moving ? clamp((sub.tx - sub.fx) * 0.0012 + (sub.ty - sub.fy) * 0.0015, -0.2, 0.25) * (1 - sub.go) : 0
  if (mode !== 'home') { // a chain and claw for every object, on a beam when there are several
    const grips = fallers.length && mode !== 'tour' ? fallers : [{ tx: 0 }]
    if (grips[1]) { const w = grips.at(-1).tx; dot(x - w, y + 14, w * 2 + 1, 2, '#7d9ab5'); dot(x - w, y + 16, w * 2 + 1, 1, '#2c3a5c') }
    for (const f of grips) {
      const cy = f.state === 'ready' && !moving ? f.y - 17 : y + 24 + (f.state === 'ready' ? 0 : sin(t * 2))
      for (let i = y + 11; i < cy - 3; i += 2) dot(x + f.tx + (floor(i - y) % 4 > 1 ? -1 : 0), i, 2, 2, floor(i - y) % 4 > 1 ? '#7d9ab5' : '#2c3a5c')
      put(art.claw[f.state === 'ready' ? 0 : 1], x + f.tx, cy)
    }
    if (wound) lamp(x, y + 22, 50 + min(60, wound * 24), shared([1, 0.35, 0.3]))
  }
  put(art.prop[floor(t * (moving || wound ? 24 : 9)) % 4], x - 51, y + 3)
  put(art.sub, x, y, { rot: tilt })
  lamp(x + 24, y - 4, 60, [0.9, 0.65, 0.3])
  if (sub.y > 20) lamp(x, y + 6, 210, [0.75, 0.8, 0.6], 0.42)
  if (random() < (moving ? 0.7 : 0.07) && y > 20) bubble(x - 54, y + random() * 8 - 4)
}

/* ---------- Particles ---------- */

const bubble = (x, y, big = random() < 0.25) => bits.push({ x, y, vx: (random() - 0.5) * 16, vy: -22 - random() * 30, life: 1.6 + random(), sp: art.bubble[big ? 1 : 0], drag: 1 })
function spray(x, y, n, colors, { force = 160, lit = false, up = 60, size = 2, life = 0.9, floorY } = {}) {
  for (let i = 0; i < n; i++) {
    const a = random() * PI * 2, f = force * (0.25 + random() * 0.75)
    bits.push({ x, y, vx: cos(a) * f, vy: sin(a) * f * 0.7 - up, g: 420, life: life * (0.5 + random() * 0.8), color: colors[floor(random() * colors.length)], lit, size: 1 + floor(random() * size), floorY })
  }
}
function shatter(s, x, reach, force) {
  const set = tiles[s.kind]
  for (const c of s.cells) {
    if (c.gone || abs(c.x - x) > reach) continue
    c.gone = true
    const sp = set[c.k], hh = sp.h >> 1
    for (let i = 0; i < 4; i++) bits.push({ chunk: sp, ox: (i % 2) * 8, oy: (i >> 1) * hh, w: 8, h: hh, x: c.x - 4 + (i % 2) * 8, y: s.y + (i >> 1) * hh, vx: (c.x - x) * 4 + (random() - 0.5) * force, vy: -force * random() * 0.9, g: 520, rot: 0, vr: (random() - 0.5) * 14, life: 2.2 })
  }
}
function stepBits(dt) {
  bits = bits.filter((b) => (b.life -= dt) > 0)
  for (const b of bits) {
    b.vy += (b.g ?? 0) * dt
    if (b.g) { b.vx *= 1 - 1.4 * dt; b.vy *= 1 - 1.1 * dt }
    b.x += b.vx * dt; b.y += b.vy * dt
    if (b.floorY && b.y > b.floorY && b.vy > 0) { b.y = b.floorY; b.vy *= -0.45; b.vx *= 0.7 }
    if (b.vr) b.rot += b.vr * dt
    if (b.chunk) {
      const px = X(b.x), py = Y(b.y)
      if (py < -20 || py > H + 20) continue
      for (const [ctx, img] of [[main, b.chunk.img], [glow, b.chunk.emi]]) {
        ctx.save(); ctx.translate(px, py); ctx.rotate(b.rot); ctx.drawImage(img, b.ox, b.oy, b.w, b.h, -b.w / 2, -b.h / 2, b.w, b.h); ctx.restore()
      }
    } else if (b.sp) { if (b.y < 4) b.life = 0; else put(b.sp, b.x + sin(b.life * 7) * 1.5, b.y) } else dot(b.x, b.y, b.size, b.size, b.color, b.lit)
  }
  if (bits.length > 700) bits.splice(0, bits.length - 700)
}
function stepRings(dt) {
  rings = rings.filter((r) => (r.age += dt) < r.life)
  for (const r of rings) {
    const k = r.age / r.life, rad = 8 + r.size * (1 - (1 - k) ** 3), n = floor(rad * 2.4)
    for (let i = 0; i < n; i++) if (hash(i * 1.7) > k * 0.9) { const a = (i / n) * PI * 2; dot(r.x + cos(a) * rad, r.y + sin(a) * rad * 0.42, k < 0.4 ? 2 : 1, 1, r.color, true) }
  }
  bursts = bursts.filter((b) => (b.life -= dt) > 0)
  for (const b of bursts) lamp(b.x, b.y, b.r * (0.6 + b.life / b.full * 0.6), b.color.map((c) => (c * b.life * 2.4) / b.full))
}
const burst = (x, y, r, color, life = 0.4) => bursts.push({ x, y, r, color, life, full: life })
const ring = (x, y, color, size = 60, life = 0.5) => rings.push({ x, y, color, size, life, age: 0 })
const quake = (n) => { if (!calm.matches) trauma = min(1, max(trauma, n)) }
const blink = (n) => { if (!calm.matches) flash = max(flash, n) }

/* ---------- The drop ---------- */

function shelfFor(kind, y) {
  const found = shelves.find((s) => s.y === y)
  if (found) return found
  const n = Math.ceil(edge(y, 1, half) / TILE) + 1
  const cells = []
  for (let i = -n; i < n; i++) cells.push({ x: i * TILE + 8, k: (i + 64) % 4, off: 0 })
  const s = { kind, y, cells, hits: [], dip: 0, hitX: 0 }
  shelves.push(s)
  return s
}

// Planks slide in from the walls to fill the gaps within reach of x.
function mend(y, x = 0, reach = Infinity) {
  const fresh = !shelves.some((s) => s.y === y), s = shelfFor('schooler', y)
  for (const c of s.cells) if (fresh || c.gone) { c.gone = abs(c.x - x) > reach; c.off = calm.matches ? 0 : 1 }
  return s
}

const goalOf = (stop) => (stop.kind === 'line' || stop.kind === 'miss' ? lineY + yOf(stop.at) : yOf(base + stop.at))

function strike(f, stop) {
  const s = f.shelf = shelfFor(stop.kind, goalOf(stop))
  f.y = s.y - FEET
  f.wait = stop.hold
  f.state = 'hold'
  f.hit = { x: f.x, crack: 0 }
  f.cracks = 0
  s.hits.push(f.hit)
  s.hitX = f.x
  s.dip = 5 + f.n
  quake(0.4 + f.n * 0.07)
  sound.play('thud', f.n)
  spray(f.x, s.y, 14, RAMP[CHIPS[s.kind]].slice(2), { force: 130, up: 50 })
  ring(f.x, s.y, RAMP[CHIPS[s.kind]][4], 44)
  burst(f.x, s.y - 8, 80, SHINE[s.kind], 0.25)
}

function smash(f) {
  const s = f.shelf, colors = RAMP[CHIPS[s.kind]].slice(2)
  shatter(s, f.x, f.solo ? 26 : 12, 150 + f.n * 30)
  s.hits = s.hits.filter((h) => h.x !== f.x)
  spray(f.x, s.y + 4, f.solo ? 34 + f.n * 8 : 14, colors, { force: 240 + f.n * 30, lit: s.kind !== 'schooler', size: 3 })
  for (let i = 0; i < 8; i++) bubble(f.x + (random() - 0.5) * 40, s.y + random() * 14)
  ring(f.x, s.y, '#ffffff', 90 + f.n * 14, 0.5)
  burst(f.x, s.y, 170 + f.n * 20, SHINE[s.kind], 0.5)
  quake(0.62 + f.n * 0.09)
  blink(0.22 + f.n * 0.08)
  if (!calm.matches) { freeze = 0.07 + f.n * 0.012; navigator.vibrate?.(25 + f.n * 14) }
  sound.play('smash', f.n)
  if (f.i) f.n++ // the shelf it was standing on doesn't count towards the combo
  f.vy = 260 + f.n * 40
  f.vr = (random() < 0.5 ? -1 : 1) * (4 + f.n * 1.6)
  f.state = 'fall'
}

function settle(f, y) {
  f.state = 'done'
  f.y = y
  f.rot = 0
  f.sq = 1
  const colors = RAMP[CHIPS[f.tier]].slice(3), power = { plankton: 1, schooler: 2, rare: 3, deep_cut: 4, krillion: 6 }[f.tier] ?? 1
  spray(f.x, y, 12 + power * 14, colors, { force: 120 + power * 36, lit: true, up: 90 + power * 14, size: 3, life: 0.7 + power * 0.16, floorY: y + 14 })
  for (let i = 0; i < power; i++) ring(f.x, y + 14, colors[i % colors.length], 50 + i * 38, 0.5 + i * 0.12)
  burst(f.x, y, 100 + power * 30, SHINE[f.tier], 0.7 + power * 0.12)
  quake(0.45 + power * 0.08)
  sound.play('hold')
  if (f.tier === 'krillion') { blink(1); swarm = 7 }
  if (f.solo) sound.play('fanfare', f.tier)
}

// Thrown back up by something soft or toothy, to land on a raft that slides in at `rest`.
function toss(f, rest) {
  f.state = 'up'
  f.rest = rest
  f.vy = -Math.sqrt(2 * 620 * (f.y - rest + FEET + 48))
}
function touchDown(f) {
  f.state = 'done'
  f.y = f.rest - FEET
  f.sq = 1
  Object.assign(f.raft, { hitX: f.x, dip: 6 })
  for (const c of f.raft.cells) c.off = 0
  quake(0.3)
  sound.play('thud', 0)
  spray(f.x, f.rest, 12, RAMP.wood.slice(2), { force: 110, up: 40 })
}

function stepFaller(f, dt) {
  if (f.state === 'done') { f.rot = 0; return }
  if (f.state === 'ready') { f.lift = lerp(f.lift, wound && sub.go === 1 ? 24 : 0, 0.07); f.y = lineY - FEET - f.lift; f.rot = wound ? sin(t * 46) * min(0.14, wound * 0.05) : 0; return }
  if (f.state === 'ferry') { // carried to the next shelf in a bubble
    f.go = min(1, f.go + dt / 1.1)
    const k = f.go * f.go * (3 - 2 * f.go)
    f.x = lerp(f.x0, f.tx, k); f.y = lerp(f.y0, lineY - FEET, k); f.rot = sin(t * 5 + f.tx) * 0.12
    if (f.go === 1) { f.state = 'ready'; f.sq = 1 }
    return
  }
  if (f.state === 'eaten') {
    f.chew -= dt
    if (f.chew > 0) return
    Object.assign(f.beast, { open: true, missed: true, sq: 1 }) // not to its taste
    sound.play('boing')
    for (let i = 0; i < 10; i++) bubble(f.x + (random() - 0.5) * 30, f.y - random() * 20)
    return toss(f, goalOf(f.plan[f.i]))
  }
  if (f.state === 'up') {
    f.vy += 620 * dt; f.y += f.vy * dt; f.rot += 13 * dt
    if (!f.raft && f.y < f.rest - 34) f.raft = mend(f.rest, f.x, f.solo ? 34 : 14)
    if (f.raft && f.vy > 0 && f.y + FEET >= f.rest) touchDown(f)
    return
  }
  f.x = f.tx
  const stop = f.plan[f.i]
  if (f.state === 'hold') {
    f.wait -= dt
    const total = stop.hold, k = 1 - f.wait / total
    f.hit.crack = min(stop.breaks ? 1 : 0.42, k * (stop.breaks ? 1.1 : 0.8))
    f.rot = lerp(f.rot, 0, 0.3) + (random() - 0.5) * 0.12 * k
    const beat = floor(k * 4)
    if (beat > f.cracks && (stop.breaks || beat < 3)) { f.cracks = beat; sound.play('crack', f.n + beat); quake(0.22 + beat * 0.05); f.shelf.dip = 2; spray(f.x, f.shelf.y, 4, RAMP[CHIPS[f.shelf.kind]].slice(3), { force: 90 }) }
    if (f.wait <= 0) { if (stop.breaks) { smash(f); f.i++ } else settle(f, f.shelf.y - FEET) }
    return
  }

  f.vy = min(430 + f.n * 125, f.vy + 940 * dt)
  const slow = f.beast && !f.beast.missed ? 0.4 : 1 // the bite plays in slow motion
  f.y += f.vy * dt * slow
  f.rot += f.vr * dt * slow
  if (random() < f.vy / 900) bubble(f.x + (random() - 0.5) * 22, f.y - 14, random() < 0.12)
  lamp(f.x, f.y, 105, shared([0.95, 0.8, 0.55]))

  const goal = goalOf(stop)
  if (stop.kind === 'miss') {
    if (!f.jelly) { f.jelly = { kind: 'jelly', small: !f.solo, x: f.tx, y: goal + 56, to: f.solo ? goal : goal - 12, sq: 0 }; beasts.push(f.jelly) }
    if (f.y > f.jelly.y - (f.solo ? 34 : 14)) {
      f.jelly.sq = 1
      quake(0.35); sound.play('boing'); ring(f.x, f.y + 10, '#ffa9c0', 70); spray(f.x, f.y + 10, 16, RAMP.pink.slice(3), { lit: true })
      toss(f, lineY)
    }
  } else if (stop.kind === 'too_clever') {
    const eats = !stop.breaks
    if (!f.beast && (eats || f.solo) && f.y > goal - 90) { f.beast = { kind: 'angler', side: f.tx > 0 && !f.solo ? -1 : 1, x: 0, y: goal, prey: f, eats, age: 0, open: true }; beasts.push(f.beast); sound.play('lunge') }
    if (f.y >= goal) {
      if (!eats) { f.i++; if (f.beast) { f.beast.open = false; f.beast.missed = true; sound.play('crack', 2) } return }
      f.state = 'eaten'
      f.beast.open = false; f.beast.sq = 1
      quake(0.85); blink(0.35)
      if (!calm.matches) freeze = 0.1
      sound.play('chomp')
      spray(f.x, goal, 26, RAMP[CHIPS.too_clever].slice(2), { force: 190, lit: true })
      for (let i = 0; i < 14; i++) bubble(f.x + (random() - 0.5) * 50, goal + (random() - 0.5) * 30)
      f.chew = 0.75
    }
  } else if (f.y + FEET >= goal) strike(f, stop)
}

function stepBeasts(dt) {
  beasts = beasts.filter((b) => !b.gone)
  for (const b of beasts) {
    if (b.kind === 'jelly') {
      b.y += (b.to - b.y) * min(1, dt * (b.leaves ? 1.5 : 7)); b.gone = b.leaves && b.to - b.y < 30; b.sq = lerp(b.sq, 0, 0.09)
      const wob = sin(t * 2.4) * 0.03 + b.sq * sin(t * 30) * 0.3, sp = b.small ? art.jellies[0] : art.jelly, n = b.small ? 5 : 11
      for (let i = 0; i < n; i++) for (let j = 0; j < (b.small ? 14 : 30); j++) dot(b.x + (i - (n - 1) / 2) * (b.small ? 3.4 : 7) + sin(t * 2 + j * 0.24 + i) * (2 + j * 0.16), b.y + sp.h / 2 - (b.small ? 6 : 16) + j * 2.4, i % 3 ? 1 : 2, 3, RAMP.pink[4 - (j >> 3)], true)
      put(sp, b.x, b.y, { sx: 1 + wob, sy: 1 - wob * 1.4 })
      if (!b.small) { // a very unimpressed face
        const fy = b.y + 6 + wob * 40
        for (const k of [-1, 1]) { dot(b.x + k * 15 - 3, fy, 7, 8 - (sin(t * 1.3) > 0.96 ? 6 : 0), '#3a0f3f', true); dot(b.x + k * 15 - 2, fy + 1, 2, 2, '#ffffff', true) }
        dot(b.x - 3, fy + 9, 7, 2, '#3a0f3f', true)
      }
      lamp(b.x, b.y + 40, b.small ? 40 : 90, [0.5, 0.2, 0.35])
    } else {
      b.age += dt; b.sq = lerp(b.sq ?? 0, 0, 0.1)
      const inX = b.prey.solo ? 0 : b.prey.tx, off = W / 2 + 80, lunge = clamp(b.age / 0.26) ** 2
      const leave = b.missed ? clamp((b.age - 0.9) / 1.2) ** 2 : 0
      // the mouth sits 34 px ahead of the sprite's centre
      const x = lerp(b.side * off, inX + b.side * (b.missed ? 58 : 36), lunge * (1 - leave))
      if (leave === 1) b.gone = true
      const chew = b.open ? 0 : sin(t * 16) * 0.05 * clamp(1.6 - b.age)
      put(art.angler[b.open ? 0 : 1], x, b.y - 7 + sin(t * 2) * 2, { flip: b.side > 0, sx: 1 + b.sq * 0.2 + chew, sy: 1 - b.sq * 0.16 - chew })
      lamp(x - b.side * 37, b.y - 46, 100, [1, 0.85, 0.4])
    }
  }
}

/* ---------- Frame ---------- */

function frameCamera(dt) {
  const active = mode === 'drop' ? fallers.filter((f) => f.state !== 'done') : []
  let stiff = 5
  if (mode === 'home') cam.target = -H * 0.36 + min(260, (scrollY / scale) * 0.8)
  else if (mode === 'aim') cam.target = sub.ty - H * 0.655
  else if (mode === 'tour') { cam.target = lerp(yOf(base), 0, (1 - cos((t - landed.t) * 0.11)) / 2) - H * 0.5; stiff = 1.2 } else if (active.length) { cam.target = max(...active.map((f) => f.y)) - H * 0.42 + 16; stiff = 11 } else if (landed) cam.target = landed.y - H * 0.56
  const gap = cam.target - cam.y
  cam.y += abs(gap) > H * 5 && mode !== 'tour' ? gap : gap * (1 - Math.exp(-stiff * dt))
}

function frame(ms) {
  requestAnimationFrame(frame)
  let dt = min(0.05, (ms - last) / 1000)
  last = ms
  if (freeze > 0) { freeze -= dt; dt = 0.0005 }
  t += dt
  const fast = dt * (hurry ? 2.4 : 1)

  if (sub.go < 1) {
    sub.go = min(1, sub.go + (dt / 1.05) * (wound ? 4 : 1))
    const k = 1 - (1 - sub.go) ** 3
    sub.x = lerp(sub.fx, sub.tx, k); sub.y = lerp(sub.fy, sub.ty, k)
  }
  sub.dx = wound ? (random() - 0.5) * min(4, 0.6 + wound * 1.2) : 0
  if (wound) wound += dt

  lightCount = 0
  for (const c of [main, glow, far]) c.clearRect(0, 0, W, H)
  const steps = max(1, Math.ceil(fast / 0.017))
  frameCamera(fast)
  drawFar()
  drawScenery()
  for (const s of shelves) drawShelf(s)
  if (best && mode !== 'home') drawFlag()
  stepBeasts(fast)
  for (const f of fallers) {
    for (let i = 0; i < steps; i++) stepFaller(f, fast / steps)
    if (f.state === 'eaten') continue
    f.sq = lerp(f.sq, 0, 0.15)
    put(f.sp, f.x + (f.state === 'ready' ? sub.dx : 0), f.y + f.sq * 3, { rot: f.rot, sx: 1 + f.sq * 0.22, sy: 1 - f.sq * 0.2 + (f.state === 'fall' ? min(0.14, f.vy / 6000) : 0) })
    if (f.state !== 'fall') lamp(f.x, f.y, 62, shared([0.8, 0.75, 0.6]))
    if (f.state === 'ferry') for (let i = 0; i < 40; i++) dot(f.x + cos(i / 6.37) * 27, f.y + sin(i / 6.37) * 27, 1, 1, i > 25 && i < 32 ? '#ffffff' : '#9fe6f5', true)
  }
  drawSub()
  stepBits(dt)
  stepRings(dt)
  drawSwarm(dt)
  stepPearls(dt)

  if (finish && fallers.length && fallers.every((f) => f.state === 'done')) land()

  // camera kick
  trauma = max(0, trauma - dt * 2.1)
  flash = max(0, flash - dt * 3.4)
  panic = lerp(panic, panicOn ? 0.55 + 0.45 * abs(sin(t * 5)) : 0, 0.2)
  const jolt = trauma * trauma * 9, sx = round((random() - 0.5) * 2 * jolt), sy = round((random() - 0.5) * 2 * jolt)
  speed = lerp(speed, clamp(abs(cam.y - lastY) / max(dt, 0.004) / 950), 0.2)
  lastY = cam.y
  const top = round(cam.y)
  if (paint) paint([main.canvas, glow.canvas, far.canvas], { x: -round(W / 2), y: top, uTime: t, uHalf: half, uSpeed: calm.matches ? 0 : speed, uFlash: flash, uPanic: panic, count: lightCount, lights, tints, ledges: shelfRocks })
  screen.style.transform = jolt > 0.4 ? `translate(${sx * scale}px, ${sy * scale}px) scale(1.02)` : ''
  signs.style.transform = `translate(${sx * scale}px, ${(sy - top) * scale}px)`
  movePlates()
  const lead = mode === 'drop' && fallers.find((f) => f.solo)
  const gain = lead ? gainOf(lead) : 0
  for (const fn of watchers) fn({ depth: max(0, (cam.y + H * 0.62) / PER_METRE), gain, base })
}

// Metres shown while falling: the real distance, stretched on the first drop so the raft reads as zero.
function gainOf(f) {
  const from = lineY - yOf(base), y = f.y + FEET, d = (f.state === 'up' ? max(y, f.rest) : y) - yOf(base), first = yOf(100)
  return max(0, (d < first ? ((d - from) / (first - from)) * first : d) / PER_METRE)
}

function drawFlag() {
  const y = yOf(best)
  if (Y(y) < -20 || Y(y) > H + 20) return
  const w = edge(y, 1, half)
  for (let x = -w; x < w; x += 2) {
    const sag = sin(((x + w) / (2 * w)) * PI) * 9 - 14
    dot(x, y + sag, 2, 1, '#fff6c8', true)
    if (floor((x + w) / 2) % 8 === 0) for (let k = 0; k < 6; k++) dot(x - 3 + k / 2, y + sag + 1 + k, 7 - k, 1, RAMP[['coral', 'gold', 'ice'][floor((x + w) / 16) % 3]][3 + (k < 2 ? 1 : 0)], true)
  }
}
function drawSwarm(dt) {
  if (!swarm || !landed) return
  swarm = max(0, swarm - dt)
  const out = clamp((1.2 - swarm) / 1.2), come = clamp((7 - swarm) / 0.8)
  for (let i = 0; i < 34; i++) {
    const a = t * (1.6 + hash(i) * 0.9) + i * 2.4, r = (38 + hash(i + 7) * 74) * come + out * 260 + (1 - come) * 220
    put(art.krill[floor(t * 9 + i) % 2], landed.x + cos(a) * r, landed.y - 26 + sin(a) * r * 0.55 + sin(t * 3 + i) * 5, { flip: sin(a) > 0 })
  }
  lamp(landed.x, landed.y - 26, 150, [1, 0.5, 0.6])
  if (random() < dt * 34) spray(landed.x + (random() - 0.5) * 60, landed.y - 4, 2, RAMP.gold.slice(3), { force: 60, up: 210, lit: true, size: 3, life: 1.6, floorY: landed.y + 14 })
}
function stepPearls(dt) {
  for (const p of pearls) {
    p.age += dt
    if (p.age < 0) continue
    const k = clamp(p.age / p.time), e = k * k, x = lerp(lerp(p.x0, p.mx, k), p.tx, e), y = lerp(lerp(p.y0, p.my, k), p.ty, e)
    dot(x - W / 2, y + cam.y, 4, 4, '#b36cf0', true); dot(x - W / 2, y + cam.y, 3, 3, '#ffe3e0', true); dot(x - W / 2 + 1, y + cam.y + 1, 1, 1, '#ffffff', true)
    if (k === 1) { p.gone = true; sound.play('pearl', p.n); p.hit(p.n + 1) }
  }
  pearls = pearls.filter((p) => !p.gone)
}

function land() {
  const done = finish, low = fallers.reduce((a, b) => (b.y > a.y ? b : a))
  finish = null
  hurry = false
  landed = { x: low.solo ? 0 : low.x, y: low.y + FEET, t }
  done()
}

/* ---------- Text that lives in the world ---------- */

function plate(color) {
  const el = document.createElement('p')
  el.className = 'plate'
  if (color) el.style.setProperty('--c', color)
  plates.append(el)
  return el
}
function movePlates() {
  const place = (el, x, y, show) => { el.style.opacity = show && el.textContent ? 1 : 0; el.style.transform = `translate(-50%, 0) translate(${X(x) * scale}px, ${(Y(y) + 19) * scale}px)` }
  place(typed, 0, lineY - FEET, mode === 'aim')
  fallers.forEach((f, i) => place(f.el, f.x, f.y + f.lane, f.state === 'ready' ? !typed.textContent && (turn === undefined || turn === i) : f.state === 'done' ? !f.solo : f.state !== 'eaten'))
}
function writeSigns() {
  signs.replaceChildren()
  const add = (cls, m, side, text) => {
    const el = document.createElement('p')
    el.className = cls
    el.textContent = text
    el.style.top = `${yOf(m) * scale}px`
    if (side < 0) el.style.left = `${(W / 2 - edge(yOf(m), side, half)) * scale}px`
    signs.append(el)
  }
  for (let m = 100; m <= 7000; m += 100) add('mark', m, -1, metres(m))
  for (const [m, name] of PLACES) add('sign', m, 1, name)
  if (best) add('sign mine', best, 1, `Your best: ${metres(best)} m`)
}

function resize() {
  scale = max(2, round(min(innerWidth / 190, innerHeight / 240)))
  W = Math.ceil(innerWidth / scale); H = Math.ceil(innerHeight / scale)
  half = min(150, W * 0.4)
  for (const c of [screen, main.canvas, glow.canvas, far.canvas]) { c.width = W; c.height = H }
  for (const c of [main, glow, far]) c.imageSmoothingEnabled = false
  screen.style.width = `${W * scale}px`
  screen.style.height = `${H * scale}px`
  document.documentElement.style.setProperty('--px', `${scale}px`)
  writeSigns()
}

function flyTo(x, y) {
  const near = abs(sub.y - y) < H * 0.9 && (mode === 'home' || mode === 'aim')
  Object.assign(sub, { fx: near ? sub.x : -W / 2 - 70, fy: near ? sub.y : y - 24, tx: x, ty: y, go: calm.matches ? 1 : 0 })
  if (calm.matches) { sub.x = x; sub.y = y } else { sub.x = sub.fx; sub.y = sub.fy }
}
const letGo = () => { wound = 0; typed.textContent = ''; sound.wind(false) }
const settleDown = () => { landed = null; finish = null; hurry = false; swarm = 0 }
function clear() {
  letGo(); settleDown()
  for (const f of fallers) f.el.remove()
  shelves = []; fallers = []; beasts = []
  base = 0; lineY = RAFT; panicOn = false
}

export const scene = {
  start(canvas) {
    screen = canvas
    const layer = () => document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    paint = createShader(canvas)
    ;[main, glow, far] = [layer(), layer(), layer()]
    if (!paint) { // no WebGL2: sprites over a CSS gradient
      const flat = canvas.getContext('2d')
      paint = ([a, , c], v) => { flat.clearRect(0, 0, W, H); flat.fillStyle = `hsl(${190 + v.y / 200} 60% ${max(12, 45 - v.y / 400)}%)`; flat.fillRect(0, 0, W, H); flat.drawImage(c, 0, 0); flat.drawImage(a, 0, 0) }
    }
    signs = document.getElementById('signs')
    plates = document.getElementById('plates')
    typed = plate()
    addEventListener('resize', resize)
    resize()
    cam.y = cam.target = -H * 0.36
    requestAnimationFrame((ms) => { last = ms; frame(ms) })
  },
  // Calls fn({ depth, gain, base }) every frame; returns an unsubscribe function.
  watch(fn) { watchers.add(fn); return () => watchers.delete(fn) },
  home() {
    clear()
    mode = 'home'
    flyTo(0, -6)
  },
  // A run starts: one object per player, and it stays theirs to the end. crew: [{ sp, name, color }]
  begin(crew, record) {
    clear()
    best = record
    writeSigns()
    const solo = crew.length === 1
    fallers = crew.map((c, i) => ({ ...c, solo, x: sub.x, y: sub.y, tx: solo ? 0 : ((i + 0.5) / crew.length - 0.5) * half * 1.7, lane: crew.length > 3 ? (i % 2) * 11 : 0, lift: 0, rot: 0, sq: 0, el: plate(c.color) }))
    mode = 'begin'
  },
  // Everyone's object waits on the shelf at this depth. `who` is the player about to type, if they take turns.
  line(depth, who) {
    turn = who
    typed.textContent = ''
    if (fallers[who]) typed.style.setProperty('--c', fallers[who].color ?? '')
    if (mode === 'aim' && depth === base) return
    letGo(); settleDown()
    base = depth
    lineY = depth ? yOf(depth) : RAFT
    mode = 'aim'
    for (const b of beasts) if (b.kind === 'jelly') { b.leaves = true; b.to = b.y + 300 } else b.missed = true
    const s = shelves.find((s) => s.y === lineY)
    if (!s || fallers.some((f) => !s.cells.some((c) => !c.gone && abs(c.x - f.tx) <= 8))) mend(lineY)
    for (const f of fallers) {
      const there = abs(f.y - lineY + FEET) < 1
      Object.assign(f, { state: there ? 'ready' : 'ferry', go: calm.matches ? 1 : 0, x0: f.x, y0: f.y, lift: 0, rot: 0 })
      f.el.textContent = f.solo ? '' : f.name
    }
    flyTo(0, lineY - HOVER)
  },
  type(text) { typed.textContent = text; (fallers[turn] ?? fallers[0]).sq = 1; sound.play('tick') },
  hop(i) { fallers[i].sq = 1.6; sound.play('tick') },
  panic(on) { panicOn = on },
  windUp() { wound = 0.001; sound.play('lock'); sound.wind(true) },
  // tiers: one per object. Resolves once everything has come to rest.
  drop(tiers, label) {
    letGo(); settleDown()
    mode = 'drop'
    sound.play('release')
    fallers.forEach((f, i) => {
      if (label) f.el.textContent = label
      const plan = [{ kind: 'line', at: 0, hold: 0.14, breaks: true }, ...fallPlan(tiers[i])]
      Object.assign(f, { tier: tiers[i], plan, i: 0, n: 0, state: 'fall', x: f.tx, y: lineY - FEET - 24, lift: 0, vy: 180, rot: 0, vr: f.solo ? 1.6 : (i % 2 ? 1 : -1) * 2, beast: null, jelly: null, raft: null })
      if (!calm.matches) return
      for (const s of plan) if (s.breaks && s.hold) for (const c of shelfFor(s.kind, goalOf(s)).cells) if (abs(c.x - f.tx) < 24) c.gone = true
      const end = plan.at(-1)
      f.i = plan.length - 1
      if (end.hold) f.y = goalOf(end) - FEET - 1 // straight to the result
      else { f.rest = end.kind === 'miss' ? lineY : goalOf(end); f.raft = mend(f.rest, f.tx, 34); touchDown(f) }
    })
    return new Promise((r) => { finish = r })
  },
  hurry() { hurry = true },
  // Pearls fly from the landed object to an element on the page; hit(k) runs as each arrives.
  pearls(n, el, hit) {
    const r = el.getBoundingClientRect(), y0 = landed.y - cam.y
    for (let i = 0; i < n; i++) pearls.push({ n: i, age: -i * 0.055, time: 0.5 + random() * 0.16, x0: W / 2 + (random() - 0.5) * 24, y0: y0 - 12, mx: W / 2 + (random() - 0.5) * W * 0.7, my: y0 - 50 - random() * 50, tx: (r.left + r.width / 2) / scale, ty: (r.top + r.height / 2) / scale, hit })
  },
  tour(depth) { letGo(); settleDown(); base = depth; mode = 'tour'; landed = { x: 0, y: yOf(depth), t } },
  record() { blink(0.5); sound.play('record') },
}
if (import.meta.env?.DEV) window.scene = Object.assign(scene, { peek: (y) => { mode = 'peek'; cam.y = cam.target = y } })
