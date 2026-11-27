const CACHE='drone-solo-v1.0.3';
const FILES=['./','index.html','style.css','app.js','model.js','worker.js','manifest.webmanifest','../logo.svg','../icons/icon-192.png','../icons/icon-512.png','../icons/apple-touch-icon.png','../icons/favicon.png','../landmarks.js','../rules.js','../data.js','../levels.js','../difficulty.js','../generator.js','../terrain-art.js','../raportit_01-24.json'];
const urls=new Set(FILES.map(file=>new URL(file,self.registration.scope).pathname));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('drone-solo-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin||!urls.has(url.pathname))return;
 event.respondWith(caches.open(CACHE).then(cache=>cache.match(event.request,{ignoreSearch:true})).then(hit=>hit||fetch(event.request)));
});
