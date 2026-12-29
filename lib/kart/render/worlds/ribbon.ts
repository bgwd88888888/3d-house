import { BufferGeometry, Float32BufferAttribute } from "three";
import { refine } from "../sculpt";

export type Rail = [x: number, y: number, z: number, width: number, twist: number];

// Twist a leaf or vane about its midrib. Preserve the centre crease so each
// side catches the sun at a slightly different angle.
export function ribbon(guide: Rail[], steps = 2, hanging = true) {
  const rows = refine(guide,steps);
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let j=0;j<rows.length;j++) {
    const [x,y,z,w,a] = rows[j];
    for (let i=-1;i<=1;i++) {
      const u = i*w, v = i===0 ? w*0.27 : 0;
      const side = u*Math.cos(a)-v*Math.sin(a), d = u*Math.sin(a)+v*Math.cos(a);
      if (hanging) pos.push(x+side,y,z+d);
      else pos.push(x+side,y+d,z);
      uv.push((i+1)/2,j/(rows.length-1));
      const k = j*3+i+1;
      if (i>-1 && j) index.push(k-4,k-1,k,k-4,k,k-3);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position",new Float32BufferAttribute(pos,3));
  geometry.setAttribute("uv",new Float32BufferAttribute(uv,2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
