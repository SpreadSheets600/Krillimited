import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { TIERS, VALID_TIERS } from './tiers.js'
import { PLACES, metres } from './places.js'
import { scene } from './scene.js'
import { PixelText, Sprite, TIER_RAMP, icon } from './Pixel.jsx'
import { total } from './App.jsx'

// Focused on arrival so Enter carries the player through the whole run.
function NextButton({ children, onClick, delay = 0 }) {
  const ref = useRef()
  useEffect(() => {
    const t = setTimeout(() => ref.current?.focus({ preventScroll: true }), delay)
    return () => clearTimeout(t)
  }, [])
  return <button class="primary" ref={ref} onClick={onClick}>{children}</button>
}

export function Handoff({ player, round, count, onReady }) {
  return (
    <div class="panel handoff-card">
      <p>Prompt {round + 1} of {count}. Pass the device to</p>
      <h2 class="handoff-name" style={{ '--c': player.color }}>{player.name}</h2>
      <NextButton onClick={onReady}>I'm {player.name}, show the prompt</NextButton>
    </div>
  )
}

// The number that climbs while the object falls, plus a shout for every tier it smashes through.
export function Fall({ party }) {
  const [gain, setGain] = useState(0)
  useLayoutEffect(() => scene.watch((s) => setGain(Math.floor(s.gain / 10) * 10)), [])
  useEffect(() => {
    const hurry = (e) => { if (!e.target.closest?.('button') && !e.repeat) scene.hurry() }
    addEventListener('pointerdown', hurry)
    addEventListener('keydown', hurry)
    return () => { removeEventListener('pointerdown', hurry); removeEventListener('keydown', hurry) }
  }, [])
  const passed = VALID_TIERS.findLast((t) => TIERS[t].points * 10 < gain)
  if (party) return <p class="sr" role="status">Dropping every answer</p>
  return (
    <div class="counter" aria-hidden="true">
      {gain > 0 && <PixelText ramp={passed ? TIER_RAMP[passed] : 'ice'} size={2} wide="70vw">{`+${metres(gain)} m`}</PixelText>}
      {passed && <p class="shout" key={passed}>{passed === 'too_clever' ? 'Dodged the trap!' : `Deeper than ${TIERS[passed].label.toLowerCase()}!`}</p>}
    </div>
  )
}

function Contrast({ result }) {
  return (
    <dl class="contrast">
      <div><Sprite of={icon.plankton} size={0.5} /><dt>Everyone says</dt><dd>{result.plankton_example}</dd></div>
      <div><Sprite of={icon.krillion} size={0.5} /><dt>Almost nobody says</dt><dd>{result.rare_example}</dd></div>
    </dl>
  )
}

const properNames = (s) => s.toLowerCase().replace(/titanic|bismarck|alvin|burj khalifa/, (w) => w.replace(/\b\w/g, (c) => c.toUpperCase()))

export function Reveal({ result, before, last, onNext }) {
  const { tier, depth, answer, meant, typed, reaction } = result
  const passed = PLACES.findLast(([m]) => m > before && m <= before + depth)
  const word = answer ? TIERS[tier].label : 'Out of air'
  return (
    <div class={`reveal t-${tier}`} aria-live="polite">
      <h2 class="tier" aria-label={word}>
        {(tier === 'krillion' ? ['One in a', 'Krillion!'] : [word]).map((line, i, all) => <PixelText key={i} bounce ramp={TIER_RAMP[tier]} size={all.length === 1 ? 2 : i ? 1.5 : 0.75}>{line}</PixelText>)}
      </h2>
      <p class="gain"><PixelText ramp="paper" size={1}>{depth ? `+${metres(depth)} m` : '0 m'}</PixelText></p>
      <div class="panel verdict">
        <p class="reaction">{answer && <q>{answer}</q>}{meant && <small> (you typed “{typed}”)</small>} {reaction}{passed && <span class="passed"> You just passed {metres(passed[0])} m: {properNames(passed[1])}.</span>}</p>
        <Contrast result={result} />
        <NextButton delay={350} onClick={onNext}>{last ? 'See how deep you got' : 'Next prompt'}</NextButton>
      </div>
    </div>
  )
}

// `waiting`: in a room, who still has to press Next. Undefined until you have pressed it yourself.
export function RoundBoard({ players, round, last, waiting, onNext }) {
  const rows = [...players].sort((a, b) => total(b) - total(a))
  return (
    <div class="board panel" aria-live="polite">
      <h2 class="board-prompt">{players[0].results[round].q}</h2>
      <ol class="standings">
        {rows.map((p) => {
          const r = p.results[round]
          return (
            <li key={p.name} class={`t-${r.tier}`} style={{ '--c': p.color }}>
              <Sprite of={icon[r.tier]} size={0.5} />
              <span class="diver-name">{p.name}</span>
              <span class="row-answer">{r.answer || 'Out of air'}<small>{r.meant && `Typed “${r.typed}”. `}{r.reaction}</small></span>
              <span class="row-tier">{TIERS[r.tier].label}<small>{r.depth ? `+${metres(r.depth)} m` : '0 m'}</small></span>
              <span class="row-total">{metres(total(p) * 10)} m</span>
            </li>
          )
        })}
      </ol>
      <Contrast result={players.map((p) => p.results[round]).find((r) => r.rare_example) ?? {}} />
      {waiting ? <p class="holdup" role="status">Waiting for {waiting}</p> : <NextButton delay={600} onClick={onNext}>{last ? 'See final depths' : 'Next prompt'}</NextButton>}
    </div>
  )
}
