import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, writeFileSync, copyFileSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const source=join(root,'lib/zerorush'),site=join(root,'out/zero-rush')
const text=path=>readFileSync(join(source,path),'utf8')
const out=(file,data)=>writeFileSync(join(site,file),data)
const modules=new Map()
function include(file){
  if(modules.has(file))return
  if(file.endsWith('.json')){
    modules.set(file,'module.exports='+text(file))
    return
  }
  const js=ts.transpileModule(text(file+'.ts'),{compilerOptions:{
    target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true,removeComments:true
  }}).outputText
  modules.set(file,js.replace(/require\("([./][^"]+)"\)/g,(_,spec)=>{
    const name=join(dirname(file),spec)
    include(name)
    return 'require('+JSON.stringify(name)+')'
  }))
}
include('main')
const code='(()=>{const modules={'+[...modules].map(([k,js])=>JSON.stringify(k)+':(module,exports,require)=>{\n'+js+'\n}').join(',')+'},cache={};function load(id){if(!cache[id]){const m=cache[id]={exports:{}};modules[id](m,m.exports,load)}return cache[id].exports}load("main")})()'
const css=['base','lobby','dialogs','pad'].map(name=>text('ui/'+name+'.css')).join('\n')
const template=text('index.html').replace('/*skin*/',()=>css).replace('/*runtime*/',()=>code)
const icon='art/app.png'
const install='<link rel="icon" href="'+icon+'"><link rel="apple-touch-icon" href="'+icon+'"><link rel="manifest" href="app.webmanifest"><link rel="preload" href="art/key1.webp" as="image">'
mkdirSync(join(site,'art'),{recursive:true})
const files=readdirSync(join(source,'art')).filter(f=>/\.(webp|mp3|png)$/.test(f)).sort()
const embeds={}
for(const file of files){
  const src=join(source,'art',file)
  copyFileSync(src,join(site,'art',file))
  if(file.endsWith('.png'))continue
  embeds[file]='data:'+(file.endsWith('.webp')?'image/webp':'audio/mpeg')+';base64,'+readFileSync(src,'base64')
}
const online=template.replace('<!--install-->',install).replace('/*files*/','')
out('index.html',online)
out('app.webmanifest',JSON.stringify({
  name:'零点暴走 · ZERO RUSH',short_name:'零点暴走',display:'standalone',start_url:'./',orientation:'landscape',
  theme_color:'#080b23',background_color:'#080b23',icons:[{src:'art/launcher.png',sizes:'192x192',type:'image/png'},{src:icon,sizes:'512x512',type:'image/png'}]
}))
const list=['index.html','app.webmanifest',...files.map(f=>'art/'+f)]
const hash=createHash('sha256')
for(const name of list) hash.update(readFileSync(join(site,name)))
const rev=hash.update(text('sw.js')).digest('hex').slice(0,12)
out('sw.js',text('sw.js').replace('@VERSION@',rev).replace('/*LIST*/[]',JSON.stringify(['./',...list.slice(1)])))
out('_headers','/index.html\n  Cache-Control: no-cache\n/sw.js\n  Cache-Control: no-cache\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n')
writeFileSync(join(root,'html/zero-rush.html'),template.replace('<!--install-->','').replace('/*files*/',()=>'window.zrFiles='+JSON.stringify(embeds)))
const archive=join(root,'out/zero-rush.zip')
rmSync(archive,{force:true})
execFileSync('zip',['-q','-X',archive,...list,'sw.js','_headers'],{cwd:site})
console.log('ZERO RUSH',rev,modules.size,'modules,',files.length,'assets')
