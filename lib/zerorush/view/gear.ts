import { pic, type Ctx } from './materials'

const sprites=[
  [91,25,252,365], [462,52,343,320], [901,0,279,393],
  [20,456,386,307], [410,456,435,307], [850,464,392,288],
  [9,947,401,169], [418,816,429,430], [881,830,331,390]
]
export function gear(c:Ctx,index:number,x:number,y:number,width:number,height:number){
  const [left,top,w,h]=sprites[index]
  c.drawImage(pic('gear'),left*2/3,top*2/3,w*2/3,h*2/3,x-width/2,y-height/2,width,height)
}
