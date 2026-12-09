// INVENTÁRIO PÉ DE LINHA — service worker
// Com internet: sempre busca o app novo (sem cópia velha). Sem internet: abre a última versão guardada.
const PREFIXO='invpdl-';
const CACHE=PREFIXO+'v2';
const BASE=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png'];
const CDNS=['cdnjs.cloudflare.com','cdn.jsdelivr.net','www.gstatic.com','fonts.googleapis.com','fonts.gstatic.com'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(BASE.map(u=>fetch(u,{cache:'no-store'}).then(r=>r.ok&&c.put(u,r)).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  // apaga só as cópias antigas DESTE app (não mexe no Controle de Contagem)
  const meus=k=>k.startsWith(PREFIXO)||k==='invpro-v1'||k==='invpro-v2';
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>meus(k)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin===location.origin){
    e.respondWith(fetch(req,{cache:'no-store'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp));}return r;})
      .catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))));
    return;
  }
  if(CDNS.includes(url.hostname)){
    e.respondWith(caches.match(req).then(hit=>{
      const net=fetch(req).then(r=>{if(r.ok||r.type==='opaque'){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp));}return r;}).catch(()=>hit);
      return hit||net;
    }));
  }
});
