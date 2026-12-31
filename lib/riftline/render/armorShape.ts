import { CylinderGeometry } from "three"
import { type Kit, type Surface, type Vec } from "./kit"

type Section = [height:number, halfWidth:number, halfDepth:number, depthOffset?:number]

// Fit consecutive cross sections to one shell. An exponent below one flattens
// the faces of molded plates while keeping rounded, continuous edges.
export function shell(k:Kit,center:Vec,sections:Section[],color:number,finish:Surface,sides=12,exponent=1) {
  const rings=sections.length-1
  const g=new CylinderGeometry(1,1,1,sides,rings)
  const xyz=g.getAttribute("position")
  const curve=(x:number)=>Math.sign(x)*Math.pow(Math.abs(x),exponent)
  for (let i=0;i<xyz.count;i++) {
    const [y,w,d,z=0]=sections[Math.round((xyz.getY(i)+.5)*rings)]
    xyz.setXYZ(i,curve(xyz.getX(i))*w,y,curve(xyz.getZ(i))*d+z)
  }
  g.computeVertexNormals()
  const normal=g.getAttribute("normal")
  // The cylinder duplicates its last spoke for UVs. Match both normals at the seam.
  for (let i=0;i<=rings*(sides+1);i+=sides+1) {
    const x=normal.getX(i)+normal.getX(i+sides), y=normal.getY(i)+normal.getY(i+sides)
    const z=normal.getZ(i)+normal.getZ(i+sides), length=Math.hypot(x,y,z)||1
    normal.setXYZ(i,x/length,y/length,z/length)
    normal.setXYZ(i+sides,x/length,y/length,z/length)
  }
  return k.add(g,center,color,finish)
}
