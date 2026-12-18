import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const assets = readdirSync('dist', { recursive: true })
  .filter((path) =>
    /^(?:index\.html|assets[/\\].+\.(?:js|css)|fonts[/\\].+\.woff2|[^/\\]+\.svg)$/.test(path)
  )
  .map((path) => '/' + path.replaceAll('\\', '/'))
  .sort()
const hash = createHash('sha256')
for (const url of assets) hash.update(url).update(readFileSync(join('dist', url)))

function installWorker(name, paths) {
  self.addEventListener('install', (event) => {
    event.waitUntil(
      caches
        .open(name)
        .then((cache) => cache.addAll(paths.map((path) => new Request(path, { cache: 'reload' }))))
    )
  })
  self.addEventListener('activate', (event) => {
    event.waitUntil(
      (async () => {
        const keys = await caches.keys()
        await Promise.all(
          keys.filter((k) => k.startsWith('resep-kos-') && k !== name).map((k) => caches.delete(k))
        )
        await self.clients.claim()
      })()
    )
  })
  self.addEventListener('fetch', (event) => {
    const { request } = event
    const url = new URL(request.url)
    if (request.method !== 'GET' || url.origin !== self.location.origin) return
    const path = url.pathname === '/' ? '/index.html' : url.pathname
    if (!paths.includes(path)) return
    event.respondWith(
      (async () => {
        const cache = await caches.open(name)
        return (await cache.match(path)) ?? fetch(request)
      })()
    )
  })
}

const version = 'resep-kos-' + hash.update(String(installWorker)).digest('hex').slice(0, 16)
writeFileSync(
  'dist/sw.js',
  '(' + String(installWorker) + ')(' + JSON.stringify(version) + ',' + JSON.stringify(assets) + ')\n'
)
