import { neutral, type Action, type Controls } from '../combat/model'

const keys:Record<string,Action>={
  KeyJ:'normal',KeyH:'guard',KeyL:'dash',KeyK:'jump',
  KeyU:'s1',KeyI:'s2',KeyO:'s3',KeyP:'s4',Space:'ult'
}

export class Input {
  private pressed = new Set<string>()
  private pointers = new Map<number,{element:HTMLElement, action:string}>()
  private stickId=-1
  private vector=[0,0]
  private tap:Action|null=null
  private swap=-1
  constructor(private el:HTMLElement,private enabled:()=>boolean,private rotated:()=>boolean, source:Window=window) {
    source.addEventListener('keydown',e=>{
      if(!enabled() || e.altKey || e.ctrlKey || e.metaKey)return
      if(keys[e.code]||['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault()
      if(e.repeat)return
      if(/^Digit[1-4]$/.test(e.code)) this.swap=Number(e.code.slice(-1))-1
      if(keys[e.code])this.tap=keys[e.code]
      this.pressed.add(e.code)
    })
    source.addEventListener('keyup',e=>this.pressed.delete(e.code))
    el.addEventListener('pointerdown',e=>{
      if(!enabled()) return
      const target=(e.target as Element).closest<HTMLElement>('[data-input],[data-change],.stick')
      if(!target)return
      e.preventDefault()
      const key=target.dataset.input
      if(key) this.tap=key as Action
      else if(target.dataset.change) this.swap=Number(target.dataset.change)
      else if(this.stickId<0){this.stickId=e.pointerId;this.move(e)}
      target.setPointerCapture(e.pointerId)
      target.classList.add('down')
      this.pointers.set(e.pointerId,{element:target,action:key||''})
    })
    el.addEventListener('pointermove',e=>this.move(e))
    for(const event of ['pointerup','pointercancel','lostpointercapture']){
      el.addEventListener(event,e=>this.release((e as PointerEvent).pointerId))
    }
  }
  private move(e:PointerEvent){
    if(e.pointerId!==this.stickId) return
    const stick=this.el.querySelector<HTMLElement>('.stick')!
    const rect=stick.getBoundingClientRect()
    const a=e.clientX-rect.left-rect.width/2,b=e.clientY-rect.top-rect.height/2
    const x=this.rotated()?b:a,y=this.rotated()?-a:b
    const length=Math.hypot(x,y)
    const m=Math.max(length,rect.width*.26)
    this.vector=length<rect.width*.06?[0,0]:[x/m,y/m]
    stick.querySelector('div')!.style.transform=`translate(${this.vector[0]*65}em,${this.vector[1]*65}em)`
  }
  private release(id:number){
    const info=this.pointers.get(id)
    if(!info) return
    this.pointers.delete(id)
    if(![...this.pointers.values()].some(p=>p.element===info.element)) info.element.classList.remove('down')
    if(this.stickId===id){
      this.stickId=-1;this.vector=[0,0]
      info.element.querySelector('div')!.style.transform=''
    }
  }
  clear(){
    this.pressed.clear()
    for(const id of this.pointers.keys())this.release(id)
    this.tap=null;this.swap=-1
  }
  sample():Controls{
    const p=neutral()
    p.tap=this.tap;p.swap=this.swap
    this.swap=-1;this.tap=null
    const held=(a:string,b:string)=>Number(this.pressed.has(a)||this.pressed.has(b))
    p.x=this.vector[0] || (held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'))
    p.y=this.vector[1] || (held('KeyS','ArrowDown')-held('KeyW','ArrowUp'))
    p.guard=this.pressed.has('KeyH')
    p.attack=this.pressed.has('KeyJ')
    for(const {action} of this.pointers.values()){
      if(action==='normal')p.attack=true
      if(action==='guard')p.guard=true
    }
    return p
  }
}
