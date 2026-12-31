import { BufferGeometry, Float32BufferAttribute, MeshLambertMaterial } from "three";
import { canvasMap, type Parts } from "./geometry";
import { faceDepth, faceWidth } from "./portrait";

function makeup(ctx: CanvasRenderingContext2D, racer: number) {
  const soft = !racer;
  ctx.translate(430,430);
  const glow = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+"00");
    ctx.fillStyle = g;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  };
  const tone = ctx.createRadialGradient(0,46,40,0,17,365);
  tone.addColorStop(0,soft ? "#fff2df" : "#ffe7ce");
  tone.addColorStop(0.68,soft ? "#ffd6bc" : "#ffcca9");
  tone.addColorStop(1,"#bf6f6a");
  ctx.fillStyle = tone;
  ctx.fillRect(-430,-430,860,860);
  for (const s of [-1,1]) {
    ctx.save();
    ctx.scale(s,1);
    glow(164,-48,104,soft ? "#d8536555" : "#a55b5356");
    glow(215,97,96,soft ? "#ff647bad" : "#ed716451");
    glow(187,75,40,"#fff2dc62");
    if (soft) {
      ctx.strokeStyle = "#bd3d533d";
      ctx.lineWidth = 3;
      for (let i=0; i<3; i++) {
        ctx.beginPath();
        ctx.moveTo(187+16*i,89);
        ctx.lineTo(181+16*i,101);
        ctx.stroke();
      }
    }
    ctx.fillStyle = soft ? "#70223a" : "#303050";
    ctx.fill(new Path2D(soft ? "M61-92Q132-154 222-110Q145-135 61-92" : "M57-78L221-123L212-107Q118-78 73-68Z"));
    ctx.fillStyle = "#9a424531";
    ctx.fill(new Path2D(soft ? "M79-34Q115-106 213-70Q118-96 79-34" : "M80-28Q132-74 216-68Q124-61 80-28"));
    ctx.restore();
  }
  glow(0,102,34,"#ec826d99");
  glow(3,87,14,"#fff9e0c2");
  glow(0,187,54,"#d870683b");
  ctx.fillStyle = "#ae584d99";
  ctx.fill(new Path2D("M-11 108Q-4 114 9 108Q1 120-11 108"));
  ctx.fillStyle = "#81283e";
  ctx.fill(new Path2D(soft ? "M-56 154Q0 180 56 154Q3 217-56 154" : "M-51 161Q1 179 59 147Q5 190-51 161"));
  if (soft) {
    ctx.fillStyle = "#ff8f91";
    ctx.fill(new Path2D("M-20 179Q4 173 23 179Q4 189-20 179"));
  }
  glow(0,194,11,"#fffbe4a9");
}

export function face(parts: Parts, racer: number) {
  const vertices: number[] = [], uv: number[] = [], index: number[] = [];
  const rows = parts.compact ? 20 : 42, cols = parts.compact ? 28 : 58;
  for (let i = 0; i <= rows; i++) {
    const y = -0.364 + 0.693*i/rows;
    for (let j = 0; j <= cols; j++) {
      const x = Math.sin((j/cols-0.5)*Math.PI) * faceWidth(y);
      vertices.push(x,y,faceDepth(x,y));
      uv.push(0.5-x/0.86,0.5+y/0.86);
      if (!i || !j) continue;
      const k = i*(cols+1)+j;
      index.push(k-cols-2,k-1,k-cols-1,k-1,k,k-cols-1);
    }
  }
  const skin = new BufferGeometry();
  skin.setAttribute("position",new Float32BufferAttribute(vertices,3));
  skin.setAttribute("uv",new Float32BufferAttribute(uv,2));
  skin.setIndex(index);
  skin.computeVertexNormals();
  const map = canvasMap(860,860,ctx=>makeup(ctx,racer));
  const material = new MeshLambertMaterial({
    map, color: "#cab2a6", emissive: "#ffe5d4", emissiveMap: map, emissiveIntensity: 0.59,
  });
  parts.add(skin,"white",undefined,undefined,undefined,material);
}
