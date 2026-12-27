const key = 'zero-rush-@VERSION@'
const files = /*LIST*/[]
const hosted=location.hostname.endsWith('.chatgpt.site')
async function prepare(){
  const cache=await caches.open(key)
  for(let i=0;i<files.length;i+=5){
    const chunk=files.slice(i,i+5)
    try{await cache.addAll(chunk)}catch{
      await new Promise(resolve=>setTimeout(resolve,700))
      await cache.addAll(chunk)
    }
  }
  await self.skipWaiting()
}
async function activate(){
  const names=await caches.keys()
  await Promise.all(names.filter(n=>n.startsWith('zero-rush-') && (hosted || n!==key)).map(n=>caches.delete(n)))
  if(hosted)await self.registration.unregister()
  else await self.clients.claim()
}
self.addEventListener('install',event=>event.waitUntil(hosted?self.skipWaiting():prepare()))
self.addEventListener('activate',event=>event.waitUntil(activate()))
self.addEventListener('fetch',event=>{
  const req=event.request
  if(hosted || req.method!=='GET' || new URL(req.url).origin!==location.origin) return
  const path=new URL(req.url).pathname
  if(req.mode==='navigate' && ![new URL('./',location.href).pathname,location.pathname.replace(/sw\.js$/,'index.html')].includes(path))return
  event.respondWith((async()=>{
    const cache=await caches.open(key)
    if(req.mode==='navigate'){
      try{return await fetch(req)}catch{
        return (await cache.match('./'))||Response.error()
      }
    }
    const resp=await cache.match(req,{ignoreSearch:true})
    if(!resp) return fetch(req)
    const range=req.headers.get('Range')
    if(!range) return resp
    const span=range.match(/^bytes=(\d+)-(\d*)$/)
    if(!span) return fetch(req)
    const b=await resp.arrayBuffer(), start=+span[1], end=Math.min(span[2]?+span[2]:b.byteLength-1,b.byteLength-1)
    if(start>end) return new Response(null,{status:416})
    return new Response(b.slice(start,end+1),{status:206,headers:{
      'Content-Range':`bytes ${start}-${end}/${b.byteLength}`,
      'Content-Length':String(end-start+1),
      'Content-Type':resp.headers.get('Content-Type')||'audio/mpeg',
      'Accept-Ranges':'bytes'
    }})
  })())
})
