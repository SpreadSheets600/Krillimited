import { useEffect, useRef, useState } from 'preact/hooks'
import { scene } from './scene.js'
import { sound } from './sound.js'
import { PixelText } from './Pixel.jsx'

const SECONDS = 25

export function Question({ prompt, player, seconds = SECONDS, onShow, onSubmit }) {
  const [left, setLeft] = useState(Math.ceil(seconds))
  const [answer, setAnswer] = useState('')
  const input = useRef(), done = useRef(false)

  function send(text) {
    if (done.current) return
    done.current = true
    onSubmit(text)
  }

  useEffect(() => {
    onShow()
    input.current.focus({ preventScroll: true })
    const end = performance.now() + seconds * 1000
    let last = 0
    const timer = setInterval(() => {
      const s = Math.max(0, (end - performance.now()) / 1000), n = Math.ceil(s)
      if (n !== last && n <= 5 && n > 0) { sound.play('alarm', n); scene.panic(true) }
      last = n
      setLeft(n)
      if (s === 0) send('')
    }, 100)
    return () => clearInterval(timer)
  }, [])

  return (
    <div class={`ask panel ${left <= 5 ? 'panic' : ''}`}>
      {player && <p class="who" style={{ '--c': player.color }}>{player.name}</p>}
      <h2 class="prompt" id="prompt">{prompt.q}</h2>
      <div class="air">
        <div class="cells" aria-hidden="true">{Array.from({ length: SECONDS }, (_, i) => <i key={i} class={i < left ? 'full' : ''} />)}</div>
        <span class="seconds" role="timer" aria-label={`${left} seconds left`} key={left <= 5 ? left : 'calm'}><PixelText ramp={left <= 5 ? 'red' : 'ice'} size={0.75}>{left}</PixelText></span>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (answer.trim()) send(answer.trim()) }}>
        <input ref={input} class="field answer" aria-labelledby="prompt" value={answer} maxLength={80} placeholder="Your answer" autoComplete="off" autoCapitalize="off" spellcheck={false} enterKeyHint="send" onInput={(e) => { setAnswer(e.currentTarget.value); scene.type(e.currentTarget.value) }} />
        <button class="primary" disabled={!answer.trim()}>Drop it</button>
      </form>
    </div>
  )
}
