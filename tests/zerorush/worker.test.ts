import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const source=readFileSync('lib/zerorush/sw.js','utf8')
  .replace('@VERSION@','next')
  .replace('/*LIST*/[]','["./","art/menu.mp3"]')

function worker(host:string){
  const location=new URL('https://'+host+'/sw.js')
  const events:Record<string,(e:unknown)=>void>={}
  const files:string[]=[],removed:string[]=[]
  const state={unregistered:false,online:true}
  const cache={
    addAll:async(names:string[])=>files.push(...names),
    match:async(key:string|Request)=>key==='./'?new Response('cached'):new Response('abcdefgh',{headers:{'Content-Type':'audio/mpeg'}})
  }
  runInNewContext(source,{
    location,URL,Response,
    self:{
      addEventListener:(type:string,fn:(e:unknown)=>void)=>{events[type]=fn},
      skipWaiting:async()=>{},clients:{claim:async()=>{}},
      registration:{unregister:async()=>{state.unregistered=true}}
    },
    caches:{
      open:async()=>cache,
      keys:async()=>['zero-rush-last','zero-rush-next','unrelated'],
      delete:async(key:string)=>removed.push(key)
    },
    fetch:async()=>{if(!state.online)throw Error('offline');return new Response('live')}
  })
  function dispatch(type:string,path='/',range=''){
    let result:Promise<Response>|undefined
    const request={method:'GET',url:new URL(path,location).href,mode:range?'cors':'navigate',headers:new Headers({range})}
    const handle=(task:Promise<Response>)=>{result=task}
    events[type]({request,waitUntil:handle,respondWith:handle})
    return result
  }
  return {state,dispatch,removed,files}
}

test('私密站点不缓存入口，只清理本游戏留下的旧离线资源',async()=>{
  const {state,dispatch,removed,files}=worker('play.chatgpt.site')
  await dispatch('install');await dispatch('activate')
  assert.equal(files.length,0)
  assert.equal(state.unregistered,true)
  assert.deepEqual(removed,['zero-rush-last','zero-rush-next'])
  assert.equal(dispatch('fetch'),undefined)
})
test('独立托管优先获取新入口，断网使用缓存且不接管非游戏路由',async()=>{
  const {state,dispatch,removed,files}=worker('game.example')
  await dispatch('install');await dispatch('activate')
  assert.deepEqual(files,['./','art/menu.mp3'])
  assert.deepEqual(removed,['zero-rush-last'])
  assert.equal(await (await dispatch('fetch'))?.text(),'live')
  state.online=false
  assert.equal(await (await dispatch('fetch'))?.text(),'cached')
  assert.equal(await (await dispatch('fetch','/index.html'))?.text(),'cached')
  assert.equal(dispatch('fetch','/other'),undefined)
  assert.equal(dispatch('fetch','https://other.example/'),undefined)
})
test('支持手机音频分段读取和超界响应',async()=>{
  const {dispatch}=worker('game.example')
  const result=await dispatch('fetch','/art/menu.mp3','bytes=2-5')
  assert.equal(result?.status,206)
  assert.equal(result.headers.get('Content-Range'),'bytes 2-5/8')
  assert.equal(await result.text(),'cdef')
  assert.equal((await dispatch('fetch','/art/menu.mp3','bytes=54-'))?.status,416)
})
