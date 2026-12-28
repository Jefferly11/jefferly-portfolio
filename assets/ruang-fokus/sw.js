const version='ruang-fokus-v4'
const assets=['./','index.html','app.js','panels.js','scene.js','style.css','manifest.webmanifest','192.png','512.png','desk.webp','Inter.woff2']
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('ruang-fokus-v')&&key!==version)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin){
    e.respondWith(caches.open(version).then(async c=>(await c.match(e.request))||fetch(e.request)))
  }
})
