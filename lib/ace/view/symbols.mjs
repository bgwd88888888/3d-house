import { muted } from '../sound.mjs'
import { box, ctx, ink, oval, place, shape, star, text } from './canvas.mjs'

export function heart(x,y,size,fill) {
  place(x,y,size/24)
  shape('M0 10 C-20 -3 -10 -15 0 -7 C10 -15 20 -3 0 10Z',fill,'#5f2345',1.4)
  oval(-6,-4,2.2,1.7,'#ffffff9c')
  ctx.restore()
}
export function icon(id,x,y,size,color='white') {
  place(x,y,size/24)
  switch(id) {
    case 'life': heart(0,0,24,'#ff385b'); break
    case 'power':
      shape('M0 -12 Q15 1 7 8 Q0 14 -7 8 Q-12 4 -8 -6 L-4 0 Q1 -5 0 -12Z',color)
      shape('M0 0 Q7 9 0 10 Q-6 8 0 0','#ffc121'); break
    case 'speed': shape('M1 -11 L-9 2 H-2 L-5 12 L10 -3 H2 L7 -11Z',color); break
    case 'multi':
      for(let i=-1;i<2;i++){
        place(i*7,Math.abs(i)*3-2,1,i*.24)
        shape('M-2 8 V-4 L0 -9 L2 -4 V8Z',color)
        ctx.restore()
      }
      break
    case 'shield': shape('M0 -11 L10 -7 Q10 6 0 11 Q-10 6 -10 -7Z',color);shape('M0 -7 V6 Q6 2 6 -4Z','#1b6892');break
    case 'wing': shape('M0 -12 L3 -3 L12 3 V6 L3 4 L2 8 L6 11 H-6 L-2 8 L-3 4 L-12 6 V3 L-3 -3Z',color);break
    case 'rocket':
      ctx.rotate(.65)
      shape('M0 -12 Q6 -7 4 1 L8 9 L2 6 L0 11 L-2 6 L-8 9 L-4 1 Q-6 -7 0 -12Z',color)
      oval(0,-3,2,2,ink);break
    case 'magnet': shape('M-7 -9 V3 A7 7 0 0 0 7 3 V-9',null,color,5);break
    case 'bomb':
      oval(-2,2,8,8,color)
      shape('M1 -4 L4 -8 L7 -5 L5 -2Z',color)
      star(8,-8,4,color);break
    case 'trophy':
      shape('M-7 -9 H7 Q7 1 2 3 L2 7 H6 V10 H-6 V7 H-2 V3 Q-7 1 -7 -9Z',color)
      shape('M-6 -6 H-11 Q-10 1 -4 1 M6 -6 H11 Q10 1 4 1',null,color,2);break
    case 'audio':
      shape('M-10 -4 H-6 L0 -9 V9 L-6 4 H-10Z',color)
      shape(muted?'M4 -4 L11 4 M4 4 L11 -4':'M4 -4 Q8 0 4 4 M7 -8 Q15 0 7 8',null,color,2.3);break
    case 'pause': box(-7,-8,5,16,1,color);box(2,-8,5,16,1,color);break
    case 'play': shape('M-6 -10 L10 0 L-6 10Z',color,color,2);break
    case 'history':
      shape('M-9 -2 A9 9 0 1 1 -7 6 M-11 -7 L-10 0 L-4 -2 M0 -5 V0 L4 3',null,color,2.2);break
    case 'cross':
      shape('M-8 -8 L8 8 M-8 8 L8 -8',null,color,2.8);break
    case 'rush':
      shape('M-11 0 L-4 -6 L0 -11 L4 -6 L11 0 L9 6 L4 6 L4 10 H-4 V6 H-9Z',color)
      shape('M-7 -1 L-2 1 L-2 4 H-5Z M7 -1 L2 1 L2 4 H5Z',ink);break
    case 'info': text('?',0,1,23,color,900);break
  }
  ctx.restore()
}
