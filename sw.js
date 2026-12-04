const PFX="svenska-";
const CACHE=PFX+"20261204154858";
const AUD=PFX+"audio-1";
const ASSETS=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(ASSETS.map(a=>c.add(a)))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PFX)&&k!==CACHE&&k!==AUD).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request; if(r.method!=="GET")return;
  const u=new URL(r.url); if(u.origin!==self.location.origin)return;
  if(u.pathname.includes("/audio/")){e.respondWith(audio(r,u));return}
  const doc=r.mode==="navigate"||u.pathname.endsWith("/")||/\.html?$/.test(u.pathname);
  if(doc){e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(CACHE).then(k=>k.put(r,c)).catch(()=>{});return res}).catch(()=>caches.match(r).then(m=>m||caches.match("./index.html"))))}
  else{e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const c=res.clone();caches.open(CACHE).then(k=>k.put(r,c)).catch(()=>{});return res})))}
});
/* recordings: kept between app updates, and served in pieces when the player asks for a range */
async function audio(r,u){
  const c=await caches.open(AUD); let m=await c.match(u.pathname);
  if(!m){ try{ const res=await fetch(u.pathname); if(!res.ok)return res; await c.put(u.pathname,res.clone()); m=res }catch(e){ return new Response("",{status:504}) } }
  const range=r.headers.get("range"); if(!range)return m;
  const buf=await m.clone().arrayBuffer(), n=buf.byteLength, mm=/bytes=(\d*)-(\d*)/.exec(range)||[];
  let a=mm[1]?parseInt(mm[1]):0, b=mm[2]?parseInt(mm[2]):n-1; if(b>=n)b=n-1;
  return new Response(buf.slice(a,b+1),{status:206,headers:{"Content-Type":"audio/mpeg","Content-Range":"bytes "+a+"-"+b+"/"+n,"Content-Length":String(b-a+1),"Accept-Ranges":"bytes"}});
}