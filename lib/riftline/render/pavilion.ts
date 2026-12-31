import { lantern, wallTools } from "./details"
import { type Kit, half, type Vec } from "./kit"
import { facets, quad } from "./shell"

const charcoal=0x2d3a43, ridge=0x4e5e64, red=0x842819, gold=0xd09746

// A flared, four-sided tiled roof. Each side curves upward at its corners and
// meets the next exactly at the hip. Build both roof and soffit from one profile.
function canopy(k:Kit,base:number,size:number,rise:number) {
  const tiles:number[]=[], soffit:number[]=[], ribs:number[]=[]
  const rows=Math.round(size/.23)
  for(let side=0;side<4;side++) {
    const yaw=side*half,s=Math.sin(yaw),c=Math.cos(yaw)
    const corner=(v:number,t:number,lift=0):Vec=>{
      const r=.19+(size-.19)*v
      const y=base+rise*((1-v)**2*.66+(1-v)*.34)+size*.14*v**3*t**4
      return [r*(t*c+s),y+lift,r*(c-t*s)]
    }
    for(let i=-rows;i<rows;i++) {
      const a=i/rows,b=(i+1)/rows
      const p=corner(1,a),q=corner(1,b)
      quad(soffit,p,corner(1,a,-.145),corner(1,b,-.145),q)
      k.tube(p[0],p[1]-.027,p[2],.055,.113,gold,"steel",[half,yaw,0],.068,8)
      for(let j=0;j<6;j++) {
        const v=j/6,u=(j+1)/6
        quad(tiles,corner(v,a),corner(u,a),corner(u,b),corner(v,b))
        quad(soffit,corner(v,a,-.145),corner(v,b,-.145),corner(u,b,-.145),corner(u,a,-.145))
        const crown=i===-rows ? .21 : .05
        const c0=corner(v,a,crown),c1=corner(u,a,crown)
        quad(ribs,corner(v,a-.033),corner(u,a-.033),c1,c0)
        quad(ribs,c0,c1,corner(u,a+.033),corner(v,a+.033))
      }
    }
    for(let i=0;i<6;i++) {
      k.beam(corner(i/6,-1,.182),corner((i+1)/6,-1,.182),.098,ridge)
    }
    const tip=corner(1,-1,.16)
    k.beam(tip,corner(1.056,-1,.37),.121,gold,"steel",.014)
  }
  facets(k,[0,0,0],tiles,charcoal)
  facets(k,[0,0,0],soffit,0x5b2b1c)
  facets(k,[0,0,0],ribs,ridge)
}

export function pavilion(k:Kit) {
  canopy(k,4.17,4.34,2.52)
  k.box(0,4.28,0,6.77,.17,6.77,0x4d241c)
  for(let i=-6;i<=6;i++) k.box(i*.48,4.14,0,.086,.138,6.1,red)
  const height=6.62
  k.tube(0,height,0,.28,.45,gold,"steel",undefined,.45,8)
  k.tube(0,height+.52,0,.036,.83,red,"matte",undefined,.257,8)
  k.oval(0,height+.85,0,.277,.29,.277,gold,"steel")
  for (const side of [-1,1]) {
    for(const t of [-1,1]) {
      lantern(k,side*2.2,3.23,t*3.55)
      k.tube(side*2.2,3.88,t*3.55,.017,.84,0x6c452e)
      for(const [width,y,color] of [[1.34,4.07,red],[1.12,3.9,gold],[1,3.83,0x2d493e]]) {
        k.box(side*3,y,t*3,width,.108,width,color)
      }
      k.beam([side*3,3.35,t*3],[side*2.17,3.97,t*3],.073,red)
      k.beam([side*3,3.35,t*3],[side*3,3.97,t*2.17],.073,red)
    }
    for(const x of [true,false]) {
      const yaw=x ? 0 : half
      const at=(offset:number,h:number):Vec=>x ? [offset,h,3*side] : [3*side,h,offset]
      k.box(...at(0,4.13),7.83,.32,.34,red,"matte",0,[0,yaw,0])
      k.box(...at(0,3.96),7.45,.037,.356,gold,"steel",0,[0,yaw,0])
      for(let i=-2;i<=2;i++) k.box(...at(i*.58,4.13),.123,.123,.35,gold,"steel",0,[0,yaw,half/2])
    }
  }
}

export function lattice(k:Kit,x:number,z:number,width:number,yaw:number) {
  const {box}=wallTools(k,x,z,yaw)
  box(0,.76,.004,width-.31,1.3,.074,0x58291d,"matte")
  for(const s of [-1,1]) {
    box(0,.76+s*.55,.058,width-.33,.072,.073,red,"matte")
    box(s*(width/2-.26),.76,.046,.068,1.13,.074,red,"matte")
  }
  const cells=Math.max(1,Math.round((width-.5)/.44))
  for(let i=0;i<cells;i++){
    const u=(i+.5-cells*.5)*(width-.5)/cells
    box(u,.76,.043,.08,1.048,.079,red,"matte")
    box(u,.76,.082,.062,.074,.023,gold)
    k.box(x+u*Math.cos(yaw)+Math.sin(yaw)*.091,.76,z-u*Math.sin(yaw)+Math.cos(yaw)*.091,.21,.21,.012,gold,"matte",0,[0,yaw,half*.5])
  }
}
