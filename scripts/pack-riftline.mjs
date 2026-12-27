// Run from this repository with node scripts/pack-riftline.mjs
import { execFileSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../",import.meta.url))
const work = mkdtempSync(join(tmpdir(),"riftline-build-"))
const site = join(work,"site")
const read = f => readFileSync(join(root,f),"utf8")
const write = (f,content) => writeFileSync(join(site,f),content)
const pack = join(work,"riftline.zip")
const inline = script => "<script>"+script.replace(/<\/script/gi,"<\\/script")+"</script>"
const mime = { webp:"image/webp",svg:"image/svg+xml",mp3:"audio/mpeg" }
try {
  mkdirSync(site)
  const files = {}
  for (const name of readdirSync(join(root,"public/games/riftline"))) {
    const type=mime[name.split(".").pop()]
    if (!type || name.startsWith(".")) continue
    const data=readFileSync(join(root,"public/games/riftline",name))
    files[name]="data:"+type+";base64,"+data.toString("base64")
    write(name,data)
  }
  const bundle=["lib/riftline/main.ts","--bundle","--target=es2020","--minify","--legal-comments=none","--outfile="+join(site,"game.js")]
  const esbuild=process.env.ESBUILD
  execFileSync(esbuild || "npx",esbuild ? bundle : ["--yes","esbuild@0.28.1",...bundle],{cwd:root,stdio:"inherit"})
  const peerPath="node_modules/peerjs/"
  const installed=existsSync(join(root,peerPath,"package.json")) && JSON.parse(read(peerPath+"package.json")).version==="1.5.5"
  const archive=installed ? "" : execFileSync("npm",["pack","--ignore-scripts","--prefer-offline","--silent","peerjs@1.5.5"],{cwd:work,encoding:"utf8"}).trim()
  const extract=file=>installed ? read(peerPath+file) : execFileSync("tar",["-xOzf",archive,"package/"+file],{cwd:work,encoding:"utf8"})
  const peer=extract("dist/peerjs.min.js").replace(/\/\/# sourceMappingURL=.*$/m,"")
  const license=read("node_modules/three/LICENSE")+"\n"+extract("LICENSE")+
    "\nConcrete033 and PavingStones070 by ambientCG (CC0). Tree foliage based on Poly Haven island-tree-01 (CC0).\n"
  const html=read("lib/riftline/ui/index.html")
  const css=["style","panels","mobile"].map(name=>read("lib/riftline/ui/"+name+".css")).join("\n")
  write("index.html",html)
  write("peer.js",peer)
  write("style.css",css)
  write("licenses.txt",license)
  const game=readFileSync(join(site,"game.js"),"utf8")
  const offline=html.replaceAll("./mark.svg",files["mark.svg"])
    .replace('<link rel="stylesheet" href="./style.css">',()=>"<style>"+css+"</style>")
    .replace('<script src="./peer.js"></script>',()=>inline(peer))
    .replace('<script src="./game.js"></script>',()=>"<!--"+license+"-->"+inline("const RIFT_FILES="+JSON.stringify(files)+";\n"+game))
  if (offline.includes('<script src=') || !files["cover.webp"]) throw new Error("Incomplete build")
  execFileSync("zip",["-qXr",pack,"."],{cwd:site})
  execFileSync("unzip",["-tq",pack],{stdio:"inherit"})
  for (const dir of ["out","html"]) mkdirSync(join(root,dir),{recursive:true})
  cpSync(pack,join(root,"out/riftline.zip"))
  writeFileSync(join(root,"html/riftline.html"),offline)
  console.log("Ready: out/riftline.zip and html/riftline.html")
} finally {
  rmSync(work,{force:true,recursive:true})
}
