import { icon } from "./icons"
export const hasSiteToolbar = location.hostname.endsWith(".chatgpt.site")
export const node = <T extends HTMLElement = HTMLElement>(id:string) => document.getElementById(id) as T
export const button = (label:string, action:string, css="secondary") =>
  '<button class="'+css+'" data-action="'+action+'">'+label+'</button>'
let timer = 0
export function toast(message: string) {
  const el = node("toast")
  el.textContent = message
  el.hidden = false
  clearTimeout(timer)
  timer = window.setTimeout(()=>{ el.hidden = true },2800)
}
export function panel(title:string, content:string, mode="", close="close", tools="") {
  node("modal").hidden = false
  const box = node("panel")
  box.className = mode
  box.innerHTML = '<div class="panelTitle"><h2><i class="slashes"></i>'+title+'</h2>'+tools+
    (close ? '<button aria-label="关闭" data-action="'+close+'">'+icon("close")+'</button>' : "")+'</div>'+content
  box.scrollTop = 0
}
export function dismiss() {
  node("modal").hidden = true
  node("panel").replaceChildren()
}
export function tabs(key: string, labels: (string|number)[], active: number) {
  return '<div class="tabs">'+labels.map((name,i)=>'<button data-action="'+key+'" data-value="'+i+'" aria-pressed="'+(active===i)+'">'+name+'</button>').join("")+'</div>'
}
