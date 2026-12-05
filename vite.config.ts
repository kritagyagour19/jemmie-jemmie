import { Readable } from 'node:stream'
import { defineConfig, loadEnv } from 'vite'
import { handleStudio, studioConfig, type StudioResource } from './server/studio/handler.ts'

export default defineConfig(({ mode }) => {
  const config = studioConfig({ ...loadEnv(mode, process.cwd(), ''), ...process.env })
  return {
    plugins: [{
      name: 'local-brand-studio-api',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const url = new URL(req.url || '/', 'http://localhost')
          const match = /^\/api\/(brand|draft|share|studio-health)$/.exec(url.pathname)
          if (!match) return next()

          const headers = new Headers()
          for (const [name, value] of Object.entries(req.headers)) {
            for (const field of Array.isArray(value) ? value : value ? [value] : []) headers.append(name, field)
          }
          const method = req.method || 'GET'
          const options: RequestInit & { duplex?: 'half' } = { method, headers }
          if (method !== 'GET' && method !== 'HEAD') {
            options.body = Readable.toWeb(req) as ReadableStream<Uint8Array>
            options.duplex = 'half'
          }
          const result = await handleStudio(match[1] as StudioResource, new Request(url, options), config)
          res.writeHead(result.status, Object.fromEntries(result.headers))
          res.end(Buffer.from(await result.arrayBuffer()))
        })
      },
    }],
  }
})
