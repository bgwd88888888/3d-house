import { meleeWeapon, meleeWeapons } from "../meleeCatalog"
import { armoryPanel } from "./armory"
import { button, tabs } from "./dom"

export function meleeTabs(active:number,quick=false) {
  return tabs(quick?"quickMelee":"melee",meleeWeapons.map(w=>quick ? w.short : w.short+'<span>'+w.style+'</span>'),active)
}

function attacks(id:number) {
  const {light,heavy}=meleeWeapon(id)
  const rows=[light,heavy].map(s=>'<b>'+s.label+'</b><span>'+s.damage+'</span><span>'+s.reach.toFixed(2)+' m</span>'+
    '<span>'+Math.round(1000*s.windup)+' ms</span><span>'+((s.windup+s.recovery).toFixed(2))+' s</span>').join("")
  return '<div class="attackData"><small>方式</small><small>伤害</small><small>距离</small><small>出手</small><small>间隔</small>'+rows+'</div>'
}

export function meleePanel(active:number,equipped:number,live:boolean,mode:number) {
  const w=meleeWeapon(active)
  const tip=mode===0 ? "按 3 或点切枪切到近战武器" : live ? "下次复活时更换" : "与常规战共用装备"
  armoryPanel(meleeTabs(active)+
    '<div class="gunstage" style="--halo:'+w.accent+'52"><canvas id="gun" aria-label="'+w.name+'"></canvas><small>拖动旋转</small></div>'+
    '<h3>'+w.name+'　·　'+w.style+'</h3><p>'+w.hint+'</p>'+attacks(active)+
    '<div class="actions"><p>'+tip+'</p>'+button(active===equipped?"已装备":"装备武器","equipMelee","primary")+'</div>',mode,true)
}
