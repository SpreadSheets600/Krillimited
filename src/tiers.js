// Shared by the app and the Worker. 1 point = 10 m.
export const TIERS = {
  miss: { label: 'Miss', points: 0, emoji: '⬛' },
  plankton: { label: 'Plankton', points: 10, emoji: '🟢' },
  too_clever: { label: 'Too clever', points: 15, emoji: '🎣' },
  schooler: { label: 'Schooler', points: 30, emoji: '🐟' },
  rare: { label: 'Rare', points: 60, emoji: '🐙' },
  deep_cut: { label: 'Deep cut', points: 85, emoji: '🦑' },
  krillion: { label: 'One in a Krillion', points: 100, emoji: '🦐' },
}
export const VALID_TIERS = Object.keys(TIERS).slice(1)

const line = (v) => (typeof v === 'string' ? v.trim().slice(0, 160) : '')

// The only place an evaluation is built, so points and depth can never disagree with the tier.
export function evaluation(raw) {
  const tier = raw?.valid === true && VALID_TIERS.includes(raw.tier) ? raw.tier : 'miss'
  const { points } = TIERS[tier]
  return {
    valid: tier !== 'miss',
    tier,
    points,
    depth: points * 10,
    meant: line(raw?.meant), // the answer spelled out, when that differs from what was typed
    reaction: line(raw?.reaction),
    plankton_example: line(raw?.plankton_example),
    rare_example: line(raw?.rare_example),
  }
}

// Checks a prompt from outside the bank: { cat, q, a: { plankton: [...], ... } }.
export function isPrompt(p) {
  return typeof p?.q === 'string' && p.q.length > 3 && p.q.length < 120 && typeof p.cat === 'string'
    && VALID_TIERS.every((t) => Array.isArray(p.a?.[t]) && p.a[t].length > 0 && p.a[t].every((x) => typeof x === 'string' && x.length < 80))
}
