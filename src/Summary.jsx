import { TIERS } from './tiers.js'
import { PLACES, metres } from './places.js'
import { PixelText, Sprite, icon } from './Pixel.jsx'
import { Copy } from './Room.jsx'
import { total } from './App.jsx'

const emoji = (player) => player.results.map((r) => TIERS[r.tier].emoji).join('')

function shareText(players) {
  const [top] = players
  const lines = players.length > 1
    ? players.map((p, i) => `${i + 1}. ${p.name} ${metres(total(p) * 10)} m ${emoji(p)}`)
    : [`${metres(total(top) * 10)} m deep, ${total(top)}/700`, emoji(top)]
  return ['Krillimited', ...lines, location.origin].join('\n')
}

// In a room, `children` replaces the button that starts the next dive.
export function Summary({ players: unsorted, record, onAgain, onHome, homeLabel, children }) {
  const players = [...unsorted].sort((a, b) => total(b) - total(a))
  const party = players.length > 1
  const [top] = players
  const depth = total(top) * 10
  const tied = party && total(players[1]) === total(top)
  const landmark = PLACES.findLast(([m]) => m <= depth)
  const all = players.flatMap((p) => p.results.map((r) => ({ ...r, by: p.name })))
  const best = all.reduce((a, b) => (b.points > a.points ? b : a))
  const trap = all.find((r) => r.tier === 'too_clever')
  const by = (r) => (party ? `, ${r.by}` : '')

  return (
    <>
      <div class="result panel">
        {party && <h2 class="winner" style={{ '--c': top.color }}>{tied ? 'A tie at the bottom' : `${top.name} went deepest`}</h2>}
        <p class="final"><PixelText bounce ramp="gold" size={1.5} wide="78vw">{`${metres(depth)} m`}</PixelText></p>
        <p class="lede">
          {record && <strong class="new-best">A new personal best. </strong>}
          {party ? '' : `${total(top)} of 700 points. The bottom is at 7,000 m. `}
          {landmark ? `${party ? 'That is as deep as' : 'You reached'}: ${landmark[1]} (${metres(landmark[0])} m).` : `${party ? 'Nobody' : 'You never'} left the surface.`}
        </p>
        <dl class="notes">
          <div class={`t-${best.tier}`}>
            <dt>Best pull</dt>
            <dd>{best.points ? <>{best.answer}<small>{TIERS[best.tier].label}{by(best)}</small></> : 'Nothing landed this time'}</dd>
          </div>
          <div class="t-too_clever">
            <dt>Biggest “too clever” trap</dt>
            <dd>{trap ? <>{trap.answer}<small>{trap.q}{by(trap)}</small></> : 'None. You never took the bait'}</dd>
          </div>
        </dl>
        <div class="actions">
          {children ?? <button class="primary" onClick={onAgain}>Dive again</button>}
          <Copy text={shareText(players)} label="Copy result" />
          <button class="quiet" onClick={onHome}>{homeLabel ?? (party ? 'Change players' : 'Back to start')}</button>
        </div>
      </div>

      {party ? (
        <ol class="standings final-standings panel">
          {players.map((p) => (
            <li key={p.name} style={{ '--c': p.color }}>
              <span class="diver-name">{p.name}</span>
              <span class="beads">{p.results.map((r, j) => <span key={j} title={`${r.answer || 'No answer'}: ${TIERS[r.tier].label}`}><Sprite of={icon[r.tier]} size={0.4} /></span>)}</span>
              <span class="row-total">{metres(total(p) * 10)} m</span>
            </li>
          ))}
        </ol>
      ) : (
        <ol class="log panel" aria-label="Your dive">
          {top.results.map((r, i) => (
            <li key={i} class={`t-${r.tier}`} >
              <Sprite of={icon[r.tier]} size={0.5} />
              <span class="log-answer">{r.answer || 'No answer'}<small>{r.q}</small></span>
              <span class="log-gain">{r.depth ? `+${metres(r.depth)} m` : '0 m'}<small>{TIERS[r.tier].label}</small></span>
            </li>
          ))}
        </ol>
      )}
    </>
  )
}
