// The rules of an online room, as plain functions on its state. room.js adds sockets, storage and the clock.
import { evaluation, isPrompt } from '../src/tiers.js'

export const CODE = /^[BCDFGHJKLMNPQRSTVWXZ]{4}$/ // no vowels, so no accidental words
export const MAX_PLAYERS = 8
const PROMPTS = 7
const ANSWER_MS = 25_000
const GRACE_MS = 2_500 // the phone's own clock sends the answer first
const READ_MS = 45_000 // the fall and the scores, before the next prompt comes anyway

export const newRoom = () => ({ phase: 'lobby', players: [], prompts: [], round: 0, seed: Math.floor(Math.random() * 1000), deadline: 0 })

const present = (s) => s.players.filter((p) => p.here)
const player = (s, id) => s.players.find((p) => p.id === id)
// The first player still connected runs the room, so it survives its creator leaving.
const host = (s) => s.players.findIndex((p) => p.here)

// Returns why someone can't join, or nothing.
export function join(s, id, rawName) {
  const back = player(s, id)
  if (back) { back.here = true; return }
  if (s.phase !== 'lobby') return 'That room is in the middle of a dive. Try again when it ends.'
  if (s.players.length >= MAX_PLAYERS) return `That room is full. It holds ${MAX_PLAYERS} players.`
  const name = String(rawName ?? '').trim().slice(0, 14) || 'Diver'
  let unique = name
  for (let n = 2; s.players.some((p) => p.name === unique); n++) unique = `${name.slice(0, 12)} ${n}`
  s.players.push({ id, name: unique, here: true, answer: null, result: null, ready: false, results: [] })
}

export function leave(s, id, now) {
  const p = player(s, id)
  if (!p) return
  p.here = false
  if (s.phase === 'lobby') s.players = s.players.filter((x) => x !== p)
  settle(s, now)
}

export function start(s, id, prompts, now) {
  if (s.phase !== 'lobby' || player(s, id) !== s.players[host(s)] || present(s).length < 2) return
  if (!Array.isArray(prompts) || prompts.length !== PROMPTS || !prompts.every(isPrompt)) return
  s.prompts = prompts
  s.seed += 1 + Math.floor(Math.random() * 15) // new run, new objects
  for (const p of s.players) p.results = []
  ask(s, 0, now)
}

function ask(s, round, now) {
  Object.assign(s, { phase: 'question', round, deadline: now + ANSWER_MS + GRACE_MS })
  for (const p of s.players) Object.assign(p, { answer: null, result: null, ready: false })
}

// Records an answer once. Returns true if it now needs judging.
export function answer(s, id, text) {
  const p = player(s, id)
  if (s.phase !== 'question' || !p || p.answer !== null || typeof text !== 'string') return false
  p.answer = text.trim().slice(0, 80)
  return true
}

// `turn` is turnOf() from when the answer came in, so a slow judge can't score a later round.
export const turnOf = (s) => `${s.seed}/${s.round}`
export function judged(s, id, turn, result, now) {
  const p = player(s, id)
  if (s.phase !== 'question' || turn !== turnOf(s) || p.result) return
  p.result = result
  settle(s, now)
}

export function next(s, id, now) {
  const p = player(s, id)
  if (s.phase !== 'reveal' || !p) return
  p.ready = true
  settle(s, now)
}

// Moves on when nobody present is holding things up.
function settle(s, now) {
  const here = present(s)
  if (!here.length) return
  if (s.phase === 'question' && here.every((p) => p.result) && s.players.every((p) => p.answer === null || p.result)) reveal(s, now)
  else if (s.phase === 'reveal' && here.every((p) => p.ready)) advance(s, now)
}

function reveal(s, now) {
  const { q, cat } = s.prompts[s.round]
  Object.assign(s, { phase: 'reveal', deadline: now + READ_MS })
  for (const p of s.players) p.results.push({ ...(p.result ?? evaluation({ reaction: 'Lost contact with the surface.' })), answer: p.result?.meant || p.answer || '', typed: p.answer ?? '', q, cat })
}

function advance(s, now) {
  if (s.round < PROMPTS - 1) return ask(s, s.round + 1, now)
  Object.assign(s, { phase: 'lobby', deadline: 0 })
  s.players = present(s)
}

// Time is up. Returns the ids whose empty or unfinished answers still need a result.
export function expire(s, now) {
  if (now < s.deadline) return []
  if (s.phase === 'reveal') advance(s, now)
  if (s.phase !== 'question' || now < s.deadline) return []
  for (const p of s.players) p.answer ??= ''
  s.deadline = now + 15_000 // look again if a judge call was lost
  return s.players.filter((p) => !p.result).map((p) => p.id)
}

// What one player may see: no ids (they let you rejoin as someone), no answers before the reveal.
export function view(s, id, now) {
  const { q, cat } = s.phase === 'question' ? s.prompts[s.round] : {}
  return {
    type: 'state', phase: s.phase, round: s.round, count: PROMPTS, seed: s.seed, prompt: q && { q, cat },
    left: Math.max(0, s.deadline - GRACE_MS - now), you: s.players.findIndex((p) => p.id === id), host: host(s),
    players: s.players.map((p) => ({ name: p.name, here: p.here, done: s.phase === 'question' ? p.answer !== null : p.ready, results: p.results })),
  }
}
