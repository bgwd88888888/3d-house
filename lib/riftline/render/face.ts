import * as T from "three"
import type { Kit } from "./kit"
import type { Operator } from "./operators"

// Per-portrait landmarks in the 1536 × 1024 atlas. Sampling follows the eye,
// nose, mouth and jaw levels instead of stretching a rectangular photo.
const landmarks=[
  [261,203,284,337,418,1.78],
  [773,210,297,345,421,1.83],
  [1286,185,258,315,413,1.89],
  [268,705,784,837,942,1.83],
  [775,717,797,849,930,1.89],
  [1284,706,787,838,937,1.85]
]

// Closed horizontal sections in millimetres: height, half-width, front, back.
const profile=[
  [-119,4,-65,-57],[-116,21,-75,-39],[-110,34,-82,-20],[-101,46,-83,0],
  [-92,55,-81,16],[-84,59,-82,36],[-78,62,-84,48],[-74,64,-86,59],
  [-70,65,-84,68],[-65,66,-85,73],[-60,67,-84,78],[-52,68,-81,85],
  [-47,69,-80,89],[-43,70,-80,91],[-39,71,-81,94],[-35,72,-81,95],
  [-30,73,-81,97],[-23,74,-82,100],[-16,75,-81,101],[-9,75,-79,103],
  [-2,74,-78,104],[6,73,-79,105],[13,73,-81,105],[20,74,-83,104],
  [31,75,-82,103],[48,75,-79,99],[64,73,-74,94],[80,68,-67,88],
  [92,61,-58,78],[106,48,-44,64],[115,33,-26,49],[121,14,-6,28],[122,1,9,12]
]

const half=[0,3,6,9,12,16,20,25,31,38,46,55,65,76,88,102,120,139,160,180]
const angles=[...half.slice(1,-1).reverse().map(x=>-x),...half].map(x=>x*Math.PI/180)
const bell=(x:number,r:number)=>Math.exp(-((x/r)**2))
const bridge=[0,0,0,0,0,0,0,0,0,0,0,1,8,18,24,25,22,18,14,11,8,6,4,3,0]

function relief(x:number,y:number,i:number,slender:boolean) {
  const u=Math.abs(x)
  const nose=(bridge[i]??0)*bell(x,y< -28?11:9)+11*bell(u-12,6)*bell(y+40,5)
  const brow=5*bell(u-30,22)*bell(y-14,7)
  const socket=7*bell(u-30,16)*bell(y,9)
  const cheek=6*bell(u-44,17)*bell(y+20,14)
  const lips=3*bell(x,19)*bell(y+72,9)
  return nose*(slender?.82:1)+brow+cheek+lips-socket
}

function portraitY(y:number,id:number) {
  const [,eyes,nose,mouth,chin]=landmarks[id]
  if (y>0) return eyes-Math.min(128,y*1.84)
  if (y>=-43) return eyes+(eyes-nose)*y/43
  if (y>=-72) return nose+(nose-mouth)*(y+43)/29
  return mouth+(mouth-chin)*(y+72)/48
}

function headShape(look:Operator) {
  const xyz:number[]=[],uv:number[]=[],indices:number[]=[],blend:number[]=[]
  const [center,,,,,scale]=landmarks[look.id]
  const cols=angles.length
  for(const [i,[y,width,front,back]] of profile.entries()) {
    const taper=look.female ? 1-.045-.065*bell(y+89,29) : 1
    for(const [j,a] of angles.entries()) {
      const x=Math.sin(a)*width*taper, c=Math.cos(a)
      const z=(front+back)*.5-(back-front)*.5*Math.sign(c)*Math.abs(c)**(c>0?.72:1)
      const depth=z-(c>0 ? relief(x,y,i,look.female) : 0)
      xyz.push(x,y,depth)
      const edge=width*taper*.955
      const px=Math.min(edge,Math.abs(x))*scale
      // Crossfade the frontal projection into skin around the jaw and ears.
      blend.push(T.MathUtils.smoothstep(c,.01,.54))
      const sourceX=center-Math.sign(a)*px
      uv.push(sourceX/1536,1-portraitY(y,look.id)/1024)
      if (i) {
        const a=(i-1)*cols+j,b=(i-1)*cols+(j+1)%cols
        indices.push(a,a+cols,b,b,a+cols,b+cols)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute("position",new T.Float32BufferAttribute(xyz,3))
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2))
  g.setAttribute("projection",new T.Float32BufferAttribute(blend,1))
  g.setIndex(indices)
  g.scale(.001,.001,.001)
  g.computeVertexNormals()
  return g
}

export function face(k:Kit,look:Operator) {
  const portrait=k.palette.material("portrait",()=>{
    const map=k.palette.image("operators")
    const mat=new T.MeshStandardMaterial({map,roughness:.84,metalness:0,vertexColors:true})
    mat.onBeforeCompile=shader=>{
      shader.vertexShader="attribute float projection; varying float coverage;\n"+shader.vertexShader.replace(
        "#include <begin_vertex>","#include <begin_vertex>\ncoverage=projection;")
      shader.fragmentShader="varying float coverage;\n"+shader.fragmentShader.replace(
        "#include <color_fragment>","diffuseColor.rgb=mix(vColor.rgb,diffuseColor.rgb,coverage);")
    }
    return mat
  })
  k.add(headShape(look),[0,0,0],look.skin,portrait)
  for(const s of [-1,1]) {
    const x=s*(look.female?.071:.075)
    k.oval(x,-.017,.003,.018,.053,.032,look.skin,"matte",[.18,0,-.09*s])
    k.oval(x*1.094,-.016,.002,.006,.032,.017,new T.Color(look.skin).multiplyScalar(.68).getHex(),"matte",[.15,0,0])
  }
}

// Interpolate the same skull sections used for the face so hair can follow the
// temples, ears and nape even when the head changes shape between operators.
export function scalpPoint(look:Operator,y:number,angle:number,puff:number):[number,number,number] {
  const i=y>=122 ? profile.length-1 : Math.max(1,profile.findIndex(row=>row[0]>=y))
  const lower=profile[i-1],upper=profile[i], t=(y-lower[0])/(upper[0]-lower[0])
  const sample=(j:number)=>lower[j]+(upper[j]-lower[j])*t
  const width=sample(1)*(look.female?.955:1)+puff
  const front=sample(2)-puff,back=sample(3)+puff, c=Math.cos(angle)
  return [Math.sin(angle)*width,y,(front+back)*.5-(back-front)*.5*Math.sign(c)*Math.abs(c)**(c>0?.72:1)]
}
