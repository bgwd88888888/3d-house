import { clean, type Assists } from './catalog'
export type Prefs = {
  sound:boolean, music:boolean, shake:number, pace:number, detail:boolean, touch:boolean, haptic:boolean,
  hero:number, rival:number, difficulty:number, bestOf:number, stage:number, density:number,
  versus:Assists, arcade:Assists, beaten:number, combo:number, victories:number, duels:number, endless:number
}
export const preferenceDefaults=():Prefs=>({
  sound:true,music:true,shake:.65,pace:1,detail:true,touch:false,haptic:false,
  hero:1,rival:0,difficulty:1,bestOf:3,stage:0,density:1,
  versus:clean(),arcade:clean(),beaten:0,combo:0,victories:0,duels:0,endless:0
})
const store='zero-rush.v1'
function validated<T extends object>(defaults:T,raw:Record<string,unknown>) {
  for(const k in defaults){
    const value=raw[k],fallback=defaults[k]
    if(typeof value===typeof fallback && (typeof value==='boolean' || typeof value==='number' && Number.isFinite(value))) defaults[k]=value as T[typeof k]
  }
  return defaults
}
export function restore():Prefs{
  const p=preferenceDefaults()
  try {
    const raw=JSON.parse(localStorage.getItem(store)||'{}')
    validated(p,raw)
    validated(p.versus,raw.versus||{})
    validated(p.arcade,raw.arcade||{})
    if(![0,1,2,3].includes(p.hero)) p.hero=1
    if(![0,1,2,3].includes(p.rival)) p.rival=0
    if(![0,1,2,3,4].includes(p.difficulty)) p.difficulty=1
    if(![1,3].includes(p.bestOf)) p.bestOf=3
    if(![1,2,3].includes(p.density)) p.density=1
    if(![.75,1,1.25,1.5].includes(p.pace)) p.pace=1
    if(!Number.isInteger(p.stage)||p.stage<0||p.stage>7) p.stage=0
    for(const a of [p.versus,p.arcade]) if(![1,1.5,2].includes(a.speed)) a.speed=1
  }catch{return preferenceDefaults()}
  return p
}
export function save(p:Prefs){
  try{localStorage.setItem(store,JSON.stringify(p))}catch{}
}
