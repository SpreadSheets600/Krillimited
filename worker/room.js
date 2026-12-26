import { DurableObject } from 'cloudflare:workers'
import { VALID_TIERS } from '../src/tiers.js'
import { judge } from '../src/judge.js'
import { judgeAnswer } from './llm.js'
import { answer, expire, join, judged, leave, newRoom, next, start, turnOf, view } from './rules.js'

const EMPTY_MS = 10 * 60_000 // how long a room outlives its last player
const MAX_MESSAGE = 60_000 // seven prompts with their answer lists are about 10 KB

// One online room. Sockets hibernate, so the state is saved after every change and reloaded on wake-up.
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
    ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get('room')) ?? null })
  }

  fetch() {
    if (this.ctx.getWebSockets().length >= 20) return new Response('Too many connections', { status: 429 })
    const { 0: client, 1: server } = new WebSocketPair()
    this.ctx.acceptWebSocket(server)
    return new Response(null, { status: 101, webSocket: client })
  }

  async webSocketMessage(ws, raw) {
    let m
    try { m = raw.length < MAX_MESSAGE && JSON.parse(raw) } catch { /* not ours */ }
    if (!m) return
    const id = ws.deserializeAttachment(), now = Date.now()
    if (!id) return m.type === 'join' && this.join(ws, m)
    if (!this.s) return
    if (m.type === 'start') start(this.s, id, m.prompts, now)
    else if (m.type === 'next') next(this.s, id, now)
    else if (m.type === 'answer' && answer(this.s, id, m.text)) { await this.publish(); return this.judge(id) }
    return this.publish()
  }

  join(ws, { id, name, create }) {
    if (typeof id !== 'string' || id.length < 16 || id.length > 64) return
    const refuse = (error) => { ws.send(JSON.stringify({ type: 'error', error })); ws.close(1000) }
    if (!create && !this.s) return refuse('There is no room with that code. Check it with whoever sent it.')
    if (create && !this.s?.players.some((p) => p.id === id)) {
      if (this.s?.players.some((p) => p.here)) return refuse('taken')
      this.s = newRoom()
    }
    const no = join(this.s, id, name)
    if (no) return refuse(no)
    ws.serializeAttachment(id)
    for (const old of this.ctx.getWebSockets()) if (old !== ws && old.deserializeAttachment() === id) old.close(4000, 'Replaced')
    return this.publish()
  }

  async webSocketClose(ws) {
    const id = ws.deserializeAttachment()
    if (!id || !this.s || this.ctx.getWebSockets().some((o) => o !== ws && o.readyState === WebSocket.OPEN && o.deserializeAttachment() === id)) return
    leave(this.s, id, Date.now())
    await this.publish()
  }
  webSocketError(ws) { return this.webSocketClose(ws) }

  async judge(id) {
    const s = this.s, turn = turnOf(s), text = s.players.find((p) => p.id === id).answer
    const result = await judge(s.prompts[s.round], text, async (prompt, given) => {
      const { success } = await this.env.LIMITER.limit({ key: `room ${this.ctx.id}` })
      if (!success) throw new Error('Too many answers')
      return Promise.race([
        judgeAnswer(this.env, prompt.q, Object.fromEntries(VALID_TIERS.map((t) => [t, prompt.a[t].slice(0, 5)])), given),
        new Promise((_, no) => setTimeout(no, 6000, new Error('Judge stalled'))),
      ])
    })
    judged(s, id, turn, result, Date.now())
    await this.publish()
  }

  async alarm() {
    if (!this.s) return
    if (!this.s.players.some((p) => p.here)) { this.s = null; return this.ctx.storage.deleteAll() }
    const late = expire(this.s, Date.now())
    await this.publish()
    await Promise.all(late.map((id) => this.judge(id)))
  }

  async publish() {
    if (!this.s) return
    const { s } = this, now = Date.now(), someone = s.players.some((p) => p.here)
    for (const ws of this.ctx.getWebSockets()) {
      const id = ws.deserializeAttachment()
      if (id) try { ws.send(JSON.stringify(view(s, id, now))) } catch { /* closing */ }
    }
    const { storage } = this.ctx
    await storage.put('room', s)
    if (!someone) await storage.setAlarm(now + EMPTY_MS)
    else if (s.deadline) await storage.setAlarm(Math.max(s.deadline, now))
    else await storage.deleteAlarm()
  }
}
