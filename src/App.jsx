import { useEffect, useRef, useState } from 'preact/hooks'
import bankText from './bank.txt?raw'
import { drawRun, markSeen, parseBank, topUp } from './prompts.js'
import { judge } from './judge.js'
import { connect, invited, savedRoom } from './room.js'
import { scene } from './scene.js'
import { sound } from './sound.js'
import { itemAt } from './sprites.js'
import { Hud } from './Hud.jsx'
import { Start } from './Start.jsx'
import { Lobby, StartDive, Waiting, holdouts } from './Room.jsx'
import { Question } from './Question.jsx'
import { Fall, Handoff, Reveal, RoundBoard } from './Round.jsx'
import { Summary } from './Summary.jsx'

const BANK = parseBank(bankText)
export const COLORS = ['#ff9a7b', '#7fd4f5', '#ffe066', '#93cf5b', '#e0a8ff', '#ffb52b', '#ffa9c0', '#d3e8f5']
const SUSPENSE = 600

export const total = (player) => player.results.reduce((sum, r) => sum + r.points, 0)
const depthOf = (player) => total(player) * 10
const deepest = (players) => Math.max(...players.map(depthOf))
const crewOf = (names, seed) => names.map((name, i) => ({ name, color: names.length > 1 ? COLORS[i] : undefined, sp: itemAt(seed, i), results: [] }))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const savedBest = () => { try { return Number(localStorage.getItem('krill.best')) || 0 } catch { return 0 } }

export function App() {
  const [phase, setPhase] = useState('start')
  const [run, setRun] = useState(null)
  const [shown, setShown] = useState(0) // metres on the counter; catches up as pearls arrive
  const [record, setRecord] = useState(false)
  const [room, setRoom] = useState(null) // the server's latest word on our online room; null when playing on this device
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef([])
  const runId = useRef(0)
  const best = useRef(0)
  const seed = useRef(Math.floor(Math.random() * 1000))
  const link = useRef(null)
  const heard = useRef({}) // what the scene has already acted on from the room, plus our own answer

  useEffect(() => {
    topUp(BANK)
    // Browsers only allow sound after a tap or key press
    addEventListener('pointerdown', sound.boot)
    addEventListener('keydown', sound.boot)
    const seat = savedRoom()
    if (seat && seat.code === invited()) enter(seat) // the page was refreshed mid-game
  }, [])

  useEffect(() => scrollTo(0, 0), [phase])

  const { players, prompts, round, turn } = run ?? { players: [], prompts: [], round: 0, turn: 0 }
  const party = players.length > 1
  const prompt = prompts[round]
  const lastRound = round === prompts.length - 1
  const me = room ? players[room.you] : party ? null : players[0]

  function ask(next) {
    scene.line(deepest(next.players), next.players.length > 1 ? next.turn : undefined)
    setPhase('question')
  }
  function handOver(next) {
    scene.line(deepest(next.players))
    setPhase('handoff')
  }

  function begin(names) {
    runId.current++
    pending.current = []
    seed.current += 1 + Math.floor(Math.random() * 15) // new run, new objects
    const next = { players: crewOf(names.length > 1 ? names : ['You'], seed.current), prompts: drawRun(BANK), round: 0, turn: 0 }
    best.current = names.length > 1 ? 0 : savedBest()
    scene.begin(next.players, best.current)
    sound.play('click')
    setRun(next)
    setShown(0)
    setRecord(false)
    setNotice('')
    names.length > 1 ? handOver(next) : ask(next)
  }

  function quit(reason) {
    runId.current++
    link.current?.close()
    link.current = null
    heard.current = {}
    setRoom(null)
    setBusy(false)
    setNotice(typeof reason === 'string' ? reason : '')
    scene.home()
    setPhase('start')
  }

  async function submit(answer) {
    scene.panic(false)
    if (room) {
      heard.current.mine = { round, answer }
      link.current.send({ type: 'answer', text: answer })
      sound.play('lock')
      scene.line(deepest(players))
      return setPhase('waiting')
    }
    const id = runId.current
    // In a party, judging starts while the device changes hands, so the drop rarely waits.
    pending.current[turn] = judge(prompt, answer).then((r) => ({ ...r, answer: r.meant || answer, typed: answer, q: prompt.q, cat: prompt.cat }))
    if (turn < players.length - 1) {
      const next = { ...run, turn: turn + 1 }
      setRun(next)
      sound.play('lock')
      return handOver(next)
    }

    const results = await drop(Promise.all(pending.current))
    if (id !== runId.current) return

    const scored = players.map((p, i) => ({ ...p, results: [...p.results, results[i]] }))
    setRun({ ...run, players: scored })
    setPhase('reveal')
    if (party) return setShown(deepest(scored))
    const { depth } = results[0], before = depthOf(players[0]), count = Math.ceil(depth / 40)
    scene.pearls(count, document.querySelector('.score'), (k) => {
      if (id !== runId.current) return
      setShown(before + Math.round((depth * k) / count))
      if (k < count || before + depth <= best.current) return
      if (best.current && before <= best.current) { setRecord(true); scene.record() }
      try { localStorage.setItem('krill.best', before + depth) } catch { /* private mode */ }
    })
  }

  // Lifts the objects, waits for the verdicts, lets go. Callers check runId afterwards.
  async function drop(verdicts) {
    const id = runId.current
    setPhase('fall')
    scene.windUp()
    const [results] = await Promise.all([verdicts, wait(SUSPENSE)])
    if (id === runId.current) await scene.drop(results.map((r) => r.tier), results.length > 1 ? undefined : results[0].answer)
    return results
  }

  function next() {
    sound.play('click')
    if (room) return link.current.send({ type: 'next' })
    setShown(deepest(players))
    if (lastRound) return finish(run)
    const after = { ...run, round: round + 1, turn: 0 }
    pending.current = []
    setRun(after)
    party ? handOver(after) : ask(after)
  }

  function finish(done) {
    topUp(BANK)
    setRun(done)
    scene.tour(deepest(done.players))
    setPhase('summary')
  }

  /* ---------- Online rooms: the server decides, this follows. Uses refs only, as it outlives renders. ---------- */

  function enter({ code, name, id }) {
    sound.play('click')
    setBusy(true)
    setNotice('')
    link.current?.close()
    link.current = connect({ code, name, id, onState: follow, onDown: () => setRoom((r) => r && { ...r, down: true }), onEnd: quit })
  }

  async function follow(v, code) {
    const was = heard.current
    heard.current = { ...was, phase: v.phase, seed: v.seed, round: v.round, players: v.players }
    setBusy(false)
    setRoom({ ...v, code })

    if (v.phase === 'lobby') {
      if (was.phase === 'question' || was.phase === 'reveal') { runId.current++; finish(was.run) } else if (!was.phase) setPhase('lobby')
      return
    }
    const fresh = v.seed !== was.seed || !was.run
    if (!fresh && v.phase === was.phase && v.round === was.round) {
      if (v.phase !== 'question') return
      // the connection dropped before our answer got through
      if (!v.players[v.you].done && was.mine?.round === v.round) link.current.send({ type: 'answer', text: was.mine.answer })
      return v.players.forEach((p, i) => p.done && !was.players[i].done && i !== v.you && scene.hop(i))
    }

    const id = ++runId.current
    const crew = crewOf(v.players.map((p) => p.name), v.seed).map((p, i) => ({ ...p, results: v.players[i].results }))
    const now = { players: crew, prompts: Array(v.count).fill(v.prompt), round: v.round, turn: 0 }
    heard.current.run = now
    if (fresh) { scene.begin(crew, 0); setRecord(false) }

    if (v.phase === 'question') {
      heard.current.mine = null
      setRun(now)
      setShown(depthOf(crew[v.you]))
      const { done } = v.players[v.you]
      scene.line(deepest(crew), done ? undefined : v.you)
      return setPhase(done ? 'waiting' : 'question')
    }
    // Reveal: race down from where we were, unless we only just got here
    scene.panic(false)
    if (!fresh && v.round === was.round) {
      await drop(crew.map((p) => p.results[v.round]))
      if (id !== runId.current) return
    } else scene.line(deepest(crew))
    setRun(now)
    setShown(depthOf(crew[v.you]))
    setPhase('reveal')
  }

  const startRoom = () => { sound.play('click'); link.current.send({ type: 'start', prompts: drawRun(BANK) }) }

  const playing = !['start', 'lobby', 'summary'].includes(phase)
  return (
    <>
      <Hud playing={playing} shown={shown} results={me?.results} round={round} count={prompts.length} record={record} down={room?.down} quitLabel={room ? 'Leave' : 'End run'} onQuit={quit} />
      <main class={`stage ${phase} ${party ? 'party' : ''}`} key={`${phase}-${round}-${turn}`}>
        {phase === 'start' && <Start notice={notice} busy={busy} onDive={begin} onRoom={enter} />}
        {phase === 'lobby' && <Lobby room={room} onStart={startRoom} onLeave={quit} />}
        {phase === 'handoff' && <Handoff player={players[turn]} round={round} count={prompts.length} onReady={() => { sound.play('click'); ask(run) }} />}
        {phase === 'question' && <Question prompt={prompt} player={party && !room ? players[turn] : null} seconds={room ? room.left / 1000 : undefined} onShow={() => markSeen(prompt.q)} onSubmit={submit} />}
        {phase === 'waiting' && <Waiting room={room} answer={heard.current.mine?.answer} />}
        {phase === 'fall' && <Fall party={party} />}
        {phase === 'reveal' && !party && <Reveal result={players[0].results[round]} before={depthOf(players[0]) - players[0].results[round].depth} last={lastRound} onNext={next} />}
        {phase === 'reveal' && party && <RoundBoard players={players} round={round} last={lastRound} waiting={room?.players[room.you].done && holdouts(room)} onNext={next} />}
        {phase === 'summary' && (
          <Summary players={players} record={record} onAgain={() => begin(party ? players.map((p) => p.name) : [])} onHome={quit} homeLabel={room && 'Leave room'}>
            {room && <StartDive room={room} label="Dive again" onStart={startRoom} />}
          </Summary>
        )}
      </main>
    </>
  )
}
