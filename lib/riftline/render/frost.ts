import * as T from "three"
import { plume } from "./inlay"
import { half, type Kit, type Surface, type Vec } from "./kit"
import { profile } from "./receiver"

const sides=[-1,1]
const midnight=0x0b1831, cobalt=0x234789, glacier=0x6faff1, silver=0xdbeeff, ice=0x4beaff
const axis:Vec=[half,0,0]

// Closed, flat-shaded plates. Dimensions here are in mm so the two sides of a
// narrow bevel can be laid out precisely over the original rifle's fittings.
function facet(k:Kit,side:number,rim:Vec[],depth:number,base:number,tip=base,finish:Surface="steel") {
  const points=rim.map(([x,y,z])=>new T.Vector3(side*x,y,z).multiplyScalar(.001))
  const center=points.reduce((sum,p)=>sum.add(p),new T.Vector3()).divideScalar(points.length)
  const coords:number[]=[]
  for(const face of sides) {
    const apex=center.clone()
    apex.x+=side*face*depth*.001
    for(let i=0;i<points.length;i++) {
      const a=points[i], b=points[(i+1)%points.length]
      const winding=(a.y-center.y)*(b.z-center.z)-(a.z-center.z)*(b.y-center.y)
      for(const p of winding*side*face>0 ? [a,b,apex] : [b,a,apex]) coords.push(...p.toArray())
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute("position",new T.Float32BufferAttribute(coords,3))
  g.setAttribute("uv",new T.BufferAttribute(new Float32Array(coords.length/3*2),2))
  g.computeVertexNormals()
  const colors=k.add(g,[0,0,0],base,finish).getAttribute("color")
  const peak=new T.Color(tip)
  for(let i=2;i<colors.count;i+=3) colors.setXYZ(i,peak.r,peak.g,peak.b)
}

// The ear and side plates are shared with the low-detail arena silhouette.
function silhouette(k:Kit,s:number) {
  facet(k,s,[[28,56,-651],[85,175,-561],[53,56,-543]],23,silver,glacier)
  facet(k,s,[[37,60,-649],[41,89,-548],[97,101,-426],[59,28,-555]],22,cobalt,silver)
  facet(k,s,[[37,24,-665],[55,50,-565],[118,14,-395],[54,-18,-577]],26,silver,glacier)
  facet(k,s,[[34,-11,-637],[57,4,-556],[86,-85,-479],[52,-58,-575]],16,cobalt,glacier)
}

function mane(k:Kit,s:number,light:Surface) {
  silhouette(k,s)
  facet(k,s,[[55,70,-632],[84,151,-569],[73,85,-569]],11,midnight,cobalt)
  facet(k,s,[[64,78,-622],[87,135,-577],[80,89,-581]],6,0x1478de,ice,light)
  facet(k,s,[[65,85,-536],[85,166,-559],[47,86,-552]],7,cobalt,midnight)
  facet(k,s,[[65,90,-536],[82,150,-553],[57,92,-541]],4,ice,0x1775ce,light)
  facet(k,s,[[52,64,-622],[70,113,-538],[78,82,-561]],10,glacier,silver)
  facet(k,s,[[56,32,-628],[71,76,-549],[106,69,-405],[85,30,-515]],20,midnight,cobalt)
  facet(k,s,[[68,38,-610],[88,57,-536],[105,68,-418]],6,0x168ae8,ice,light)
  facet(k,s,[[62,27,-637],[77,46,-567],[112,29,-451],[95,10,-528]],17,silver,0x90ccff)
  facet(k,s,[[62,12,-632],[85,11,-552],[107,-37,-402],[81,-30,-532]],18,cobalt,midnight)
  facet(k,s,[[74,4,-608],[96,-5,-542],[110,-34,-433]],6,ice,0xd5ffff,light)
  facet(k,s,[[57,-13,-648],[80,-15,-546],[105,-76,-445],[64,-54,-563]],14,glacier,silver)
  facet(k,s,[[49,-8,-695],[79,18,-616],[94,-40,-551],[60,-40,-620]],11,silver,glacier)
  facet(k,s,[[75,9,-637],[85,16,-615],[94,-21,-576]],4,0x1775ce,ice,light)
}

function wolf(k:Kit,light:Surface) {
  profile(k,[[-.836,.004],[-.84,.044],[-.755,.054],[-.664,.093],[-.59,.077],[-.551,.018],[-.61,-.047],[-.72,.005]],.089,midnight,"steel",.006)
  profile(k,[[-.823,-.041],[-.765,-.044],[-.682,-.021],[-.63,-.004],[-.578,-.045],[-.72,-.071],[-.803,-.063]],.076,cobalt,"steel",.004)
  profile(k,[[-.856,.023],[-.847,.052],[-.808,.048],[-.819,.014]],.094,midnight,"steel",.004)
  k.tube(0,0,-.884,.034,.008,glacier,"steel",axis,.034,20)
  k.tube(0,0,-.875,.033,.004,ice,light,axis,.033,20)
  for(const s of sides) {
    mane(k,s,light)
    // Split jaws, canine teeth and a tapered nose bridge.
    facet(k,s,[[40,14,-832],[45,49,-805],[53,52,-737],[55,21,-700],[49,7,-768]],10,silver,glacier)
    facet(k,s,[[49,35,-848],[49,41,-825],[50,23,-833]],4,cobalt,midnight)
    facet(k,s,[[37,-43,-827],[44,-49,-768],[52,-18,-677],[44,-63,-720],[41,-62,-802]],7,silver,glacier)
    for(let j=0;j<4;j++) {
      const z=-.805+j*.028
      k.beam([s*.048,.015,z],[s*.044,j===0?-.046:-.021,z+.012],j===0?.012:.008,silver,"steel",.001)
    }
    k.beam([s*.042,-.049,-.755],[s*.047,-.017,-.756],.008,silver,"steel",.001)
    // Recessed sockets and luminous irises under overhanging brows.
    facet(k,s,[[41,19,-747],[52,61,-673],[66,48,-595],[64,4,-660],[56,2,-699]],14,midnight,cobalt)
    facet(k,s,[[67,32,-724],[78,56,-627],[73,25,-675],[70,22,-703]],6,0x178cff,ice,light)
    facet(k,s,[[77,36,-704],[81,48,-660],[81,32,-679],[77,27,-698]],3,ice,0xe7ffff,light)
    facet(k,s,[[83,41,-696],[83,45,-689],[83,27,-687]],2,midnight)
    facet(k,s,[[43,36,-762],[30,85,-687],[65,91,-577],[76,59,-626],[68,34,-709]],17,silver,glacier)
    facet(k,s,[[59,34,-732],[65,49,-711],[85,73,-605],[77,54,-647]],8,silver,0xf6ffff)
    facet(k,s,[[56,7,-729],[74,18,-674],[79,26,-630],[82,4,-590],[57,-12,-674]],8,glacier,silver)
    k.tube(s*.078,.015,-.639,.013,.011,midnight,"steel",[0,0,half],.013,10)
    k.tube(s*.084,.015,-.639,.007,.002,ice,light,[0,0,half],.007,6)
  }
}

function claws(k:Kit,light:Surface) {
  for(const s of sides) {
    for(let i=0;i<3;i++) {
      const z=-.424+i*.035
      plume(k,[[s*.026,.049,z],[s*.052,.032,z+.009],[s*.062,.004,z+.01],[s*.045,-.042,z-.014]],.014,silver,.74)
      plume(k,[[s*.036,.052,z],[s*.064,.027,z+.009],[s*.073,.003,z+.009],[s*.056,-.031,z-.005]],.004,ice,.74,light)
    }
    facet(k,s,[[37,22,174],[41,31,269],[44,3,225],[38,-30,208]],5,cobalt,midnight)
    facet(k,s,[[42,20,179],[45,27,255],[47,12,214],[46,0,209]],4,glacier,silver)
    facet(k,s,[[43,23,188],[49,15,216],[48,13,214],[44,-18,207]],2,ice,ice,light)
  }
}

function opticTrim(k:Kit,light:Surface) {
  for(const end of sides) {
    const z=.203*end
    // Leave the entire 56 mm glass radius open on both ends.
    k.add(new T.TorusGeometry(.063,.004,5,40),[0,.115,z],silver,"steel")
    k.add(new T.TorusGeometry(.061,.0016,5,40),[0,.115,z+.004*end],ice,light)
    for(let i=0;i<10;i++) {
      const angle=i*Math.PI/5
      const x=Math.sin(angle), y=Math.cos(angle)
      const rotation:Vec=[0,0,-angle]
      k.box(x*.065,.115+y*.065,.168*end,.033,.007,.062,midnight,"steel",0,rotation)
      k.box(x*.069,.115+y*.069,.171*end,.024,.003,.047,i%2?cobalt:glacier,"steel",0,rotation)
      for(const side of sides) {
        if (Math.abs(x)>.9 && x*y*side>0) continue
        const offset=side*.007
        const tick=new T.BoxGeometry(side<0?.002:.004,.002,side<0?.032:.04)
        tick.rotateY(.18*end)
        k.add(tick,[x*.071+y*offset,.115+y*.071-x*offset,.17*end],ice,light,rotation)
      }
    }
    for(const s of sides) {
      facet(k,s,[[43,121,77*end],[60,152,140*end],[79,137,192*end],[76,111,161*end]],12,cobalt,silver)
      facet(k,s,[[55,119,105*end],[74,139,150*end],[82,126,178*end],[78,118,156*end]],8,ice,0xffffff,light)
      facet(k,s,[[45,99,81*end],[78,110,167*end],[57,76,137*end]],9,glacier,silver)
    }
  }
  // A six-point compass inlaid in the side adjustment dial.
  k.tube(-.071,.115,0,.024,.004,midnight,"steel",[0,0,half],.024,24)
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3
    const x=Math.sin(a), y=Math.cos(a)
    facet(k,-1,[[74,115+21*y,21*x],[74,115+5*y+4*x,5*x-4*y],[74,115,0],[74,115+5*y-4*x,5*x+4*y]],2,ice,0xdefaff,light)
  }
  k.tube(0,.197,0,.032,.004,silver,"steel",undefined,.032,28)
  k.tube(0,.2,0,.029,.003,cobalt,"steel",undefined,.029,28)
  k.tube(0,.191,0,.035,.003,ice,light,undefined,.035,28)
}

export function frostRifle(k:Kit) {
  const light=new T.MeshBasicMaterial({vertexColors:true})
  wolf(k,light)
  claws(k,light)
  opticTrim(k,light)
  return (time:number,heat=0,flash=0,streak=0,ads=0)=>{
    const pulse=.5+.5*Math.cos(time*2.8)
    const energy=Math.min(1,heat+.12*Math.min(streak,4)+flash*12)
    const brightness=1-.45*ads
    light.color.setRGB(.64+pulse*.35+energy*2.6,(.72+pulse*.45+energy*1.2)*brightness,(1.3+energy*.9)*brightness)
  }
}

export function fieldFrost(k:Kit) {
  k.tube(0,.009,-.71,.064,.223,midnight,"steel",axis,.037,8)
  for(const s of sides) {
    silhouette(k,s)
    facet(k,s,[[34,21,-829],[43,53,-753],[63,16,-674]],11,silver,glacier)
    facet(k,s,[[48,36,-746],[69,84,-630],[55,77,-702]],13,silver,glacier)
    facet(k,s,[[65,31,-732],[74,60,-620],[72,12,-683]],7,ice,0xffffff)
    k.tube(0,.105,s*.168,.061,.015,glacier,"steel",axis,.061,10)
  }
}
