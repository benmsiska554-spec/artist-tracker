/* Artist Tracker service worker: network-first, so a new index.html, manifest or icon
   is picked up as soon as you are online. The cache is only the offline fallback.
   Bump V to force every device to refresh its stored copy. */
const V="artist-tracker-v3";
const SHELL=["./","index.html","manifest.json","icon-192.png","icon-512.png","apple-touch-icon.png"];
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:"reload"})).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET")return;
  const u=new URL(r.url);
  if(u.origin!==location.origin)return;
  e.respondWith(
    fetch(r,{cache:"no-cache"}).then(res=>{
      if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}
      return res;
    }).catch(()=>caches.match(r).then(m=>m||caches.match("index.html")))
  );
});
/* Call / due alerts: open the app (and the right page) when the user taps a notification */
self.addEventListener("notificationclick",e=>{
  e.notification.close();
  const tag=e.notification.tag||"";
  const url=(e.notification.data&&e.notification.data.url)||"./";
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
    for(const c of list){
      if("focus" in c){
        c.postMessage({type:"notif-click",tag:tag});
        return c.focus();
      }
    }
    if(self.clients.openWindow)return self.clients.openWindow(url);
  }));
});
