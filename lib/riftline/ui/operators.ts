import { teamNames } from "../catalog"
import { button, node, panel, tabs } from "./dom"

const pairs=[["夜巡","赤岩"],["雨燕","流火"],["磐石","沙隼"]]

export function rolePanel(role:number) {
  panel("作战角色",tabs("role",["突击 · 男","侦察 · 女","掩护 · 男"],role)+
    '<div class="cast"><canvas id="operators" aria-label="拖动旋转查看两队角色"></canvas>'+
    '<div id="callsigns"></div></div><div class="actions"><p>拖动旋转 · 按阵营切换外观，命中范围相同</p>'+
    button("看近景","focusRole")+button("已选用","equipRole","primary")+'</div>',"operators")
  labelRole(role,role,false)
}

export function labelRole(role:number,equipped:number,close:boolean) {
  const box=node("panel")
  box.querySelectorAll<HTMLElement>("[data-action=role]").forEach(el=>{
    el.setAttribute("aria-pressed",String(Number(el.dataset.value)===role))
  })
  node("callsigns").innerHTML=pairs[role].map((name,i)=>'<span>'+teamNames[i]+'<b>'+name+'</b></span>').join("")
  box.querySelector("[data-action=equipRole]")!.textContent=equipped===role?"已选用":"选用角色"
  box.querySelector("[data-action=focusRole]")!.textContent=close?"看全身":"看近景"
}
