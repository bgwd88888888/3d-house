import * as T from "three"
import type { Kit, Surface, Vec } from "./kit"
import { drape, textile } from "./textile"
import type { Operator } from "./operators"

type Cut=[height:number,halfWidth:number,halfDepth:number,center:number,crease?:number]
type Edge=[height:number,x:number,halfWidth:number,lift?:number]
export type Panel=(face:number,edges:Edge[],color:number,offset:number,segments?:number,lining?:number)=>void

// Measurements are in mm. Join successive rows of a garment and share normals
// around the side seam. Edge shading gives the raised piping a soft hem.
export function fabric(k:Kit,rows:Vec[][],color:number,finish:Surface,shade:number[],side=0,lining=0) {
  const width=rows[0].length
  const indices:number[]=[]
  const positions=rows.flat()
  function stitch(a:number,b:number) {
    const c=positions.length
    for(const i of [a,b]) {
      const [x,y,z]=positions[i]
      positions.push([x,y,z-side*lining])
      shade.push(.31)
    }
    if(side<0) indices.push(a,b,c,b,c+1,c)
    else indices.push(a,c,b,b,c,c+1)
  }
  for(let i=0;i<rows.length-1;i++) for(let j=0;j<width-(side?1:0);j++) {
    const a=i*width+j, b=i*width+(j+1)%width
    if(side<0) indices.push(a,a+width,b,b,a+width,b+width)
    else indices.push(a,b,a+width,b,b+width,a+width)
    if(!lining) continue
    if(i===0) stitch(a,b)
    if(i===rows.length-2) stitch(b+width,a+width)
    if(j===0) stitch(a+width,a)
    if(j===width-2) stitch(b,b+width)
  }
  const g=new T.BufferGeometry()
  g.setAttribute("position",new T.Float32BufferAttribute(positions.flat(),3))
  g.setAttribute("uv",new T.BufferAttribute(new Float32Array(positions.length*2),2))
  g.setIndex(indices)
  g.scale(.001,.001,.001)
  g.computeVertexNormals()
  const geometry=k.add(g,[0,0,0],color,finish)
  const colors=geometry.getAttribute("color")
  const base=new T.Color(color)
  for(let i=0;i<colors.count;i++) {
    const v=shade[i]
    colors.setXYZ(i,v*base.r,v*base.g,v*base.b)
  }
  return geometry
}

function cut(look:Operator):Cut[] {
  const f=look.female
  return [
    [22,f?134:149,99,4],[43,f?142:158,106,3],[53,f?146:164,109,2,7],
    [64,f?134:154,100,1,-4],[79,f?140:159,104,1,5],[92,f?134:156,102,0,-6],
    [110,f?130:154,100,0,4],[127,f?125:150,96,0,-3],[148,f?123:151,94,0,4],
    [165,f?125:151,96,0,-2],[188,f?128:154,97,0,3],[211,f?131:158,101,0],
    [238,f?137:163,105,-1,3],[256,f?139:167,107,-2,-3],
    [285,f?147:176,f?114:110,-5,3],[321,f?153:183,f?121:115,-8],
    [354,f?154:187,117,-7],[382,f?160:192,111,-4,3],
    [414,f?170:198,106,-3],[436,f?176:205,93,-3],[455,f?170:197,81,-3],
    [472,f?147:166,73,-5],[486,f?109:123,68,-8],[498,76,62,-10]
  ]
}

function section(row:Cut,a:number,fitted:boolean):Vec {
  const [y,w,d,z,fold=0]=row
  const flank=Math.sin(a)
  const crease=fold*(fitted?.69:1)*Math.sin(5*a+y*.047)
  const drag=Math.sin(a*2+y*.008)*Math.min(1,Math.abs(fold)*.5)
  const tilt=flank*fold*.32+drag*6+Math.sin(a*2+.036*y)*Math.max(0,Math.min(16,(y-30)*.25,(320-y)*.2))
  return [flank*(w+crease),y+tilt,z+Math.cos(a)*(d+crease)]
}

// Fit webbing to the same cross sections as the shirt instead of placing rigid
// boxes over a curved back. The outer columns form the rolled edges of each strap.
function tailor(k:Kit,pattern:Cut[],scale:number):Panel {
  function depth(x:number,y:number) {
    const n=Math.max(1,pattern.findIndex(row=>row[0]>=y))
    const a=pattern[n-1], b=pattern[n]
    const t=(y-a[0])/(b[0]-a[0])
    const w=a[1]+(b[1]-a[1])*t
    const d=a[2]+(b[2]-a[2])*t
    return {z:a[3]+(b[3]-a[3])*t,r:d*Math.sqrt(Math.max(.01,1-(x/w)**2))}
  }
  return (face,edges,color,offset,segments=4,lining=0)=>{
    const shade:number[]=[]
    const rows=edges.map(([y,c,w,lift=0],i)=>Array.from({length:segments+1},(_,j):Vec=>{
      const x=scale*(c+w*(j*2/segments-1))
      const edge=j===0 || j===segments, hem=i===0 || (i===edges.length-1 && y<498)
      const {z,r}=depth(x,y)
      shade.push(edge?.52:hem?.78:1)
      return [x,y,z+face*(r+offset+lift-(edge?2:0))]
    }))
    const padded=segments===10 && lining===21
    const panel=fabric(k,rows,color,padded?textile(k):"cloth",shade,face,lining)
    if (padded) drape(panel,3,.136,edges[0][0]*.001,.414)
  }
}

export function garment(k:Kit,look:Operator) {
  const pattern=cut(look)
  const shade:number[]=[]
  const rows=pattern.map(row=>Array.from({length:24},(_,j)=>{
    const a=j*Math.PI/12, f=Math.sin(a)
    const p=section(row,a,look.female)
    const shadow=Math.max(0,Math.min(1,(p[1]-260)/100))*f**4
    const recess=(row[4]??0)<0?.19+.18*Math.sin(a*3+row[0]*.03):0
    shade.push(1-.33*shadow-recess)
    return p
  }))
  const shirt=fabric(k,rows,look.shirt,textile(k,look.camo),shade)
  drape(shirt,0,look.female?.165:.187,.043,.49)
  return tailor(k,pattern,look.female?.855:1)
}
