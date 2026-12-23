// Newest version when online, last seen version when offline.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!='GET')return;e.respondWith((async()=>{const c=await caches.open('v1');try{const r=await fetch(e.request);if(r.ok||r.type=='opaque')c.put(e.request,r.clone());return r}catch(x){const r=await c.match(e.request);if(r)return r;throw x}})())});
