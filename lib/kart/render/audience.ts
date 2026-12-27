import { DoubleSide, MeshBasicMaterial } from "three";
import { canvasMap, randomSource } from "./geometry";

// A full row of fans on each tier replaces hundreds of little box meshes in the sun pass.
export function spectators(palette: string[]) {
  const rand = randomSource(174);
  const shirts = ["#f0f9ff", ...palette, "#ff526a", "#ffc535", "#384581", "#9fef83"];
  const skin = ["#ffc790","#eb9b73","#83452b","#ffd9b9"];
  const pick = (colors: string[]) => colors[Math.floor(rand()*colors.length)];
  const map = canvasMap(2048, 144, ctx => {
    const disk = (x: number, y: number, r: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    ctx.lineCap = "round";
    for (let i = 0; i < 42; i++) {
      const shirt = pick(shirts), face = pick(skin);
      const x = (i + 0.5)*2048/42, y = 50 + 29*rand();
      for (const s of [-1,1]) {
        const h = rand() > 0.64 ? y - rand()*28 : y + 46;
        ctx.strokeStyle = shirt;
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(x + s*11,y+26);
        ctx.lineTo(x + s*25,h);
        ctx.stroke();
        disk(x + 25*s,h-3,6,face);
      }
      ctx.fillStyle = shirt;
      ctx.beginPath();
      ctx.roundRect(x-19, y+13, 38, 90, 15);
      ctx.fill();
      disk(x,y,19,"#282045");
      disk(x,y+4,15,face);
      disk(x-6,y+4,2.1,"#291929");
      disk(x+6,y+4,2.1,"#291929");
      const cap = rand() < 0.55 ? shirt : "#362737";
      ctx.fillStyle = cap;
      ctx.beginPath();
      ctx.arc(x,y-2,19,Math.PI,Math.PI*2);
      ctx.fill();
      ctx.fillRect(x-21,y-6,44,5);
      ctx.fillStyle = "#ffffffa8";
      ctx.fillRect(x-10,y+32,18,4);
    }
  });
  return new MeshBasicMaterial({ map, alphaTest: 0.45, side: DoubleSide, vertexColors: true });
}
