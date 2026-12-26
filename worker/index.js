import { judgeAnswer, writePrompts } from './llm.js'
import { CODE } from './rules.js'

export { Room } from './room.js'

const routes = {
  async '/api/judge'({ prompt, answer, scale }, env) {
    if (typeof prompt !== 'string' || typeof answer !== 'string' || !answer.trim() || prompt.length > 120 || answer.length > 80) return null
    return judgeAnswer(env, prompt, scale, answer)
  },
  '/api/prompts': async ({ avoid }, env) => ({ prompts: await writePrompts(env, avoid) }),
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url)
    const code = pathname.startsWith('/api/room/') && pathname.slice(10)
    const joining = CODE.test(code) && req.headers.get('upgrade') === 'websocket'
    if (!joining && !(routes[pathname] && req.method === 'POST')) return new Response('Not found', { status: 404 })

    const { success } = await env.LIMITER.limit({ key: req.headers.get('cf-connecting-ip') ?? 'local' })
    if (!success) return Response.json({ error: 'Too many requests' }, { status: 429 })
    if (joining) return env.ROOM.get(env.ROOM.idFromName(code)).fetch(req)

    const input = await req.json().catch(() => null)
    try {
      const out = input && (await routes[pathname](input, env))
      return out ? Response.json(out) : Response.json({ error: 'Bad request' }, { status: 400 })
    } catch (e) {
      console.error(e)
      return Response.json({ error: 'Judge unavailable' }, { status: 503 })
    }
  },
}
