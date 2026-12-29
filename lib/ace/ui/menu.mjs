import { H } from '../flight.mjs'
import { difficulties } from '../rules.mjs'
import { livery, ui } from '../session.mjs'
import { records } from '../storage.mjs'
import { art } from '../view/art.mjs'
import { hull } from '../view/hero.mjs'
import { ctx, cyan, gold, ink, numeral, place, ramp, segment, shape, slab, stamp, star, text } from '../view/canvas.mjs'
import { icon } from '../view/symbols.mjs'
import { panel, primaryButton, secondaryButton, squareButton } from './buttons.mjs'
import { buttonY, hangarY, levelX, levelY, rushY } from './layout.mjs'

function drawDifficulties() {
  const y=levelY()
  slab(46,y-29,388,58,'#020e26dc','#adf1ff70',1.5)
  difficulties.forEach(({name,color},i)=>{
    const selected=i===ui.level, x=levelX(i)
    if(selected) slab(x-60,y-25,120,50,ramp(x,y-25,x,y+25,'#ecffff',color),'white',1.5)
    for(let j=0;j<=i;j++) {
      place(x-31,y+(i*.5-j)*7)
      shape('M-8 3 L0 -2 L8 3',null,selected?ink:color,3)
      ctx.restore()
    }
    text(name,x+12,y,21,selected?ink:'white',900)
  })
}
function drawRushButton() {
  const y=rushY(), saved=ui.rush?.state
  slab(46,y-30,388,60,ramp(40,y,420,y,'#0a4562','#092642','#0a365d'),cyan,1.6,14)
  icon('rush',88,y,31,cyan)
  text(saved?'继续连战':'首领连战',167,y,21,'white',900)
  segment(230,y-12,230,y+12,'#6acefa75')
  text(saved?'第 '+saved.wave/5+' / 5 战':'满配 · 五连战',307,y,17,cyan,800)
  place(398,y)
  shape('M-10 -7 L-4 0 L-10 7 M0 -7 L6 0 L0 7',null,cyan,2.8)
  ctx.restore()
}
export function menu() {
  const run=ui.run?.state
  const logoY=Math.min(H*.19,191)-(H<890?17:0)
  stamp(art.title,240,logoY,434)
  for(const sign of [-1,1]) star(240+sign*60,logoY+70,4.5,gold)
  text('波 哥 出 品',240,logoY+71,14,'#fff7cd',800,'center','#082450',3)
  panel(17,18,183,48)
  icon('trophy',43,42,26,gold)
  const score=records[ui.level]
  numeral(score,score?123:93,43,score>=100000000?18:21)
  if(!score) text('积分榜',163,42,16,gold)
  panel(209,18,121,48)
  icon('history',231,42,23,cyan)
  text('对局记录',282,42,17)
  squareButton('info',368,42)
  squareButton('audio',437,42)
  const y=hangarY()
  slab(296,y-26,138,52,'#021736e6',gold,1.6,12)
  hull(livery(run),327,y,50)
  text('机库',382,y,21,'#fff1ba',900)
  text('›',416,y-2,25,gold)
  drawDifficulties()
  primaryButton(buttonY(),run?'继续游戏':'开始游戏',run?'第 '+run.wave+' 波  ·  '+run.score+' 分':null)
  if(run) secondaryButton(389,buttonY(),92,68,'新开一局')
  drawRushButton()
}
