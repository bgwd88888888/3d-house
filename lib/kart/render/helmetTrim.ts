import { MeshStandardMaterial, RingGeometry } from "three";
import { RACERS } from "../racers";
import { shell } from "./coachwork";
import { canvasMap, type Parts, type surfaces } from "./geometry";
import { brow, type Panels } from "./helmetShell";

type Finish = ReturnType<typeof surfaces>;
const rear = Math.PI;
const ink = "#0a0f20";

// Printed underneath the clearcoat. The three marks read differently even
// when the helmet only occupies a few dozen pixels in the chase camera.
function insignia(racer: number, trim: string) {
  const map = canvasMap(512,256,ctx=>{
    ctx.translate(256,128);
    for (const s of [-1,1]) {
      ctx.save();
      ctx.scale(s,1);
      for (let i=0;i<3;i++) {
        ctx.fillStyle = i ? trim : "#fff7e9";
        ctx.beginPath();
        ctx.moveTo(77-i*4,-19+i*31);
        ctx.lineTo(247-i*48,-67+i*44);
        ctx.lineTo(215-i*42,-34+i*41);
        ctx.lineTo(76-i*6,5+i*30);
        ctx.fill();
      }
      ctx.restore();
    }
    const patch = new Path2D("M0-111L86-65L75 42Q65 78 0 111Q-64 78-75 42L-86-65Z");
    ctx.fillStyle = ink;
    ctx.fill(patch);
    ctx.strokeStyle = "#ffe9ba";
    ctx.lineWidth = 6;
    ctx.stroke(patch);
    ctx.fillStyle = RACERS[racer].color;
    if (!racer) {
      for (let i=0; i<5; i++) {
        ctx.fill(new Path2D("M0-10Q-37-35-11-63L0-53L11-63Q37-35 0-10Z"));
        ctx.rotate(Math.PI*0.4);
      }
      ctx.fillStyle = "white";
      ctx.fill(new Path2D("M0-27L7-7L26 0L7 7L0 27L-7 7L-26 0L-7-7Z"));
    } else if (racer === 1) {
      ctx.fill(new Path2D("M-61-45L0-12L61-45L44 4L0 37L-44 4Z"));
      ctx.fillStyle = "white";
      ctx.fill(new Path2D("M-39 11L0 44L39 11L0 71ZM0-75L21-43L0-22L-21-43Z"));
    } else {
      ctx.fill(new Path2D("M-9-68A61 61 0 1 0 58 17A55 55 0 0 1-9-68Z"));
      ctx.fillStyle = "white";
      ctx.fill(new Path2D("M20-64L30-27L57-21L29-13L17 14L10-13L-15-21L10-30Z"));
    }
  });
  return new MeshStandardMaterial({map,alphaTest:0.43,roughness:0.31,metalness:0.25});
}

function earLock(parts: Parts,m: Finish,s: number,trim: string,accent: string) {
  const center = (x: number): [number,number,number] => [s*x,-0.012,-0.116];
  const rings = [[0.138,0.149,0.479,trim],[0.11,0.137,0.484,ink],[0.052,0.071,0.515,trim]] as const;
  for (const [inner,outer,x,color] of rings) {
    parts.add(new RingGeometry(inner,outer,32),color,center(x),undefined,[0,s*rear/2,0],m.metal);
  }
  for (let i=0; i<8; i++) {
    const a = i*rear/4;
    parts.add(new RingGeometry(0.118,0.132,4,1,a,0.486),i%2 ? accent : trim,
      center(0.485),undefined,[0,s*rear/2,0],i%2 ? m.bright : m.metal);
  }
  parts.rod(ink,center(0.519),center(0.524),0.021,m.metal,6);
  parts.rod("#d8edff",center(0.524),center(0.527),0.012,m.bright,6);
}

export function helmetTrim(parts: Parts, panel: Panels, m: Finish, racer: number, trim: string) {
  const accent = RACERS[racer].color;
  panel(ink,m.rubber,1.205,5.078,a=>brow(a)-0.018,a=>brow(a)+0.025,0.011,1);
  const side = (a: number) => Math.abs(Math.sin(a));
  const line = (a: number) => 0.302 + 0.079*side(a) - 0.062*Math.sin(a)**2;
  panel(ink,m.rubber,1.57,4.713,a=>-0.242+side(a)*0.045,a=>line(a)+0.076,0.017,9);
  panel(trim,m.metal,1.61,4.67,a=>line(a)+0.047,a=>line(a)+0.081,0.022,1);
  panel(accent,m.bright,1.89,4.394,a=>line(a)-0.019,a=>line(a)+0.018,0.023,1);
  panel("white",insignia(racer,trim),rear-0.417,rear+0.417,-0.163,0.321,0.026,10);
  for (const s of [-1,1]) {
    earLock(parts,m,s,trim,accent);
    const strip = (a: number, b: number, y: number, h: number, bright: boolean) => {
      const center = rear+s*(a+b)/2;
      const curve = (t: number) => y + 0.293*Math.cos(t)**2;
      panel(bright ? accent : trim, bright ? m.bright : m.metal,center-(b-a)/2,center+(b-a)/2,curve,t=>curve(t)+h,0.026,2);
    };
    strip(0.462,1.39,-0.158,0.041,false);
    for (let i = 0; i < 4; i++) strip(0.483+i*0.155,0.586+i*0.155,-0.271,0.062,true);
    const center = rear+s*0.362;
    panel(ink,m.rubber,center-0.166,center+0.166,-0.744,-0.424,0.014,5);
    for (let i=0;i<3;i++) {
      const y = -0.688+i*0.086;
      panel(i===2 ? accent : "#6a728d",i===2 ? m.bright : m.metal,center-0.142,center+0.142,y,y+0.028,0.02,1);
    }
    const rise = [0.318,0.442,0.383][racer];
    shell(parts,trim,[[0.189,0.236*s,0.39,0.025,0.023],[0.303,0.27*s,0.363,0.071,0.042],
      [0.449,0.297*s,rise,0.049,0.067],[0.5,0.304*s,rise+0.032,0.015,0.015]],m.metal);
    if (racer === 2) {
      const x = s*0.394;
      shell(parts,ink,[[-0.116,x,0.069,0.081,0.097],[0.117,x,0.116,0.141,0.184],
        [0.311,s*0.444,0.242,0.078,0.093],[0.449,s*0.496,0.329,0.015,0.016]],m.metal);
      parts.rod(accent,[x,0.067,0.12],[s*0.488,0.314,0.444],0.009,m.bright,6);
    }
  }
}
