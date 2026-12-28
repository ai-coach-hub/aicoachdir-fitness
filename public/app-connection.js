// Only public shell files. No API, HTML from member routes, or credentials enter Cache Storage.
const cacheName="saved-shell-v2";
const shell="/saved-tools.html", script="/saved-tools-v1.js";
self.addEventListener("install",e=>e.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll([shell,script].map(path=>new Request(path,{cache:"reload",credentials:"omit"})));
  await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  await self.clients.claim();
  await caches.delete("saved-shell-v1");
})()));
const pages = new Set(["/","/dashboard","/fitness/chat","/life","/career","/progress","/reminders","/budget/tracker","/budget/coach","/budgeting/launch","/manage-subscription"]);
self.addEventListener("fetch",event=>{
  const r=event.request,url=new URL(r.url);
  if (url.origin!==self.location.origin || r.method!=="GET")return;
  const cached=async path=>(await caches.open(cacheName)).match(path);
  if(url.pathname===script || (url.pathname===shell && r.mode==="navigate")){
    event.respondWith(cached(url.pathname).then(res=>res||fetch(r)));return;
  }
  if(r.mode!=="navigate" || !pages.has(url.pathname))return;
  event.respondWith(fetch(r).catch(async()=>await cached(shell)||Response.error()));
});