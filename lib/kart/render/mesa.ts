import { CylinderGeometry, DodecahedronGeometry, IcosahedronGeometry, MeshLambertMaterial, PlaneGeometry, Vector3 } from "three";
import { canvasMap, Parts, randomSource, type XYZ } from "./geometry";
import { surfaceMap } from "./surfaceMap";
import { weather } from "./passWeather";
import { flock } from "./worlds/wildlife";
import { arches, railway } from "./railway";
import { align } from "./road";
import { sides, type Scenery } from "./scenery";

const stone = new DodecahedronGeometry();
const pebble = new IcosahedronGeometry();
const stratum = ["#b3533c", "#de7341", "#ec9661", "#c85433", "#d46535", "#f5ad66"];
const iron = "#414052";
const yellow = "#ffad12";

function sandstone() {
  const random = randomSource(227);
  const map = canvasMap(1024, 192, ctx => {
    ctx.fillStyle = "#fff7ee";
    ctx.fillRect(0, 0, 1024, 192);
    for (let i = 0; i < 136; i++) {
      const a = random() * 1024;
      const y = random() * 192;
      const length = 35 + random() * 282;
      const h = 0.7 + random() ** 4 * 16;
      ctx.fillStyle = i%3 ? "#81342029" : "#ffecce96";
      ctx.beginPath();
      ctx.moveTo(a, y);
      ctx.lineTo(a + length * 0.6, y - 3.2);
      ctx.lineTo(a + length, y + 2);
      ctx.lineTo(a + length * 0.19, y + h);
      ctx.fill();
    }
    for (let k = 0; k < 12; k++) {
      const x = random() * 1024;
      ctx.fillStyle = "#64392b5c";
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x+3, 0);
      ctx.lineTo(x+8, 31);
      ctx.lineTo(x+2, 43);
      ctx.lineTo(x-4, 109);
      ctx.lineTo(x-1, 42);
      ctx.lineTo(x+5, 30);
      ctx.fill();
    }
    const g = ctx.createLinearGradient(0, 0, 0, 192);
    g.addColorStop(0, "#ffd197bb");
    g.addColorStop(0.08, "#ffffff00");
    g.addColorStop(0.89, "#ab564522");
    g.addColorStop(1, "#73352c73");
    ctx.fillStyle = g;
    ctx.fillRect(0,0,1024,192);
  });
  const rock = surfaceMap("basalt");
  const material = new MeshLambertMaterial({ map, vertexColors: true });
  material.addEventListener("dispose",()=>rock.dispose());
  material.onBeforeCompile=shader=>{
    shader.uniforms.rock = { value:rock };
    shader.vertexShader = "varying vec3 bed;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n bed = position;");
    shader.fragmentShader = "varying vec3 bed;uniform sampler2D rock;\n"+shader.fragmentShader.replace("#include <map_fragment>",`
      #include <map_fragment>
      vec2 layer = vec2(bed.x+bed.z*.68,bed.y+sin(bed.z*.21)*.42);
      vec3 grain = texture2D(rock,layer*vec2(.031,.114)).rgb;
      float split = abs(fract(layer.y*.77+grain.r*.32+bed.x*.014)-.5);
      float seam = smoothstep(.025,.088,split);
      diffuseColor.rgb *= (.81+.19*seam)*(.46+grain*1.03);
    `);
  };
  return material;
}

function outcrop(world: Scenery, rock: MeshLambertMaterial, radius: number, height: number) {
  const { parts, random } = world;
  let y = -0.12 * height;
  let r = radius;
  const total = 6 + Math.floor(random() * 4);
  for (let k = 0; k < total; k++) {
    const h = k === total - 1 ? height - y : (height - y) / (total - k) * (0.48 + random());
    const top = r * (0.82 + random() * 0.21);
    const layer = new CylinderGeometry(top, r, h + 0.64, 12, 2);
    const pos=layer.getAttribute("position");
    for (let j=0;j<pos.count;j++) {
      const x=pos.getX(j), z=pos.getZ(j), dy=pos.getY(j);
      const a=Math.atan2(x,z);
      const erosion=0.919+0.044*Math.sin(a*3+height)+0.037*Math.sin(a*8+r)+0.027*Math.cos(dy*0.64+5*a);
      pos.setXYZ(j,x*erosion,dy+0.153*Math.sin(a*3.0)+0.087*Math.cos(a*7.0),z*erosion);
    }
    layer.computeVertexNormals();
    const tint = k === total - 1 ? "#ffc081" : stratum[Math.floor(random() * 6)];
    parts.add(layer, tint, [0, y + h / 2, 0], [1, 1, 0.84], [0, 0.08 * random(), 0], rock);
    y += h;
    r = top * (k === total - 2 ? 1.16 : 0.94 + random() * 0.119);
  }
}

function turbine(world: Scenery, x: number, z: number, y: number) {
  const { parts, root, lit, animations, random } = world;
  const height = 31 + random() * 12;
  parts.root.makeRotationY(0.86).setPosition(x, y, z);
  parts.add(new CylinderGeometry(0.89, 2.01, height, 12), "#ffeeda", [0, height / 2, 0]);
  parts.box(iron, [0, height, 0], [3.75, 3.1, 6.22]);
  const rotor = new Parts(lit);
  for (let i = 0; i < 3; i++) {
    rotor.root.makeRotationZ(i * 2.0944);
    rotor.box("#fff2dc", [0, 8.72, 0], [1.415, 17.58, 0.515], [0, -0.32, -0.035]);
    rotor.box("#ee441d", [0.312, 16.01, 0], [1.44, 1.31, 0.524], [0, -0.32, -0.035]);
  }
  rotor.rod("#e74a20", [0, 0, -0.45], [0, 0, 2.32], 1.94);
  const node = rotor.group();
  node.position.set(x + 2.59, y + height, z + 2.31);
  node.rotation.order = "YXZ";
  node.rotation.y = 0.86;
  root.add(node);
  animations.push(t => { node.rotation.z = -t * 0.72 + x; });
}

function cactus({ parts, random }: Scenery) {
  const h = 3 + random() * 3.36;
  const green = random() < 0.5 ? "#398859" : "#42755a";
  parts.rod(green, [0, 0, 0], [0, h, 0], 0.405, undefined, 8);
  parts.add(stone, green, [0, h, 0], [0.4, 0.46, 0.4]);
  for (const s of sides) {
    const top = h * (0.67 + random() * 0.34);
    const elbow = top - h * 0.34;
    parts.rod(green, [0, elbow, 0], [s * 1.27, elbow, 0], 0.252, undefined, 7);
    parts.rod(green, [s * 1.14, elbow - 0.19, 0], [s * 1.14, top, 0], 0.311, undefined, 7);
    parts.add(stone, "#ff5641", [s * 1.14, top, 0], [0.36, 0.259, 0.36]);
  }
}

function derrick(world: Scenery, x: number, z: number) {
  const { parts, neon } = world;
  parts.root.makeTranslation(x, -4, z);
  for (const s of sides) {
    for (const t of sides) {
      const point = (i: number): XYZ => [s * (9 - i), i * 8, t * (9 - i)];
      parts.rod(iron, point(0), point(7), 0.55, undefined, 6);
      for (let i = 0; i < 7; i++) {
        const [a, b, c] = point(i + 1);
        parts.rod(iron, point(i), [-a, b, c], 0.208, undefined, 4);
        parts.rod(iron, point(i), [a, b, -c], 0.208, undefined, 4);
        if (t > 0) parts.rod(yellow, [a, b, c], [a, b, -c], 0.272, undefined, 4);
        if (s > 0) parts.rod(yellow, [a, b, c], [-a, b, c], 0.272, undefined, 4);
      }
    }
  }
  parts.box(iron, [0, 57, 0], [7, 1.86, 7]);
  parts.box("#ff431e", [0, 58.24, 0], [1.2, 1.6, 1.2], undefined, neon);
}

function mine(world: Scenery) {
  const { parts, neon, track } = world;
  for (const [a, b] of track.circuit.tunnels) {
    for (let d = a * track.length; d < b * track.length; d += 12) {
      const p = track.at(d);
      parts.root.copy(align(p));
      for (const s of sides) {
        parts.box("#753d29", [s * (p.width + 1.6), 4, 0], [1.36, 12, 1.55]);
        parts.box(yellow, [s * (p.width + 0.79), 4.2, 0], [0.294, 2.35, 1.69]);
        parts.rod("#ffb52b", [s * 6.75, 7.13, 0], [s * 6.75, 7.13, -11.963], 0.31, neon);
      }
      parts.box("#743928", [0, 9.19, 0], [p.width * 2 + 4.2, 0.944, 1.55]);
      parts.add(stone, "#aa4929", [0, 15, 0], [21, 5.24, 11]);
    }
  }
}

export function emberPass(world: Scenery) {
  const { parts, track, random, root, clear } = world;
  const rock = sandstone();
  railway(world);
  arches(world, rock);
  parts.root.identity();
  parts.add(new PlaneGeometry(1800, 1800), "#e29756", [0, -8, 0], undefined, [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 305; i++) {
    const x = random() * 1160 - 485;
    const z = random() * 1120 - 582;
    const r = random() * 35 + 13;
    if (!clear(x, z, r)) continue;
    parts.root.makeRotationY(random() * Math.PI).setPosition(x, -9, z);
    const h = 33 + random() * 97;
    outcrop(world, rock, r, h);
    if (i % 8 === 0) turbine(world, x, z, h - 10);
    if (i % 31 === 0) parts.finish(root);
  }
  for (const [x, z] of [[83, -71], [-64, -54], [-125, 42], [366, 75], [119, -214], [67, 163]]) {
    if (clear(x, z, 14)) derrick(world, x, z);
  }
  mine(world);
  weather(world);
  flock(world,"#744137","#36223a",623,1.348);
  parts.finish(root);
  for (let d = 40; d < track.length - 37; d += 9) {
    const p = track.at(d);
    const inTube = track.inTunnel(d);
    if (track.onBridge(d)) continue;
    for (const s of sides) {
      parts.root.copy(align(p, s * (p.width + 5.67), -2.71));
      if (random() > 0.7) cactus(world);
      parts.add(stone, "#b64b2c", [s * 0.8, -1.29, 0], [3, 3.324, 5.36]);
      for (let k = 0; k < 3; k++) parts.add(pebble, k % 2 ? "#b89c50" : "#78804a",
        [s * (random() * 2.14 - 2.61), 0.22, random() * 7 - 3], [0.93, 1.01, 1.24]);
      if (inTube || (random() < 0.56 && Math.abs(d - 95) > 21)) {
        const origin = new Vector3().setFromMatrixPosition(align(p, s * (p.width + 12)));
        if (!inTube && !clear(origin.x, origin.z, 7)) continue;
        parts.root.makeRotationY(-p.heading).setPosition(origin.x, p.y - 21, origin.z);
        outcrop(world, rock, 9.6, (inTube ? 44 : 23) + random() * 23);
      }
    }
    if ((d - 40) % 144 === 0) parts.finish(root);
  }
  parts.finish(root);
}
