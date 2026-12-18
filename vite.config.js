import { Readable } from 'node:stream'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { GET } from './api/chef.js'
import { createHandler } from './server/chef.js'

function chefApi(env) {
  const handle = createHandler(env)
  const register = ({ middlewares }) => {
    middlewares.use('/api/chef', async (req, res) => {
      const abort = new AbortController()
      res.on('close', () => abort.abort())
      try {
        if (!['GET', 'POST'].includes(req.method)) {
          res.writeHead(405, { Allow: 'GET, POST' }).end()
          return
        }
        const headers = new Headers()
        for (const name of ['content-type', 'content-length', 'sec-fetch-site']) {
          if (req.headers[name]) headers.set(name, req.headers[name])
        }
        const response =
          req.method === 'GET'
            ? GET()
            : await handle(
                new Request('http://localhost/api/chef', {
                  method: 'POST',
                  headers,
                  body: Readable.toWeb(req),
                  duplex: 'half',
                  signal: abort.signal
                }),
                req.socket.remoteAddress
              )
        req.resume()
        res.writeHead(response.status, Object.fromEntries(response.headers))
        res.end(await response.text())
      } catch {
        if (!res.headersSent)
          res.writeHead(500, { 'cache-control': 'no-store', 'content-type': 'application/json' })
        res.end(JSON.stringify({ ok: false, reason: 'unavailable' }))
      }
    })
  }
  return { name: 'chef-api', configureServer: register, configurePreviewServer: register }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), chefApi(loadEnv(mode, process.cwd(), 'GEMINI_'))]
}))
