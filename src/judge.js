import { VALID_TIERS, evaluation } from './tiers.js'

const words = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim()
    .split(' ').map((w) => (w.length > 3 ? w.replace(/ies$/, 'y').replace(/oes$/, 'o').replace(/([^s])s$/, '$1') : w))

const FILLER = new Set(['a', 'an', 'the', 'mount', 'mt'])

// "The Arabian Sea" and "arabian" both become "arabian" when the prompt is "A sea".
function key(text, prompt) {
  const all = words(text)
  const skip = new Set(words(prompt))
  const kept = all.filter((w) => !FILLER.has(w) && !skip.has(w))
  return (kept.length ? kept : all).join('')
}

function oneTypoApart(a, b) {
  if (Math.min(a.length, b.length) < 7 || Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length === b.length) {
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  }
  const [long, short] = a.length > b.length ? [a, b] : [b, a]
  return long.slice(i + 1) === short.slice(i)
}

// The bank's entry for an answer: { tier, name }. `name` is the bank's spelling when the answer had a typo.
export function lookup(prompt, answer) {
  const guess = key(answer, prompt.q)
  const entries = VALID_TIERS.flatMap((tier) =>
    prompt.a[tier].flatMap((entry) => entry.split('/').map((name) => ({ tier, name, k: key(name, prompt.q) }))))
  const exact = entries.find((e) => e.k === guess)
  return exact ? { tier: exact.tier, name: answer } : entries.find((e) => oneTypoApart(e.k, guess))
}

const REACTIONS = {
  plankton: ['Everyone in the room said that.', 'Straight off the top of the ocean.', 'The first thing anyone thinks of.', 'You barely got your hair wet.'],
  too_clever: ['You took the bait.', 'Everyone trying to be obscure says exactly this.', 'You thought nobody else would say it. They all did.', 'The least original way to be original.'],
  schooler: ['Decent, but you had company.', 'A few others were already down here.', 'Swimming with the school.', 'Respectable. Not lonely, though.'],
  rare: ['Hardly anyone goes there.', 'That took some digging.', 'Properly niche.', 'The crowd thinned out a while ago.'],
  deep_cut: ['Where were you keeping that one?', 'It is very quiet down here.', 'Most people would need to look that up.', 'You know too much about this.'],
  krillion: ['Nobody else on Earth was going to say that.', 'You are completely alone down here.', 'The whole swarm turned to look.'],
}
const pick = (list) => list[Math.floor(Math.random() * list.length)]

function examples(prompt, answer) {
  const guess = key(answer, prompt.q)
  const show = (tier) => pick(prompt.a[tier].filter((e) => !e.split('/').some((x) => key(x, prompt.q) === guess)).concat(prompt.a[tier].length > 1 ? [] : prompt.a[tier])).split('/')[0]
  return { plankton_example: show('plankton'), rare_example: show('krillion') }
}

async function askApi(prompt, answer) {
  const res = await fetch('/api/judge', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt: prompt.q, answer, scale: prompt.a }),
    signal: AbortSignal.timeout(6000),
  })
  if (!res.ok) throw new Error(res.status)
  return res.json()
}

// Prompt bank first (instant and consistent), then the LLM. The LLM also says what a half-typed or misspelled
// answer meant ("bomkeysh" is Byomkesh Bakshi), and if the bank knows that, the bank's tier wins. Rooms run this on the server and pass their own `ask`.
export async function judge(prompt, answer, ask = askApi) {
  const verdict = (raw, meant = answer) =>
    evaluation({ ...raw, ...examples(prompt, meant), meant: key(meant, prompt.q) === key(answer, prompt.q) ? '' : meant })
  const known = (text) => {
    const hit = lookup(prompt, text)
    return hit && verdict({ valid: true, tier: hit.tier, reaction: pick(REACTIONS[hit.tier]) }, hit.name)
  }
  if (!answer) return verdict({ valid: false, reaction: 'You ran out of air.' })
  const listed = known(answer)
  if (listed) return listed

  try {
    // the model occasionally stalls, and a second call then answers in a second or two
    const raw = await ask(prompt, answer).catch(() => ask(prompt, answer))
    return known(raw.meant || answer) ?? verdict(raw, raw.meant || answer)
  } catch {
    // shortcut: an unlisted answer can't be checked offline, so it scores mid-table; matters only if /api/judge is down
    return verdict({ valid: true, tier: 'schooler', reaction: 'The judge is unreachable, so you get the benefit of the doubt.' })
  }
}
