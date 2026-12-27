import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Input } from '../../lib/zerorush/ui/input'
import { neutral } from '../../lib/zerorush/combat/model'

function target(dataset:Record<string,string>={}){
  const nub={style:{transform:''}}
  return {
    dataset,closest(){return this},setPointerCapture(){},
    getBoundingClientRect:()=>({left:0,top:0,width:200,height:200}),
    querySelector:()=>nub,classList:{add(){},remove(){}}
  }
}
function pad(rotated=false){
  const stick=target()
  const bus=new EventTarget()
  const el=Object.assign(bus,{querySelector:()=>stick})
  const input=new Input(el as unknown as HTMLElement,()=>true,()=>rotated,bus as unknown as Window)
  const pointer=(type:string,id:number,node=stick,x=100,y=100)=>{
    const e=Object.assign(new Event(type,{cancelable:true}),{pointerId:id,clientX:x,clientY:y})
    Object.defineProperty(e,'target',{value:node})
    bus.dispatchEvent(e)
  }
  const key=(type:string,code:string)=>bus.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code}))
  return {input,pointer,stick,key}
}

test('左侧摇杆、长按普攻和技能三指操作互不抢占，取消触控后不粘键',()=>{
  const {input,pointer,stick}=pad()
  pointer('pointerdown',1,stick,165)
  pointer('pointerdown',2,target({input:'normal'}))
  assert.deepEqual(input.sample(),{...neutral(),x:1,attack:true,tap:'normal'})
  pointer('pointerdown',3,target({input:'s2'}))
  assert.deepEqual(input.sample(),{...neutral(),x:1,attack:true,tap:'s2'})
  pointer('pointerup',3)
  pointer('pointermove',1,stick,100,20)
  assert.deepEqual(input.sample(),{...neutral(),y:-1,attack:true})
  pointer('pointercancel',1)
  assert.deepEqual(input.sample(),{...neutral(),attack:true})
  pointer('lostpointercapture',2)
  assert.deepEqual(input.sample(),neutral())
})
test('竖屏旋转后摇杆映射到正确方向，切人和暂停不会吞掉下一次按键',()=>{
  const {input,pointer,stick}=pad(true)
  pointer('pointerdown',1,stick,100,170)
  assert.equal(input.sample().x,1)
  pointer('pointermove',1,stick,170,100)
  assert.equal(input.sample().y,-1)
  pointer('pointerdown',5,target({change:'0'}))
  assert.equal(input.sample().swap,0)
  assert.equal(input.sample().swap,-1)
  input.clear()
  assert.deepEqual(input.sample(),neutral())
  pointer('pointerdown',6,stick,100,15)
  assert.equal(input.sample().x,-1)
})
test('键盘可一边移动一边连打，技能只消费一次，清空后没有残留动作',()=>{
  const {input,key}=pad()
  key('keydown','KeyD');key('keydown','KeyJ');key('keydown','Space')
  assert.deepEqual(input.sample(),{...neutral(),x:1,attack:true,tap:'ult'})
  assert.deepEqual(input.sample(),{...neutral(),x:1,attack:true})
  key('keyup','KeyD');key('keydown','Digit4')
  assert.deepEqual(input.sample(),{...neutral(),attack:true,swap:3})
  input.clear()
  assert.deepEqual(input.sample(),neutral())
})
