export function margins(w:number,h:number,touch:boolean,toolbar:boolean) {
  const compact = h<560 || w<720 || (touch && toolbar)
  const inset=toolbar && compact && w>h ? Math.min(180,w*.36) : 0
  const bottom=h-(compact?35:53)-(toolbar && !inset?51:0)
  const left=compact ? w<=h?12:50 : 69
  const right=w-(compact?12:28)-inset
  const scale=Math.min(compact?.72:1,(right-left-8)/464)
  return {compact,left,right,bottom,scale,space:right-left-464*scale}
}

export function overAmmo(x:number,y:number,layout:ReturnType<typeof margins>) {
  const {right,bottom,scale}=layout
  return x>=right-230*scale && x<=right && y>=bottom-26*scale && y<=bottom+35*scale
}

export function medalLayout(w:number,h:number,layout:ReturnType<typeof margins>) {
  // A portrait phone has both thumbs below the crosshair.
  const above=w<h && layout.compact
  const scale=above ? Math.min(.78,w/460,h/920) : Math.min(1.1,h/790,w/950)
  const captionSize=Math.max(16,11/scale)
  const top=84*scale, bottom=(70+captionSize)*scale
  const y=above ? Math.min(h/2-42-bottom,Math.max(h*.29,134+top))
    : Math.min(h*.73,layout.bottom-26*layout.scale-bottom)
  return {y,scale,captionSize,raiseStatus:!above && y-top<h/2+93}
}
