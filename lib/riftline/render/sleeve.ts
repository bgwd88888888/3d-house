import * as T from "three"
import { shell } from "./armorShape"
import { half, Kit, type Palette, type Vec } from "./kit"
import type { Operator } from "./operators"
import { drape, textile } from "./textile"

const up=new T.Vector3(0,1,0)
const span=.46
const skin=[.046,.045,.046,.048,.046,.045,.046,.049,.054,.059,.065,.069,.071,.073,.074,.074,.072,.069,.067,.064,.063,.062,.062,.063]
const cloth=[.046,.047,.051,.05,.057,.055,.063,.068,.061,.065,.074,.072,.068,.077,.076,.073,.083,.08,.091,.085,.082,.09,.093,.095]

// The arm fills the screen during inspection. Sample pores in object space
// so the grain never stretches into stripes on the sides of a turning wrist.
function complexion() {
  const mat=new T.MeshStandardMaterial({roughness:.77,vertexColors:true})
  mat.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 armPoint;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\narmPoint=position;"
    )
    shader.fragmentShader="varying vec3 armPoint;\n"+shader.fragmentShader.replace(
      "#include <map_fragment>",`
        #include <map_fragment>
        vec3 pore=armPoint*678.;
        float detail=1.-smoothstep(.5,2.,length(fwidth(pore)));
        vec3 seed=fract(floor(pore)*vec3(.1031,.11369,.13787));
        seed+=dot(seed,seed.yzx+31.32);
        float grain=fract((seed.x+seed.y)*seed.z)-.5;
        diffuseColor.rgb*=1.+.12*grain*detail;
      `)
  }
  return mat
}

// Both surfaces share the same wrist axis. The two muscle ridges twist from
// the thumb across the forearm as they widen near the elbow.
function surface(bare:boolean,side:number) {
  const sides=28, positions:number[]=[],indices:number[]=[],colors:number[]=[]
  const radii=bare ? skin : cloth
  for (const [i,radius] of radii.entries()) {
    const t=i/(radii.length-1), ridge=Math.min(1,t*4)
    for(let j=0;j<sides;j++) {
      const a=j*Math.PI*2/sides
      const twist=side*a-t*1.75
      const muscle=Math.sin(3*twist+.6)*.0041+Math.cos(2*twist)*.0032
      const tendon=Math.max(0,Math.cos(twist*5+.31*Math.sin(t*16)))**4*.0023*Math.max(0,1-Math.abs(t-.18)*4)
      const fold=.003*Math.sin(a*3-t*5)+.002*Math.cos(a*5+t*13)
      const r=radius+(bare ? muscle*ridge+tendon : fold*ridge)
      const skew=bare ? .005*Math.sin(twist) : ridge*(.018*Math.sin(a+t*12)+.007*Math.cos(a*2-t*5))
      positions.push(Math.cos(a)*r,span*t+skew,Math.sin(a)*r*(bare?.82+.14*ridge:.94))
      const shade=1-.39*Math.max(0,1-Math.abs(t-.099)*10)+(bare ? muscle*26+tendon*28 : fold*12)
      const warmth=bare ? .04*Math.cos(2*twist+.7) : 0
      colors.push(shade+warmth,shade,shade-warmth)
      if(i) {
        const b=i*sides+j,c=i*sides+(j+1)%sides
        indices.push(b-sides,b,c,c,c-sides,b-sides)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3))
  g.setAttribute("uv",new T.BufferAttribute(new Float32Array(colors.length/3*2),2))
  g.setAttribute("color",new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  if (!bare) drape(g,2,.085,.046,span,side)
  return g
}

// Recolour the existing vertex buffer on observer changes. Always start from
// the original stitching and occlusion values to prevent cumulative tint drift.
export function dye(g:T.BufferGeometry) {
  const buffer=g.getAttribute("color")
  const base=buffer.array.slice()
  return (color:T.Color)=>{
    for(let i=0;i<buffer.count;i++) buffer.setXYZ(i,base[i*3]*color.r,base[i*3+1]*color.g,base[i*3+2]*color.b)
    buffer.needsUpdate=true
  }
}

function watch(k:Kit) {
  const axis:Vec=[0,0,-half], bezel=0x262b30, ivory=0xc9cebf
  k.box(.053,.029,-.006,.012,.047,.036,0x111419,"cloth",.006)
  k.tube(.059,.029,-.006,.026,.012,bezel,"cloth",axis,.026,32)
  k.tube(.065,.029,-.006,.024,.002,0x61686b,"cloth",axis,.024,32)
  k.tube(.066,.029,-.006,.022,.002,0x111d20,"cloth",axis,.022,32)
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6
    k.box(.0673,.029+.018*Math.cos(a),-.006+.018*Math.sin(a),.0008,i%3?.0024:.004,i%3?.0011:.002,
      i%3 ? 0x808b84 : ivory,"cloth",0,[a,0,0])
  }
  for (const [a,length] of [[.71,.011],[-1.21,.016]])
    k.box(.068,.029+length*.5*Math.cos(a),-.006+length*.5*Math.sin(a),.001,length,.0018,ivory,"cloth",0,[a,0,0])
  k.tube(.069,.029,-.006,.002,.001,0xbf784e,"cloth",axis,.002,8)
}

function cuff(k:Kit,left:boolean) {
  shell(k,[0,0,0],[[-.04,.033,.032],[-.019,.048,.047],[-.005,.057,.056],[.016,.058,.056],[.042,.056,.053],
    [.048,.054,.05],[.054,.048,.043],[.056,.043,.035],[.055,.034,.03]],0x171c23,"cloth",24)
  k.tube(0,.026,0,.056,.038,0x30353d,"cloth",undefined,.059,24)
  for(const y of [.011,.041]) {
    for(let i=0;i<14;i++) {
      const a=i*.16-1.04,r=y<.02?.0595:.0575
      k.box(Math.cos(a)*r,y,Math.sin(a)*r,.001,.0011,.005,0x838784,"cloth",0,[0,-a,0])
    }
  }
  if (left) watch(k)
  else {
    k.box(.057,.026,0,.01,.033,.047,0x171c21,"cloth",.004)
    for(let i=-1;i<=1;i++) k.box(.063,.025,i*.008,.002,.022,.003,0x41474a,"cloth",.001)
  }
}

export function sleeve(palette:Palette,hand:T.Group,wrist:Vec,elbow:Vec) {
  const k=new Kit(palette), left=wrist[0]<0, side=left?-1:1
  const part=new T.Group()
  hand.add(part)
  part.position.set(...wrist)
  cuff(k,left)
  const band=k.finish(part,false)
  const bare=new T.Mesh(surface(true,side),palette.material("arm-skin",complexion))
  const covered=new T.Mesh(surface(false,side),textile(k))
  const camo=new T.Mesh(covered.geometry,textile(k,true))
  part.add(bare,covered,camo)
  const skinTone=dye(bare.geometry), shirt=dye(covered.geometry)
  function dress(look:Operator) {
    bare.visible=look.id===0 || look.id===3 || look.id===4
    covered.visible=!bare.visible && !look.camo
    camo.visible=!bare.visible && look.camo
    if (bare.visible) skinTone(new T.Color(look.skin))
    else shirt(new T.Color(look.shirt))
    const width=look.female?.896:1
    part.scale.set(width,1,width)
  }
  const v=new T.Vector3(), inverse=new T.Quaternion()
  function aim() {
    // The closure and watch stay rigid even when the arm reaches out.
    bare.scale.y=covered.scale.y=camo.scale.y=v.length()/span
    part.quaternion.setFromUnitVectors(up,v.normalize())
  }
  v.set(...elbow).sub(part.position)
  aim()
  function align(gun:T.Group) {
    v.set(left?-.33:.35,-.416,-.063).sub(gun.position).applyQuaternion(inverse.copy(gun.quaternion).invert())
    v.sub(hand.position).applyQuaternion(inverse.copy(hand.quaternion).invert()).sub(part.position)
    aim()
  }
  return {align,dress,band}
}
