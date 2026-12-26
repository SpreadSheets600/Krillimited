import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TIERS, VALID_TIERS, evaluation, isPrompt } from '../src/tiers.js'
import { drawRun, markSeen, parseBank } from '../src/prompts.js'
import { judge, lookup } from '../src/judge.js'
import { fallPlan } from '../src/world.js'
import { judgeAnswer } from '../worker/llm.js'
import { answer, expire, join, judged, leave, newRoom, next, start, turnOf, view } from '../worker/rules.js'

const store = {}
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v } }

const bank = parseBank(readFileSync(new URL('../src/bank.txt', import.meta.url), 'utf8'))
const find = (q) => bank.find((p) => p.q === q)

test('bank rows are complete and no answer sits in two tiers', () => {
  for (const p of bank) {
    assert.ok(isPrompt(p), p.q)
    for (const t of VALID_TIERS) for (const entry of p.a[t]) for (const alias of entry.split('/')) assert.equal(lookup(p, alias)?.tier, t, `${p.q}: ${alias}`)
  }
})

test('lookup forgives articles, plurals, accents, prompt words and one typo', () => {
  assert.equal(lookup(find('A sea'), 'The Arabian Sea')?.tier, 'schooler')
  assert.equal(lookup(find('A pizza topping'), 'Mushroom')?.tier, 'plankton')
  assert.equal(lookup(find('A type of cheese'), 'Époisses')?.tier, 'krillion')
  assert.equal(lookup(find('A type of cheese'), 'mozarella')?.tier, 'plankton')
  assert.equal(lookup(find('A landlocked country'), 'France')?.tier, undefined)
})

test('points and depth come from the tier, never from the model', () => {
  const r = evaluation({ valid: true, tier: 'rare', points: 9999, depth: 1 })
  assert.deepEqual([r.points, r.depth], [60, 600])
  assert.equal(evaluation({ valid: false, tier: 'krillion' }).points, 0)
  assert.equal(evaluation({ valid: true, tier: 'legendary' }).tier, 'miss')
  assert.equal(Math.max(...Object.values(TIERS).map((t) => t.points)) * 7, 700)
})

test('runs never repeat a prompt until the pool is used up, then recycle the oldest', () => {
  const shown = new Set()
  for (let i = 0; i < Math.floor(bank.length / 7); i++) {
    for (const p of drawRun(bank)) { assert.ok(!shown.has(p.q)); shown.add(p.q); markSeen(p.q) }
  }
  const last = drawRun(bank)
  assert.equal(new Set(last.map((p) => p.q)).size, 7)
})

test('timeouts miss, and an unreachable judge still returns a score', async () => {
  globalThis.fetch = async () => { throw new Error('offline') }
  assert.equal((await judge(bank[0], '')).tier, 'miss')
  assert.equal((await judge(bank[0], 'something unlisted')).tier, 'schooler')
})

test('a mangled answer is scored as what the player meant', async () => {
  const detective = find('A fictional detective')
  const says = (raw) => async () => ({ valid: true, tier: 'rare', reaction: 'Hm.', ...raw })
  const bomkeysh = await judge(detective, 'bomkeysh', says({ meant: 'Byomkesh Bakshi' }))
  assert.deepEqual([bomkeysh.meant, bomkeysh.tier], ['Byomkesh Bakshi', 'krillion'], 'the bank outranks the model')
  assert.equal((await judge(detective, 'hercule poirott', says({}))).meant, 'hercule poirot', 'one typo needs no model')
  assert.equal((await judge(detective, 'byomkesh bakshi', says({}))).meant, '', 'nothing to correct')
  const unlisted = await judge(detective, 'jon luther', says({ meant: 'DCI John Luther of the Yard' }))
  assert.deepEqual([unlisted.meant, unlisted.tier], ['DCI John Luther of the Yard', 'rare'])
  assert.equal((await judge(find('A landlocked country'), 'frnace', says({ valid: false, meant: 'France' }))).tier, 'miss')
})

test('the same answer is only sent to the model once', async () => {
  const cache = new Map()
  globalThis.caches = { default: { match: async (k) => cache.get(k)?.clone(), put: async (k, v) => { cache.set(k, v) } } }
  let calls = 0
  const env = { LLM_MODEL: 'm', AI: { run: async () => { calls++; return { response: '{"meant":"x","valid":true,"tier":"rare","reaction":"Hm."}' } } } }
  const first = await judgeAnswer(env, 'A sea', { plankton: ['red sea'] }, 'Foo')
  assert.deepEqual(await judgeAnswer(env, 'A sea', { plankton: ['red sea'] }, ' foo '), first)
  assert.equal(calls, 1)
  await judgeAnswer(env, 'A sea', { krillion: ['red sea'] }, 'foo')
  assert.equal(calls, 2, 'a different scale is a different question')
})

test('an object breaks every shelf above its tier and rests at its own depth', () => {
  for (const tier of VALID_TIERS) {
    const plan = fallPlan(tier), end = plan.at(-1)
    assert.deepEqual([end.kind, end.at, end.breaks], [tier, evaluation({ valid: true, tier }).depth, false])
    assert.ok(plan.slice(0, -1).every((s, i) => s.breaks && s.at < plan[i + 1].at), tier)
  }
  assert.deepEqual(fallPlan('miss').map((s) => s.breaks), [false])
})

const room = (n) => {
  const s = newRoom()
  for (let i = 0; i < n; i++) assert.equal(join(s, `id${i}`, 'Ana'), undefined)
  return s
}
const good = evaluation({ valid: true, tier: 'rare' })
const say = (s, id, text = 'x', now = 0) => { if (answer(s, id, text)) judged(s, id, turnOf(s), good, now) }

test('a room seats eight, tells name twins apart and lets nobody in mid-dive', () => {
  const s = room(8)
  assert.deepEqual(s.players.slice(0, 3).map((p) => p.name), ['Ana', 'Ana 2', 'Ana 3'])
  assert.match(join(s, 'id9', 'Bo'), /full/)
  leave(s, 'id7', 0)
  start(s, 'id1', bank.slice(0, 7), 0)
  assert.equal(s.phase, 'lobby', 'only the host starts')
  start(s, 'id0', bank.slice(0, 6), 0)
  assert.equal(s.phase, 'lobby', 'seven prompts or nothing')
  start(s, 'id0', bank.slice(0, 7), 0)
  assert.equal(s.phase, 'question')
  assert.match(join(s, 'id9', 'Bo'), /middle of a dive/)
  leave(s, 'id3', 0)
  assert.equal(join(s, 'id3'), undefined, 'but a player who dropped out gets back in')
})

test('a room plays seven rounds and keeps answers and ids private', () => {
  const s = room(2)
  start(s, 'id0', bank.slice(0, 7), 0)
  for (let i = 0; i < 7; i++) {
    say(s, 'id0', 'secret')
    assert.equal(s.phase, 'question', 'waits for the other player')
    const seen = JSON.stringify(view(s, 'id1', 0))
    assert.ok(!seen.includes('id0') && !seen.includes('"a":') && !(i === 0 && seen.includes('secret')))
    say(s, 'id0', 'second try')
    say(s, 'id1')
    assert.deepEqual([s.phase, s.players[0].results[i].answer, s.players[0].results[i].points], ['reveal', 'secret', 60])
    next(s, 'id0', 0)
    assert.equal(s.phase, 'reveal')
    next(s, 'id1', 0)
  }
  assert.deepEqual([s.phase, s.players[1].results.length], ['lobby', 7])
})

test('nobody can hold a room up: silence times out and leaving counts as done', () => {
  const s = room(3), old = turnOf(s)
  start(s, 'id0', bank.slice(0, 7), 0)
  say(s, 'id0')
  leave(s, 'id1', 0)
  assert.deepEqual(expire(s, 20_000), [], 'not yet')
  assert.deepEqual(expire(s, 30_000), ['id1', 'id2'])
  judged(s, 'id2', old, good, 30_000)
  assert.equal(s.phase, 'question', 'a verdict from another round is ignored')
  for (const id of ['id1', 'id2']) judged(s, id, turnOf(s), evaluation(null), 30_000)
  assert.deepEqual([s.phase, s.players[2].results[0].tier], ['reveal', 'miss'])
  expire(s, 80_000)
  assert.deepEqual([s.phase, s.round], ['question', 1])
  leave(s, 'id0', 80_000)
  assert.equal(view(s, 'id2', 80_000).host, 2)
  say(s, 'id2')
  assert.deepEqual([s.phase, s.players[0].results[1].tier], ['reveal', 'miss'])
})
