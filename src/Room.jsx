import { useState } from 'preact/hooks'
import { PixelText } from './Pixel.jsx'
import { COLORS } from './App.jsx'

const listed = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0])
// Everyone still connected who hasn't answered, or pressed Next, yet
export const holdouts = (room) => listed(room.players.filter((p) => p.here && !p.done).map((p) => p.name)) ?? 'the judge'

export function Copy({ text, label }) {
  const [state, setState] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setState('done')
      setTimeout(() => setState(''), 2000)
    } catch { setState('blocked') } // show the text to copy by hand
  }
  return (
    <>
      <button type="button" class="secondary" onClick={copy}>{state === 'done' ? 'Copied' : label}</button>
      {state === 'blocked' && <textarea class="manual" readOnly rows={4} value={text} onFocus={(e) => e.currentTarget.select()} aria-label="Text to copy" />}
    </>
  )
}

// The host's start button; everyone else reads who they are waiting for.
export function StartDive({ room, label, onStart }) {
  if (room.you !== room.host) return <p class="holdup" role="status">Waiting for {room.players[room.host]?.name} to start</p>
  if (room.players.length < 2) return <p class="holdup" role="status">Waiting for someone to join</p>
  return <button class="primary" onClick={onStart}>{label}</button>
}

export function Lobby({ room, onStart, onLeave }) {
  return (
    <div class="lobby-card panel">
      <p>Friends can join with this code</p>
      <h2 class="code" aria-label={[...room.code].join(' ')}><PixelText bounce ramp="gold" size={2} wide="70vw">{room.code}</PixelText></h2>
      <Copy text={`${location.origin}/?room=${room.code}`} label="Copy invite link" />
      <ul class="crew-list" aria-label="In the room">
        {room.players.map((p, i) => <li key={p.name} style={{ '--c': COLORS[i] }}>{p.name}{i === room.you && ' (you)'}</li>)}
      </ul>
      <StartDive room={room} label={`Dive with ${room.players.length} players`} onStart={onStart} />
      <button class="quiet" onClick={onLeave}>Leave room</button>
    </div>
  )
}

export function Waiting({ room, answer }) {
  return (
    <div class="panel handoff-card" role="status">
      <h2 class="prompt">{answer ? <q>{answer}</q> : 'Your answer is in'}</h2>
      <p>Waiting for {holdouts(room)}</p>
    </div>
  )
}
