import { heroes } from '../catalog'
import { duel, type Action, type World } from '../combat/model'
import { awakened, costFree } from '../combat/moves'
import { icon, type Icon } from './symbols'
import { image,moveIcon,symbol } from './parts'

const glyphs:Record<string,[Icon,string,string]>={
  normal:['attack','J','普攻'],jump:['jump','K','跳跃'],dash:['dash','L','闪避'],guard:['guard','H','防御']
}
const attacks:Action[]=['s1','s2','s3','s4','ult']
function commandButtons(k:number){
  const actions:Action[]=['guard','jump','dash','normal']
  return `${attacks.map((key,i)=>`<button class="key ${key}" data-input="${key}" aria-label="${heroes[k].moves[i+1]}">${moveIcon(k,i)}<i class="cool"></i><b></b><kbd>${['U','I','O','P','空格'][i]}</kbd></button>`).join('')}
  ${actions.map(key=>`<button class="key ${key}" data-input="${key}" aria-label="${glyphs[key][2]}">${icon(glyphs[key][0])}<kbd>${glyphs[key][1]}</kbd><b></b></button>`).join('')}`
}
export function gamePad(el:HTMLElement,w:World){
  el.innerHTML=`${symbol('pause','暂停','pause')}
   <div class="stick"><i></i><div></div></div>
   ${duel(w)?'':`<div class="swap">${heroes.map((h,i)=>`<button data-change="${i}" aria-label="切换${h.name}"><img src="${image('face'+i)}" alt=""><kbd>${i+1}</kbd></button>`).join('')}</div>`}
   <div class="cluster">${commandButtons(w.player.kind)}</div>`
  const buttons=Array.from(el.querySelectorAll<HTMLButtonElement>('.key'))
  const icons=buttons.slice(0,5).map(b=>b.querySelector<HTMLElement>('.ability')!)
  const masks=buttons.slice(0,5).map(b=>b.querySelector<HTMLElement>('.cool')!)
  const nums=buttons.map(b=>b.querySelector('b')!)
  const changes=Array.from(el.querySelectorAll<HTMLElement>('[data-change]'))
  let last=-1
  return ()=>{
    const p=w.player,k=p.kind
    if(last!==k){
      icons.forEach((it,i)=>{
        it.style.backgroundPositionY=k*100/3+'%'
        buttons[i].setAttribute('aria-label',heroes[k].moves[i+1])
      })
      changes.forEach((b,i)=>b.classList.toggle('selected',i===k))
      el.style.setProperty('--tint',heroes[k].color)
      last=k
    }
    for(let i=0;i<5;i++){
      const cd=i===4?(!awakened(w,p)?Math.ceil(100-p.meter[k]):0):costFree(w,p)?0:p.cooldown[k][i+1]
      const value=cd>0?i===4?Math.floor(p.meter[k])+'%':cd.toFixed(1):''
      if(nums[i].textContent!==value){
        nums[i].textContent=value
        masks[i].style.opacity=cd>0?'1':'0'
      }
      if(i===4) buttons[i].classList.toggle('charged',!cd)
    }
    const count=String(Math.floor(p.dashes+.001))
    if(nums[7].textContent!==count) nums[7].textContent=count
  }
}
