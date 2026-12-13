// Keeps the teleprompter working offline. Bump VERSION after each change.
const VERSION='tp-v12';
// The page is cached as './' only: grittech.io serves clean URLs, so './index.html' would come back as a redirect.
const FILES=['./','./voice.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png','./icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION&&k!=='tp-vendor').map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  // Network first for the page so updates show up, cache as fallback offline.
  if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request.url,{cache:'no-store'}).then(r=>{const c=r.clone();caches.open(VERSION).then(x=>x.put('./',c));return r;}).catch(()=>caches.match('./')));
    return;
  }
  // The speech engine is only fetched when voice follow is first turned on; keep a copy for offline use.
  if(new URL(e.request.url).pathname.includes('/vendor/')){
    e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{if(res.ok){const c=res.clone();caches.open('tp-vendor').then(x=>x.put(e.request,c));}return res;})));
    return;
  }
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
