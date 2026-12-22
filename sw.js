// Deixa o aplicativo abrir na hora, mesmo com sinal ruim. Guarda só o programa: nada da igreja nem de pessoas fica aqui.
const CACHE = 'programa-1'
const LIMIT = 200

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name)
  await self.clients.claim()
})()))

async function keep(key, response) {
  if (!response.ok || response.type !== 'basic') return
  const cache = await caches.open(CACHE)
  await cache.put(key, response)
  // Versões antigas vão saindo, para não encher o celular.
  const saved = await cache.keys()
  for (const old of saved.slice(0, Math.max(0, saved.length - LIMIT))) if (new URL(old.url).pathname !== '/') await cache.delete(old)
}
/** Primeiro a internet, para a versão ser sempre a mais nova; sem ela, a última que abriu. */
async function freshFirst(request, key, event) {
  try {
    const response = await fetch(request)
    event.waitUntil(keep(key, response.clone()))
    return response
  } catch (error) {
    const saved = await caches.match(key)
    if (saved) return saved
    throw error
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  // Dízimos, comprovantes e login passam direto: nunca são guardados no aparelho.
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api')) return
  if (request.mode === 'navigate') return event.respondWith(freshFirst(request, '/', event))
  // O nome destes arquivos muda quando o conteúdo muda: o guardado está sempre certo.
  if (url.pathname.startsWith('/assets/')) {
    return event.respondWith(caches.match(request).then((saved) => saved ?? fetch(request).then((response) => {
      event.waitUntil(keep(request, response.clone()))
      return response
    })))
  }
  event.respondWith(freshFirst(request, request, event))
})
