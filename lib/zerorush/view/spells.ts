import type { Vfx } from '../combat/model'
import { pic, type Ctx } from './materials'

function flash(c:Ctx,cell:number,w:number,h:number,offset=0,angle=0){
  const atlas=pic('spells')
  c.translate(0,offset)
  c.rotate(angle)
  c.drawImage(atlas,(cell%4)*256+5,Math.floor(cell/4)*256+6,246,244,-w/2,-h/2,w,h)
}

// The tiles supply the fine pixel highlights. The hit timing drives their size and travel.
export function spell(c:Ctx,e:Vfx,t:number) {
  const s=e.size*(.84+.32*Math.sin(t*2.7)), z=e.z
  c.globalAlpha*=.94-.32*t
  switch(e.type){
    case 'fist':flash(c,0,s*2.16,s*1.86);break
    case 'flame':flash(c,1,s*1.77,282,z-132);break
    case 'upper':flash(c,2,318,353,40-t*125);break
    case 'bomb':case 'boom':case 'missile':flash(c,3,s*1.82,s*1.51);break
    case 'cut':case 'ghost':flash(c,4,2.48*s,1.9*s,0,t-.49);break
    case 'gust':flash(c,5,1.9*s,1.46*s,-29);break
    case 'cross':flash(c,6,2.06*s,1.85*s,-10,t*.36-.19);break
    case 'bolt':flash(c,7,261,459,z-213);break
    case 'beam':flash(c,8,s*2.24,247);break
    case 'drop':flash(c,10,314,522,z-232);break
    case 'break':case 'parry':flash(c,11,s*2,s*1.57);break
    case 'ice':case 'spike':case 'shatter':flash(c,12,s*2,279,z-110);break
    case 'vortex':flash(c,13,s*2.13,s*1.46,-33,-t*1.26);break
    case 'meteor':flash(c,14,343,339,-190+140*t);break
    case 'star':flash(c,15,Math.min(728,s*2.4),Math.min(540,s*1.95),-70,t*.42);break
    default:return false
  }
  return true
}
