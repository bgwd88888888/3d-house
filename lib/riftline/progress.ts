import type { Career } from "./storage"

export const finishes=[
  {name:"制式",swatch:"#515b69",stripe:0x798693,stat:"matches",goal:0,label:""},
  {name:"冰川",swatch:"#94d5f9",stripe:0x16bcf8,stat:"matches",goal:0,label:""},
  {name:"赤枫",swatch:"#fa5331",stripe:0xf7ae51,stat:"wins",goal:1,label:"胜场"},
  {name:"极光",swatch:"#b78cff",stripe:0x51fddb,stat:"heads",goal:6,label:"累计爆头"},
  {name:"曜金",swatch:"#efbf60",stripe:0xffc55c,stat:"best",goal:4,label:"单局最佳连杀"}
] as const

export function finishProgress(id:number,record:Career) {
  const item=finishes[id]
  const current=record[item.stat]
  return {unlocked:current>=item.goal,goal:item.goal,current,title:item.label}
}

export function newFinishes(previous:Career,record:Career) {
  return finishes.filter((_,i)=>!finishProgress(i,previous).unlocked && finishProgress(i,record).unlocked).map(f=>f.name)
}
