import { VALID_TIERS, isPrompt } from './tiers.js'

export const parseBank = (text) =>
  text.split('\n').filter((l) => l.trim() && l[0] !== '#').map((l) => {
    const [cat, q, ...tiers] = l.split('|').map((s) => s.trim())
    return { cat, q, a: Object.fromEntries(VALID_TIERS.map((t, i) => [t, tiers[i].split(',').map((s) => s.trim())])) }
  })

const load = (key) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? [] } catch { return [] }
}
const save = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* private mode: play on without memory */ }
}

const shuffle = (list) => {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const pool = (bank) => [...bank, ...load('krill.generated').filter(isPrompt)]
const unseen = (bank) => {
  const seen = new Set(load('krill.seen'))
  return pool(bank).filter((p) => !seen.has(p.q))
}

// Called when a prompt is shown, not when it is drawn, so quitting early doesn't burn prompts.
export const markSeen = (q) => save('krill.seen', [...load('krill.seen').filter((s) => s !== q), q])

// Unseen prompts first; if they run out, the ones seen longest ago. One per category where possible.
export function drawRun(bank, n = 7) {
  const seen = load('krill.seen')
  const stale = pool(bank).filter((p) => seen.includes(p.q)).sort((a, b) => seen.indexOf(a.q) - seen.indexOf(b.q))
  const fresh = shuffle(unseen(bank))
  const picked = []
  const cats = new Set()
  for (const p of fresh) if (picked.length < n && !cats.has(p.cat)) { picked.push(p); cats.add(p.cat) }
  for (const p of [...fresh, ...stale]) if (picked.length < n && !picked.includes(p)) picked.push(p)
  return shuffle(picked)
}

// Asks the Worker for new prompts once fewer than two runs' worth are left. Silent on failure: drawRun recycles.
export async function topUp(bank) {
  if (unseen(bank).length >= 14) return
  try {
    const res = await fetch('/api/prompts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ avoid: pool(bank).map((p) => p.q).slice(-120) }),
    })
    const { prompts } = await res.json()
    const known = new Set(pool(bank).map((p) => p.q.toLowerCase()))
    save('krill.generated', [...load('krill.generated'), ...prompts.filter((p) => isPrompt(p) && !known.has(p.q.toLowerCase()))])
  } catch { /* offline */ }
}
