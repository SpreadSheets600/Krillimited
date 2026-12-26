import { useState } from 'preact/hooks'
import { TIERS, VALID_TIERS } from './tiers.js'
import { metres } from './places.js'
import { cleanCode, invited } from './room.js'
import { PixelText, Sprite, icon } from './Pixel.jsx'

const MAX_PLAYERS = 8
const WORTH = {
  plankton: 'the first thing everyone says',
  too_clever: 'the “obscure” one everyone reaches for',
  schooler: 'you had company',
  rare: 'properly niche',
  deep_cut: 'where were you keeping that',
  krillion: 'nobody else was going to say it',
}

const load = (key, or) => { try { return JSON.parse(localStorage.getItem(key)) ?? or } catch { return or } }
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* private mode */ } }

function OnlineRoom({ invite, busy, onRoom }) {
  const [name, setName] = useState(() => load('krill.name', ''))
  const [code, setCode] = useState('')
  const ready = name.trim() && !busy

  function go(room) {
    if (!ready) return
    save('krill.name', name.trim())
    onRoom({ name: name.trim(), code: room })
  }
  function submit(e) {
    e.preventDefault()
    if (invite || code.length === 4) go(invite || code)
    else if (!code) go()
  }
  return (
    <form class="online" onSubmit={submit}>
      <h2>{invite ? 'A friend invited you to dive' : 'Race friends online'}</h2>
      <label for="me">Your name</label>
      <input id="me" class="field" value={name} maxLength={14} autoComplete="nickname" onInput={(e) => setName(e.currentTarget.value)} />
      {invite
        ? <button class="primary" disabled={!ready}>{busy ? 'Joining' : `Join room ${invite}`}</button>
        : (
          <>
            <button type="button" class="secondary" disabled={!ready} onClick={() => go()}>Create a room</button>
            <label for="code">Or join with a friend's code</label>
            <div class="crew-row">
              <input id="code" class="field code-field" value={code} placeholder="4 letters" autoComplete="off" autoCapitalize="characters" spellcheck={false} onInput={(e) => { const c = cleanCode(e.currentTarget.value); e.currentTarget.value = c; setCode(c) }} />
              <button class="secondary" disabled={!ready || code.length < 4}>Join room</button>
            </div>
          </>
        )}
    </form>
  )
}

function OneDevice({ onDive }) {
  const [names, setNames] = useState(() => load('krill.players', []))
  const [draft, setDraft] = useState('')

  function update(list) {
    setNames(list)
    save('krill.players', list)
  }
  function add(e) {
    e.preventDefault()
    const name = draft.trim()
    if (name && names.length < MAX_PLAYERS && !names.includes(name)) update([...names, name])
    setDraft('')
  }
  return (
    <form class="crew" onSubmit={add}>
      <h2>Pass one device around</h2>
      <label for="name">{names.length ? 'Add another player' : 'Add the first player'}</label>
      <div class="crew-row">
        <input id="name" class="field" value={draft} maxLength={14} autoComplete="off" disabled={names.length >= MAX_PLAYERS} onInput={(e) => setDraft(e.currentTarget.value)} />
        <button class="secondary" disabled={!draft.trim()}>Add player</button>
      </div>
      {names.length > 0 && (
        <ul>
          {names.map((n) => (
            <li key={n}><button type="button" onClick={() => update(names.filter((x) => x !== n))} aria-label={`Remove ${n}`}>{n}<span aria-hidden="true">×</span></button></li>
          ))}
        </ul>
      )}
      {names.length === 1 && <p class="hint">Add one more player to start.</p>}
      {names.length > 1 && <button type="button" class="secondary" onClick={() => onDive(names)}>Dive with {names.length} players</button>}
    </form>
  )
}

const reveal = (el) => el?.scrollIntoView({ block: 'center' }) // the form that caused it may be far down a phone screen

export function Start({ notice, busy, onDive, onRoom }) {
  const invite = invited().length === 4 && invited()
  const online = <OnlineRoom invite={invite} busy={busy} onRoom={onRoom} />
  return (
    <>
      <h1 class="title"><PixelText bounce ramp="coral" size={1.5} wide="92vw">Krillimited</PixelText></h1>
      <div class="intro panel">
        {notice && <p class="notice" role="alert" ref={reveal}>{notice}</p>}
        <p class="lede">Seven prompts, 25 seconds each. The fewer people who would think of your answer, the deeper you sink.</p>
        {invite && online}
        <button class={invite ? 'secondary' : 'primary'} onClick={() => onDive([])}>Dive solo</button>
        <div class="together">
          {!invite && online}
          <OneDevice onDive={onDive} />
        </div>
      </div>

      <section class="ladder panel" aria-label="What an answer is worth">
        <ul>
          {VALID_TIERS.map((t) => (
            <li key={t} class={`t-${t}`}>
              <Sprite of={icon[t]} size={0.5} />
              <span><strong>{TIERS[t].label}</strong> <em>{WORTH[t]}</em></span>
              <span class="ladder-m">{metres(TIERS[t].points * 10)} m</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
