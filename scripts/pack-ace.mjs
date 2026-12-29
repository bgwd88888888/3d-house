// node scripts/pack-ace.mjs   (optional ESBUILD=/path/to/esbuild)
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const entry='<script src="./main.mjs" type="module"></script>'
const template=readFileSync(root+'lib/ace/index.html','utf8')
const args=['lib/ace/main.mjs','--bundle','--loader:.webp=dataurl','--charset=utf8','--target=es2020','--legal-comments=none']
const binary=process.env.ESBUILD
const script=execFileSync(binary||'npx',binary?args:['--yes','esbuild@0.28.1',...args],{
  cwd:root,encoding:'utf8',maxBuffer:24*1024**2,
})
if(!template.includes(entry) || !script.includes('data:image/webp;base64,')) throw new Error('Incomplete game bundle')
const html=template.replace(entry,()=>'<script>\n'+script.replace(/<\/script/gi,'<\\/script')+'</script>')
writeFileSync(root+'html/ace-bomber.html',html)
console.log('ACE BOMBER · html/ace-bomber.html · '+Buffer.byteLength(html)+' bytes')
