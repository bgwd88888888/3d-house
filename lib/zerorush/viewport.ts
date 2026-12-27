import type { Prefs } from './storage'

export const hostedOnSites=()=>location.hostname.endsWith('.chatgpt.site')
export type Display = {touch:boolean, left:number, right:number, top:number}
export function layout(root:HTMLElement,canvas:HTMLCanvasElement,p:Prefs){
  const w=window.innerWidth,h=window.innerHeight,rotate=h>w
  const width=rotate?h:w, height=rotate?w:h
  const style=root.style
  style.width=width+'px';style.height=height+'px'
  root.classList.toggle('rotated',rotate)
  root.classList.toggle('touch',p.touch || navigator.maxTouchPoints>0 || matchMedia('(pointer:coarse)').matches)
  const map=rotate?['top','right','bottom','left']:['left','top','right','bottom']
  const sides=['left','top','right','bottom']
  sides.forEach((side,i)=>style.setProperty('--'+side,'env(safe-area-inset-'+map[i]+', 0px)'))
  const css=getComputedStyle(root)
  const [left,top,insetRight,bottom]=sides.map(side=>parseFloat(css.getPropertyValue('--'+side))||0)
  // The Sites owner toolbar occupies the physical bottom-right corner, even when the game is rotated.
  const hosted=hostedOnSites() && !document.fullscreenElement
  const dock=hosted && !rotate?65:0
  const right=insetRight+(hosted && rotate?65:0)
  style.setProperty('--right',right+'px')
  style.setProperty('--dock',dock+'px')
  const playable=width-left-right
  const scale=Math.min(playable/1150,height/640,(height-top-bottom)/594)
  style.fontSize=scale+'px'
  const sheetPad=playable/2-354*scale<190?dock:0
  style.setProperty('--sheet-offset',sheetPad+'px')
  style.setProperty('--sheet-size',Math.min(scale,(height-sheetPad)/640)+'px')
  root.classList.toggle('tight',playable/scale<1200)
  root.classList.toggle('compact',playable/scale<1280)
  const ratio=Math.min(window.devicePixelRatio||1, (p.detail?2100:1300)/width, (p.detail?1160:720)/height)
  canvas.width=Math.round(width*ratio)
  canvas.height=Math.round(height*ratio)
  return {touch:root.classList.contains('touch'),left:left*1280/width,right:right*1280/width,top:top*640/height}
}
export async function fullscreen(notify:(msg:string)=>void){
  try {
    if(document.fullscreenElement) {await document.exitFullscreen();return}
    const screen=document.getElementById('arcade')!
    if(!screen.requestFullscreen){
      notify('请横握手机，或从浏览器菜单添加到主屏幕')
      return
    }
    await screen.requestFullscreen()
    const screenMode=window.screen.orientation as ScreenOrientation & {lock?:(mode:string)=>Promise<void>}
    await screenMode?.lock?.('landscape').catch(()=>{})
  }catch{
    notify('当前浏览器未开启全屏，可横握手机游玩')
  }
}
