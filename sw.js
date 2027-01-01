const key="krajina-photo-3",files=['./','index.html','title.svg','lion.webp','boards.webp','Jost_400Regular.ttf','scan.js','scan.css','worker.js','capture.js','depth.js','rules.js','vision.js','patterns.js','cards.js']
self.addEventListener('install',e=>e.waitUntil((async()=>{let c=await caches.open(key);await c.addAll(files.map(f=>new Request(f,{cache:'reload'})));await self.skipWaiting()})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('krajina-photo-')&&k!==key)await caches.delete(k);await self.clients.claim()})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!files.some(f=>new URL(f,self.registration.scope).href===e.request.url))return
 e.respondWith(fetch(e.request).then(r=>r.ok?r:Promise.reject()).catch(async()=>await (await caches.open(key)).match(e.request)||Response.error()))
})
