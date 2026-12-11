// Busca na internet primeiro; sem conexão, usa a última cópia guardada.
const CACHE = 'atelie-v1'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))

self.addEventListener('fetch', e => {
  const { request } = e
  // só arquivos do próprio app: dados do Supabase nunca ficam em cache
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  e.respondWith(
    fetch(request)
      .then(r => {
        if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(request, copia))) }
        return r
      })
      .catch(() => caches.match(request).then(r => r ?? Response.error())),
  )
})
