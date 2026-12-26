// The browser's side of an online room: one WebSocket that finds its way back after a dropped connection.
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'
const newCode = () => Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('')
export const cleanCode = (text) => text.toUpperCase().replace(new RegExp(`[^${LETTERS}]`, 'g'), '').slice(0, 4)

const KEY = 'krill.room' // { code, id, name }, so a refresh returns you to your seat
export const savedRoom = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) } catch { return null } }
function save(room) {
  try { room ? sessionStorage.setItem(KEY, JSON.stringify(room)) : sessionStorage.removeItem(KEY) } catch { /* private mode */ }
  history.replaceState(null, '', room ? `/?room=${room.code}` : '/')
}
export const invited = () => cleanCode(new URLSearchParams(location.search).get('room') ?? '')

// Without a code, makes a new room. onState(view) runs on every change, onEnd(reason) once if the room refuses us.
export function connect({ code, name, id = crypto.randomUUID(), onState, onDown, onEnd }) {
  let create = !code, ws, tries = 0, over = false, seated = false, watch, heard
  code ||= newCode()

  function open() {
    ws = new WebSocket(`${location.origin.replace('http', 'ws')}/api/room/${code}`)
    // Phones lose signal without closing the socket, so silence counts as a lost connection too.
    heard = false
    watch = setInterval(() => {
      if (!heard) return lost()
      heard = false
      if (ws.readyState === WebSocket.OPEN) ws.send('ping')
    }, 8000)
    ws.onopen = () => { heard = true; ws.send(JSON.stringify({ type: 'join', id, name, create })) }
    ws.onmessage = ({ data }) => {
      heard = true
      if (over || data === 'pong') return
      const m = JSON.parse(data)
      if (m.type === 'error') {
        if (m.error === 'taken') { code = newCode(); return } // closing: the retry uses the new code
        return end(m.error)
      }
      if (!seated) save({ code, id, name })
      seated = true
      create = false
      tries = 0
      onState(m, code)
    }
    ws.onclose = lost
  }
  function lost(e) {
    clearInterval(watch)
    ws.onclose = ws.onmessage = ws.onopen = null
    ws.close()
    if (over) return
    if (e?.code === 4000) return end('You joined this room again in another tab.')
    if (++tries > 8) return end('Lost the connection to the room. Check your internet and join again.')
    onDown()
    setTimeout(() => { if (!over) open() }, Math.min(5000, 300 * 2 ** tries))
  }
  function end(reason) {
    api.close()
    onEnd(reason)
  }
  const api = {
    send: (m) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)) },
    close() { over = true; clearInterval(watch); save(null); ws.close() },
  }
  open()
  return api
}
