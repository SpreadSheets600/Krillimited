// The shaft from the surface to 7,000 m. Everything is a pure function of position, so nothing has to be stored.
import { ZONE } from './shader.js'
import { VALID_TIERS, TIERS } from './tiers.js'

export const PER_METRE = 2
export const yOf = (m) => m * PER_METRE
export const ZONES = ['Sunlit reef', 'Kelp forest', 'Wreck field', 'Sunken ruins', 'Crystal caves', 'Hydrothermal vents', 'Hadal deep']
export const zoneIndex = (y) => Math.max(0, Math.min(6, Math.floor(y / ZONE)))
export const zoneName = (m) => (m >= 7000 ? 'The krill palace' : ZONES[zoneIndex(yOf(m))])

export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }

// Must match edge() in shader.js
export function edge(y, side, half) {
  const k = half / 150
  return half + k * (11 * Math.sin(y * 0.0131 + side * 2.1) + 7 * Math.sin(y * 0.037 + side * 4) + 3 * Math.sin(y * 0.091 + side)) + Math.max(0, 90 - y) * 1.6
}

const DECOR = [
  ['branch', 'brain', 'tubes', 'fan', 'anemone', 'clam', 'star', 'branch'],
  ['fern', 'shroom', 'urchin', 'fern', 'brain', 'tubes'],
  ['barrel', 'crate', 'anchor', 'chest', 'cannon', 'mast', 'crate', 'urchin'],
  ['column', 'brazier', 'urn', 'idol', 'column', 'fern'],
  ['shard', 'shard', 'geode', 'shroom', 'shard'],
  ['smoker', 'worms', 'ember', 'smoker'],
  ['skull', 'ribs', 'lantern', 'gold', 'geode', 'lantern'],
]
// Light thrown by glowing scenery: colour, radius
export const GLOW = {
  shroom: [[0.3, 0.9, 0.85], 46], brazier: [[0.3, 1, 0.9], 90], idol: [[0.3, 0.9, 0.9], 50], chest: [[1, 0.7, 0.25], 50], shard: [[0.75, 0.4, 1], 72],
  geode: [[0.6, 0.5, 1], 56], smoker: [[1, 0.42, 0.18], 80], ember: [[1, 0.4, 0.15], 56], worms: [[1, 0.3, 0.25], 40], lantern: [[1, 0.75, 0.35], 96], gold: [[1, 0.7, 0.25], 60], clam: [[0.9, 0.9, 1], 34],
}

const CELL = 104
// Rock ledges between two heights, each carrying one piece of scenery.
export function ledges(from, to, half) {
  const out = []
  for (let i = Math.max(1, Math.floor((from - 60) / CELL)); i * CELL < to + 90; i++) for (const side of [-1, 1]) {
    const n = i * 2 + (side > 0 ? 1 : 0)
    if (hash(n) < 0.14) continue
    const y = Math.floor(i * CELL + hash(n + 0.3) * 60 + (side > 0 ? 40 : 0))
    const reach = Math.floor((20 + hash(n + 0.6) * 30) * Math.min(1, half / 120))
    const list = DECOR[zoneIndex(y)]
    out.push({ y, side, reach, thick: 16 + hash(n + 0.7) * 16, name: list[Math.floor(hash(n + 0.1) * list.length)], pick: hash(n + 0.2), x: side * (edge(y, side, half) - reach * 0.36) })
  }
  return out
}

// [depth in metres, sprite, horizontal position from -1 to 1]
export const LANDMARKS = [
  [330, 'arch', 0.1], [1350, 'whale', -0.2], [2450, 'galleon', 0.12], [3480, 'colossus', -0.1], [4300, 'cavern', -0.25], [4800, 'cavern', 0.35],
  [5480, 'volcano', 0.05], [6330, 'leviathan', 0], [6950, 'palace', 0],
]

const FAUNA = [['clown', 'tang', 'gild', 'turtle', 'clown', 'tang'], ['tang', 'jellies', 'turtle', 'manta', 'gild'], ['ghost', 'manta', 'jellies', 'ghost', 'squid'], ['ghost', 'squid', 'manta', 'jellies'], ['jellies', 'dumbo', 'ghost', 'jellies'], ['dumbo', 'gulper', 'ghost'], ['gulper', 'krill', 'dumbo', 'krill']]
const SPEED = { clown: 17, tang: 22, gild: 26, ghost: 14, turtle: 9, manta: 20, jellies: 4, squid: -24, dumbo: 6, gulper: 12, krill: 30 }

export function fauna(from, to, w, t) {
  const out = []
  for (let i = Math.max(1, Math.floor(from / 74) - 1); i * 74 < to + 50; i++) {
    const h = hash(i + 0.5), list = FAUNA[zoneIndex(i * 74)], name = list[Math.floor(h * list.length)]
    const school = ['clown', 'tang', 'gild', 'krill'].includes(name) ? 5 : 1
    const v = SPEED[name] * (0.7 + hash(i + 0.9) * 0.6) * (i % 2 ? 1 : -1), span = w + 260
    for (let k = 0; k < school; k++) {
      const x = ((((hash(i + 0.4) * span + t * v + k * 19 * Math.sign(v)) % span) + span) % span) - span / 2
      const bob = name === 'jellies' ? Math.sin(t * 1.1 + i) * 12 : Math.sin(t * 1.7 + i + k) * 3
      out.push({ name, x, y: i * 74 + hash(i + 0.8) * 40 + (k % 3) * 9 - k * 2 + bob, flip: v < 0, n: i + k })
    }
  }
  return out
}

/* ---------- The drop ---------- */

// Every tier has something in the way at its depth. An item breaks through all of them until one holds.
const HOLD = { plankton: 0.34, schooler: 0.42, rare: 0.52, deep_cut: 0.62, krillion: 0.8 }
export function fallPlan(tier) {
  if (tier === 'miss') return [{ kind: 'miss', at: 60, hold: 0, breaks: false }]
  return VALID_TIERS.slice(0, VALID_TIERS.indexOf(tier) + 1).map((kind) => ({ kind, at: TIERS[kind].points * 10, hold: HOLD[kind] ?? 0, breaks: kind !== tier }))
}
