import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'vite'

test('adapter Vite memakai batas dan hasil yang sama dengan handler produksi', async (t) => {
  const server = await createServer({
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: 'error'
  })
  t.after(() => server.close())
  await server.listen()
  const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/api/chef'
  const post = (body) =>
    fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body)
    })
  assert.equal((await (await fetch(url)).json()).status, 'ok')
  assert.equal((await fetch(url, { method: 'DELETE' })).status, 405)
  assert.equal((await post({ prompt: '字'.repeat(5500) })).status, 413)
  assert.equal((await post({ mode: 'gacha', budget: -1 })).status, 400)
  const response = await post({ mode: 'gacha', budget: 5000, region: 'jogja_solo' })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const data = await response.json()
  assert.equal(data.optionA, null)
  assert.equal(data.optionB, null)
  const result = await (await post({ prompt: 'Rp5.000, punya 1 telur', allowAI: false })).json()
  assert.match(result.reply, /Rp4\.000/)
})
