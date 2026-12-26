import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { scene } from './scene.js'
import { sound } from './sound.js'
import { zoneName } from './world.js'
import { TIERS } from './tiers.js'
import { metres } from './places.js'
import { Sprite, icon } from './Pixel.jsx'

function Zone() {
  const [name, setName] = useState('')
  useLayoutEffect(() => scene.watch(({ depth }) => { sound.depth(depth); setName(zoneName(depth)) }), [])
  return <span class="zone">{name}</span>
}

function Progress({ results, round, count }) {
  return (
    <ol class="progress" aria-label={`Prompt ${round + 1} of ${count}`}>
      {Array.from({ length: count }, (_, i) => {
        const tier = results?.[i]?.tier
        return <li key={i} class={i === round ? 'now' : results || i > round ? '' : 'done'} title={tier && TIERS[tier].label}>{tier && <Sprite of={icon[tier]} size={0.5} />}</li>
      })}
    </ol>
  )
}

export function Hud({ playing, shown, results, round, count, record, down, quitLabel, onQuit }) {
  const [on, setOn] = useState(sound.on), score = useRef()
  useLayoutEffect(() => { // knock the counter each time a pearl lands in it
    if (shown) score.current?.animate?.([{ transform: 'scale(1.16) rotate(-2deg)' }, { transform: 'none' }], 160)
  }, [shown])
  return (
    <header class="hud">
      {playing && (
        <>
          <p class="score" ref={score}><Sprite of={icon.pearl} size={0.75} /><b>{metres(shown)} m</b></p>
          <Zone />
          {down && <p class="record" role="status">Reconnecting</p>}
          {record && <p class="record" role="status">New record</p>}
          <Progress results={results} round={round} count={count} />
        </>
      )}
      <button class="icon-button" aria-label="Sound" aria-pressed={on} onClick={() => setOn(sound.toggle())}><Sprite of={on ? icon.sound : icon.mute} size={0.75} /></button>
      {playing && <button class="quiet" onClick={onQuit}>{quitLabel}</button>}
    </header>
  )
}
