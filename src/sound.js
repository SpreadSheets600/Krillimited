// Every sound is synthesised, so there is nothing to download.
let ctx, master, music, noiseBuf, windNodes
let on = true
try { on = localStorage.getItem('krill.sound') !== 'off' } catch { /* private mode */ }

const now = () => ctx.currentTime
const note = (n) => 440 * 2 ** ((n - 69) / 12)

function boot() {
  if (ctx) return ctx.state === 'suspended' && ctx.resume()
  try { ctx = new AudioContext() } catch { return }
  master = ctx.createGain()
  master.gain.value = on ? 0.55 : 0
  const squash = ctx.createDynamicsCompressor()
  master.connect(squash).connect(ctx.destination)
  music = ctx.createGain()
  music.gain.value = 0.3
  music.connect(master)
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  noiseBuf.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1 })
  setInterval(sequence, 120)
}

function tone(freq, { type = 'square', to = freq, at = 0, len = 0.12, vol = 0.2, out = master } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = now() + at
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.005)
  g.gain.exponentialRampToValueAtTime(0.0008, t + len)
  o.connect(g).connect(out)
  o.start(t)
  o.stop(t + len + 0.02)
}
function hiss({ freq = 1200, to = freq, at = 0, len = 0.2, vol = 0.4, type = 'lowpass', q = 0.8 } = {}) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = now() + at
  s.buffer = noiseBuf
  s.loop = true
  f.type = type
  f.Q.value = q
  f.frequency.setValueAtTime(freq, t)
  f.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + len)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0008, t + len)
  s.connect(f).connect(g).connect(master)
  s.start(t, Math.random())
  s.stop(t + len + 0.02)
}

const SCALE = [0, 2, 4, 7, 9]
const step = (i, root = 60) => note(root + SCALE[i % 5] + 12 * Math.floor(i / 5))
const FANFARE = {
  miss: [[4, 0], [2, 0.14], [0, 0.28]], plankton: [[0, 0], [2, 0.09]], schooler: [[0, 0], [2, 0.09], [4, 0.18]], rare: [[0, 0], [2, 0.08], [3, 0.16], [5, 0.24]],
  deep_cut: [[0, 0], [2, 0.08], [4, 0.16], [5, 0.24], [7, 0.34]], krillion: [[0, 0], [2, 0.09], [3, 0.18], [5, 0.27], [7, 0.36], [8, 0.45], [10, 0.58], [12, 0.76]],
}

const effects = {
  tick: () => tone(700 + Math.random() * 260, { len: 0.03, vol: 0.05 }),
  click: () => { tone(320, { to: 620, len: 0.07, vol: 0.13 }) },
  lock: () => { tone(150, { to: 60, type: 'triangle', len: 0.16, vol: 0.5 }); hiss({ freq: 3400, len: 0.05, vol: 0.25 }) },
  alarm: (n) => { tone(n % 2 ? 620 : 500, { len: 0.09, vol: 0.16 }); tone(70, { type: 'sine', to: 44, len: 0.22, vol: 0.6 }) },
  release: () => { hiss({ freq: 500, to: 3800, len: 0.4, vol: 0.3, type: 'bandpass' }); tone(420, { to: 110, type: 'triangle', len: 0.4, vol: 0.25 }) },
  thud: (n) => { tone(120 - n * 9, { to: 34, type: 'sine', len: 0.3, vol: 0.95 }); hiss({ freq: 800, to: 90, len: 0.16, vol: 0.7 }) },
  crack: (n) => { hiss({ freq: 2200 + n * 500, len: 0.05, vol: 0.4, type: 'highpass' }); tone(200 + n * 60, { to: 90, len: 0.05, vol: 0.14 }) },
  smash(n) {
    hiss({ freq: 5200, to: 160, len: 0.5, vol: 0.95 })
    tone(170, { to: 28, type: 'sine', len: 0.45, vol: 1 })
    for (const k of [0, 2, 4]) tone(step(n * 2 + k, 57), { len: 0.32, vol: 0.13, type: 'sawtooth', at: k * 0.012 })
  },
  hold: () => { tone(82, { to: 40, type: 'sine', len: 0.5, vol: 1 }); tone(330, { to: 322, type: 'triangle', len: 0.5, vol: 0.25 }); tone(495, { type: 'triangle', len: 0.35, vol: 0.14 }) },
  boing: () => { for (let i = 0; i < 4; i++) tone(150 + i * 70, { to: 520 + i * 90, type: 'triangle', at: i * 0.075, len: 0.1, vol: 0.32 }) },
  lunge: () => { tone(46, { to: 150, type: 'sawtooth', len: 0.5, vol: 0.4 }); hiss({ freq: 160, to: 900, len: 0.5, vol: 0.5 }) },
  chomp() {
    hiss({ freq: 5000, to: 200, len: 0.14, vol: 1 })
    tone(230, { to: 36, len: 0.2, vol: 0.6, type: 'sawtooth' })
    ;[62, 61, 60, 55].forEach((n, i) => tone(note(n), { at: 0.42 + i * 0.17, len: i === 3 ? 0.55 : 0.18, vol: 0.18, type: 'sawtooth', to: note(n) * (i === 3 ? 0.88 : 1) }))
  },
  fanfare(tier) { for (const [i, at] of FANFARE[tier] ?? []) { tone(step(i, 67), { at, len: 0.24, vol: 0.17 }); tone(step(i, 55), { at, len: 0.3, vol: 0.16, type: 'triangle' }) } },
  pearl: (n) => tone(step(n % 15, 72), { len: 0.09, vol: 0.12, type: 'triangle' }),
  record: () => { for (let i = 0; i < 10; i++) tone(step(i, 72), { at: i * 0.05, len: 0.2, vol: 0.12 }) },
}

// A motor that keeps rising until wind(false)
function wind(start) {
  if (windNodes) { const { o, g } = windNodes; g.gain.setTargetAtTime(0, now(), 0.02); o.stop(now() + 0.15); windNodes = null }
  if (!start) return
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = 'sawtooth'
  o.frequency.setValueAtTime(48, now())
  o.frequency.linearRampToValueAtTime(420, now() + 4)
  g.gain.value = 0.11
  o.connect(g).connect(master)
  o.start()
  windNodes = { o, g }
}

// A slow generated tune that sinks in pitch and thins out with depth.
let beat = 0, nextAt = 0, depth = 0
const CHORDS = [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]]
const DARK = [[0, 3, 7, 10], [-4, 0, 3, 8], [-7, -4, 0, 5], [-5, -2, 2, 7]]
function sequence() {
  if (!on || document.hidden) return
  const len = 0.21 + depth * 0.07
  nextAt = Math.max(nextAt, now() + 0.05)
  while (nextAt < now() + 0.3) {
    const chord = (depth > 0.4 ? DARK : CHORDS)[(beat >> 4) % 4], root = 60 - Math.round(depth * 9), at = nextAt - now()
    if (beat % 16 === 0) for (const n of chord.slice(0, 3)) tone(note(root - 12 + n), { type: 'triangle', at, len: len * 15, vol: 0.1, out: music })
    if (beat % 8 === 0) tone(note(root - 24 + chord[0]), { type: 'triangle', at, len: len * 6, vol: 0.4, out: music })
    if ([0, 3, 6, 10, 12, 14].includes(beat % 16) && Math.random() > depth * 0.4) tone(note(root + 12 + chord[(beat * 7) % 4] + (beat % 32 > 24 ? 12 : 0)), { at, len: len * 2.4, vol: 0.11, type: depth > 0.4 ? 'triangle' : 'square', out: music })
    nextAt += len
    beat++
  }
}

export const sound = {
  get on() { return on },
  boot,
  play(name, arg) { if (ctx && on) effects[name](arg) },
  wind(start) { if (ctx && on) wind(start) },
  depth(m) { depth = Math.max(0, Math.min(1, m / 7000)) },
  toggle() {
    on = !on
    boot()
    if (!on && windNodes) wind(false)
    if (master) master.gain.setTargetAtTime(on ? 0.55 : 0, now(), 0.02)
    try { localStorage.setItem('krill.sound', on ? 'on' : 'off') } catch { /* private mode */ }
    return on
  },
}
