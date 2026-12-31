import { BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, Vector3 } from "three";
import { RACERS } from "../racers";
import { canvasMap, type Parts, type XYZ } from "./geometry";

// A tapered elliptical sweep follows a quadratic curve. The wide axis follows the hairline.
function lock(parts: Parts, color: string, a: XYZ, b: XYZ, c: XYZ, width: number, side: XYZ = [1, 0, 0]) {
  const vertices: number[] = [], indices: number[] = [], uv: number[] = [];
  const start = new Vector3(...a), mid = new Vector3(...b), end = new Vector3(...c);
  const axis = new Vector3(...side);
  const n = parts.compact ? 6 : 12, steps = parts.compact ? 6 : 11;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = start.clone().lerp(mid, t);
    const q = mid.clone().lerp(end, t);
    const tangent = q.clone().sub(p).normalize();
    const depth = tangent.clone().cross(axis).normalize();
    const across = depth.clone().cross(tangent);
    const center = p.lerp(q, t);
    const r = width * (0.81 + Math.sin(t * Math.PI) * 0.26) * (1 - t ** 2.23) + 0.00025;
    for (let j = 0; j < n; j++) {
      const angle = j / n * Math.PI * 2;
      uv.push((Math.cos(angle)+1)*0.5,1-t);
      const point = center.clone().addScaledVector(across, r * Math.cos(angle))
        .addScaledVector(depth, 0.46 * r * Math.sin(angle));
      if (point.z < 0) {
        // Keep the fringe under the clear visor, including the highlights.
        const d = Math.hypot(point.x/0.446,point.y/0.445,(point.z-0.018)/0.489);
        if (d > 0.89) {
          const limit = 0.89+0.111*(1-Math.exp((0.89-d)/0.111));
          point.z -= 0.018;
          point.multiplyScalar(limit/d);
          point.z += 0.018;
        }
      }
      vertices.push(...point.toArray());
      if (!i) continue;
      const k = i * n + j;
      const next = i * n + (j + 1) % n;
      indices.push(k - n, next - n, k, k, next - n, next);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  parts.add(g, color);
}

function satin() {
  const map = canvasMap(256,256,ctx => {
    const g = ctx.createLinearGradient(0,0,0,256);
    g.addColorStop(0,"#745066");
    g.addColorStop(0.48,"#f7f4fc");
    g.addColorStop(0.62,"#ffffff");
    g.addColorStop(0.76,"#ead8ed");
    g.addColorStop(1,"#ba8cab");
    ctx.fillStyle = g;
    ctx.fillRect(0,0,256,256);
    for (let i=0; i<32; i++) {
      ctx.strokeStyle = i%3 ? "#68306531" : "#ffffff7d";
      ctx.lineWidth = i%4 ? 1.5 : 4.5;
      ctx.beginPath();
      ctx.moveTo(i*8,0);
      ctx.quadraticCurveTo(i*8+18,116,i*8-6,256);
      ctx.stroke();
    }
  });
  return new MeshStandardMaterial({vertexColors:true,map,roughness:0.405,metalness:0.07});
}

function ponytail(parts: Parts, s: number) {
  const { hair, light, shade } = RACERS[0];
  const tail = parts.subassembly();
  lock(tail, shade, [0,0,0.031],[s*0.231,0.054,0.223],[s*0.328,-0.317,0.456],0.159);
  lock(tail, hair, [0,0.012,0.039],[s*0.35,0.146,0.186],[s*0.431,-0.269,0.392],0.126);
  lock(tail, light, [0.013*s,0.04,0.051],[s*0.306,0.14,0.172],[s*0.419,-0.154,0.344],0.034);
  lock(tail, "#ff758e", [0.009*s,0.014,0.025],[s*0.123,0.073,0.281],[s*0.179,-0.364,0.471],0.109);
  lock(tail, hair, [0,0.027,0.041],[s*0.248,0.099,0.251],[s*0.273,-0.339,0.485],0.082);
  lock(tail, light, [0,0.036,0.051],[s*0.246,0.13,0.234],[s*0.29,-0.246,0.435],0.014);
  lock(tail, hair, [-0.02*s,-0.023,0.04],[s*0.16,-0.156,0.213],[s*0.074,-0.279,0.368],0.067);
  const group = tail.group();
  group.position.set(s*0.292,-0.112,0.393);
  return group;
}

export function hairStyle(head: Parts, racer: number) {
  const { shade, hair, light } = RACERS[racer];
  const strands = head.subassembly(satin());
  // Asymmetric partings. Short outer locks tuck into the helmet padding.
  const fringe = racer
    ? [[-0.198,-0.31,0.089],[-0.139,-0.234,0.121],[-0.028,-0.154,0.10],
      [0.081,-0.089,0.062],[0.139,0.015,0.099],[0.182,0.142,0.124],[0.238,0.308,0.071]]
    : [[-0.223,-0.3,0.061],[-0.186,-0.247,0.10],[-0.16,-0.101,0.086],
      [-0.071,-0.025,0.055],[0.012,0.094,0.118],[0.096,0.204,0.093],[0.197,0.289,0.063]];
  fringe.forEach(([root,tip,y],i)=>{
    const x = (root+tip)*0.5;
    const a = Math.asin(x/0.426);
    const axis: XYZ = [Math.cos(a),0,Math.sin(a)];
    const start: XYZ = [root,0.274,-Math.sqrt(0.355**2-root**2)];
    const middle: XYZ = [x+(racer ? 0.034 : -0.029),0.151,-Math.sqrt(0.452**2-x*x)];
    const end: XYZ = [tip,y,-Math.sqrt(0.448**2-tip*tip-y*y)];
    lock(strands,i%3 === 0 ? shade : hair,start,middle,end,0.084,axis);
    const glint: XYZ = [middle[0]+0.012,middle[1]+0.014,middle[2]-0.054];
    lock(strands,i%3 === 0 ? hair : light,start,glint,[tip+0.012,y+0.016,end[2]-0.005],0.012,axis);
  });
  for (const s of [-1,1]) {
    lock(strands,shade,[s*0.282,0.213,-0.244],[s*0.37,0.015,-0.282],[s*0.361,-0.132,-0.23],0.084);
    lock(strands,hair,[s*0.279,0.207,-0.257],[s*0.344,0.018,-0.318],[s*0.315,racer ? -0.06 : -0.162,-0.305],0.053);
    lock(strands,light,[s*0.267,0.182,-0.313],[s*0.315,0.116,-0.347],[s*0.322,-0.066,-0.327],0.012);
    if (!racer) {
      head.rod("#1c1e38",[s*0.26,-0.103,0.311],[s*0.32,-0.11,0.431],0.105,undefined,24);
      head.rod("#ffca6e",[s*0.299,-0.11,0.39],[s*0.328,-0.113,0.449],0.096,undefined,24);
    }
  }
  return { fringe: strands.group(), tails: racer ? [] : [-1,1].map(s=>ponytail(strands,s)) };
}
