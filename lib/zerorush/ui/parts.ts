import { heroes } from '../catalog'
import { url } from '../view/materials'
import { icon, type Icon } from './symbols'

export const image=(id:string)=>url(id+'.webp')
export const symbol=(key:string,label:string,id:Icon)=>`<button class="square" data-do="${key}" title="${label}" aria-label="${label}">${icon(id)}</button>`
export const button=(key:string,label:string,id:Icon='next',style='yellow')=>`<button class="slab ${style}" data-do="${key}"><span>${label}</span>${icon(id)}</button>`
export const choice=(key:string,choices:readonly (number|string)[],index:number)=>`<div class="choices">${choices.map((label,i)=>`<button data-do="${key}:${i}" aria-pressed="${index===i}" class="${index===i?'chosen':''}">${label}</button>`).join('')}</div>`
export const toggle=(key:string,label:string,on:boolean)=>`<button class="toggle" data-do="${key}" role="switch" aria-checked="${on}"><span>${label}</span><i></i></button>`
export function faces(k:number,side='hero'){
  return `<div class="faces">${heroes.map((h,i)=>`<button class="portrait ${k===i?'active':''}" style="--tint:${h.color}" data-do="${side}:${i}" aria-pressed="${k===i}" aria-label="${side==='rival'?'对手':'我方'}${h.name}"><img src="${image('face'+i)}" alt="" draggable="false"></button>`).join('')}</div>`
}
export const head=(title:string,code:string,aside='')=>`<header>${symbol('back','返回','back')}<h1>${title}</h1><small>${code}</small><div class="tools">${aside}</div></header>`
export const popUp=(title:string,body:string,cls='')=>`<aside class="shade"><section class="dialog ${cls}"><div class="dialog-top"><h2>${title}</h2>${symbol('close','关闭','close')}</div>${body}</section></aside>`
export const moveIcon=(k:number,i:number)=>`<i class="ability" style="background-position:${i*25}% ${k*100/3}%"></i>`
export function duration(seconds:number){
  return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
}
