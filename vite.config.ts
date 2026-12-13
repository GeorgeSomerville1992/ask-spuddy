import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import type { IncomingMessage } from 'node:http'
import { defineConfig, loadEnv, type Plugin } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Lets the dev server's copy of /api/ask read ANTHROPIC_API_KEY from .env.local.
  Object.assign(process.env, loadEnv(mode, process.cwd(), 'ANTHROPIC_'))

  return {
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    plugins: [react(), babel({ presets: [reactCompilerPreset()] }), askSpuddyApi()],
  }
})

/**
 * Runs the Vercel Function in api/ask.ts inside the Vite dev server, so `npm run dev`
 * serves the whole app without the Vercel CLI. Vercel itself never uses this.
 */
function askSpuddyApi(): Plugin {
  return {
    name: 'ask-spuddy-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/ask', async (req, res, next) => {
        try {
          const { default: api } = await server.ssrLoadModule('/api/ask.ts')
          const abort = new AbortController()
          res.on('close', () => {
            if (!res.writableEnded) abort.abort()
          })

          const response: Response = await api.fetch(await toRequest(req, abort.signal))
          res.statusCode = response.status
          response.headers.forEach((value, key) => res.setHeader(key, value))
          res.flushHeaders()

          if (response.body) {
            const reader = response.body.getReader()
            abort.signal.addEventListener('abort', () => void reader.cancel())
            for (;;) {
              const { value, done } = await reader.read()
              if (done) break
              res.write(value)
            }
          }
          res.end()
        } catch (error) {
          next(error)
        }
      })
    },
  }
}

async function toRequest(req: IncomingMessage, signal: AbortSignal): Promise<Request> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)

  const headers = new Headers()
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(key, value)
  }

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
  return new Request('http://localhost/api/ask', {
    method: req.method,
    headers,
    body: hasBody ? Buffer.concat(chunks) : undefined,
    signal,
  })
}
