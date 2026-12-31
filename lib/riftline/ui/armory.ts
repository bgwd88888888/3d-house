import { secondary, type Setup, weapons } from "../catalog"
import { meleeWeapon } from "../meleeCatalog"
import { finishes, finishProgress } from "../progress"
import type { Career } from "../storage"
import { button, panel, tabs } from "./dom"

function coatings(skin:number, record:Career) {
  return '<div class="coatings">'+finishes.map((f,i)=>{
    const locked=!finishProgress(i,record).unlocked
    return '<button data-action="skin" data-value="'+i+'" aria-pressed="'+(skin===i)+'" style="--chip:'+f.swatch+'">'+
      '<i></i>'+f.name+(locked?'<b aria-label="尚未解锁"></b>':"")+'</button>'
  }).join("")+'</div>'
}

export function armoryPanel(content:string,mode:number,melee=false) {
  const groups=mode===0 ? tabs("weaponGroup",["主武器","近战武器"],Number(melee)) : ""
  panel(mode===2?"近战武器":"军械库",content,melee?"armory meleeArmory":"armory","close",groups)
}

export function gunPanel(s: Setup, active:number, live:boolean, skin:number, record:Career) {
  const w = weapons[active]
  const stats = [["单发伤害",w.damage+(w.pellets>1?" × "+w.pellets:""),Math.min(100,w.damage*w.pellets)],
    ["每分钟射速",Math.round(60/w.delay),6/w.delay],["弹匣容量",w.cap,w.cap*2.4],["换弹时间",w.reload+" s",100-w.reload*22]]
  const {unlocked,title,current,goal}=finishProgress(skin,record)
  const tip=live ? "下次复活时更换主武器，回大厅可更换涂装" :
    unlocked ? (s.mode ? "武器选择在常规战生效，涂装也适用于狙击战" : "随身装备　P-12　 /　 "+meleeWeapon(s.melee).name+"　 /　 破片手雷 ×1") : "涂装预览　·　"+title+"　"+current+" / "+goal
  const equip=unlocked ? button(s.gun===active && s.skin===skin?"已装备":"装备武器","equip","primary") :
    '<button class="secondary" disabled>尚未解锁</button>'
  armoryPanel(tabs("weapon",weapons.slice(0,secondary).map(g=>g.name+'<span>'+g.title+'</span>'),active)+
    '<div class="gunstage" data-gun="'+active+'"><canvas id="gun"></canvas><small>拖动旋转</small></div>'+
    (live?"":coatings(skin,record))+'<h3>'+w.name+' &nbsp; '+w.title+' · '+w.type+'</h3><p>'+w.desc+'</p><div class="bars">'+
    stats.map(([k,v,n])=>'<div>'+k+'<b>'+v+'</b><span style="--fill:'+n+'%"></span></div>').join("")+
    '</div><div class="actions"><p>'+tip+'</p>'+equip+'</div>',s.mode)
}
