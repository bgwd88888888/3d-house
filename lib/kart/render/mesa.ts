import { CylinderGeometry, DodecahedronGeometry, MeshLambertMaterial, PlaneGeometry, Vector3 } from "three";
import { canvasMap, Parts, randomSource, type XYZ } from "./geometry";
import { butte } from "./mesaFormations";
import { saguaro } from "./saguaro";
import { surfaceMap } from "./surfaceMap";
import { weather } from "./passWeather";
import { flock } from "./worlds/wildlife";
import { arches, railway } from "./railway";
import { align } from "./road";
import { sandDrift } from "./sandDrift";
import { sides, type Scenery } from "./scenery";
import { shoulderSite, stone as weatheredStone } from "./rockyShoulder";

const stone = new DodecahedronGeometry();
const fragments = [weatheredStone(17, "#773723", "#df7b3d"), weatheredStone(83, "#aa4f29", "#ffbe71"),
  weatheredStone(47, "#5f3935", "#b75936")];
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
      vec2 layer = vec2(bed.x + bed.z*.68, bed.y + sin(bed.z*.21)*.42 + sin(bed.x*.084)*.72);
      vec3 grain = texture2D(rock,layer*vec2(.042,.128)).rgb;
      float shelf = layer.y + grain.r*.43 + bed.x*.014;
      float vein = abs(fract(shelf*.24)-.5);
      float strata = abs(fract(shelf*.83)-.5);
      float fine = (1.-smoothstep(.012,.074,strata)) * (1.-smoothstep(.02,.27,fwidth(shelf)));
      vec3 drift = mix(vec3(.74,.57,.49),vec3(1.),smoothstep(.01,.095,vein));
      drift += vec3(.28,.18,.08) * (1.-smoothstep(.018,.06,abs(vein-.11)));
      diffuseColor.rgb *= drift * (1.-.22*fine) * (.58+grain*.98);
    `);
  };
  return material;
}

function outcrop(world: Scenery, rock: MeshLambertMaterial, radius: number, height: number) {
  const { shape, colors, plateau } = butte(radius, height);
  world.parts.add(shape, colors, undefined, undefined, undefined, rock);
  return plateau;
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
        if (track.nearFork(d, s, 24)) continue;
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
    const plateau = outcrop(world, rock, r, h);
    if (plateau && i % 8 === 0) turbine(world, x, z, h - 13);
    if (i % 31 === 0) parts.finish(root);
  }
  for (const [x, z] of [[83, -71], [-64, -54], [-125, 42], [366, 75], [119, -214], [67, 163]]) {
    if (clear(x, z, 14)) derrick(world, x, z);
  }
  mine(world);
  weather(world);
  flock(world,"#744137","#36223a",623,1.348);
  parts.finish(root);
  const drift = sandDrift(world);
  for (let d = 40; d < track.length - 37; d += 9) {
    const p = track.at(d);
    const inTube = track.inTunnel(d);
    if (track.onBridge(d)) continue;
    for (const s of sides) {
      if (track.nearFork(d, s)) continue;
      const site = shoulderSite(track, p, s, 5.8 + random() * 1.4, 7);
      if (!site) continue;
      parts.root.copy(site);
      const cluster = Math.sin(d * .064 + s * 1.48) + random();
      if (!inTube && cluster < .06) {
        if (random() < .21 && !track.nearFlight(d)) drift?.(parts.root.clone(), 2.5);
        if (random() > .58) saguaro(world);
      } else {
        const count = cluster > 1 ? 5 : 3;
        for (let k = 0; k < count; k++) {
          const { shape, colors } = fragments[(d + k + s) % 3];
          const r = k ? .31 + random() * 1.03 : 1.27 + random() * 2.52;
          parts.add(shape, colors, [s * (k ? random() * 3 - 2.6 : .65), k ? .34 : -1, (random()-.5) * (k ? 8 : 3)],
            [r, r * (.64 + random() * .76), r * 1.33], [random()*.38, random()*3, -.19 * s]);
        }
      }
      if (inTube || (random() < 0.56 && Math.abs(d - 95) > 21)) {
        const origin = new Vector3().setFromMatrixPosition(align(p, s * (p.width + 12)));
        if (inTube ? track.nearBranch(origin.x, origin.z, 11) : !clear(origin.x, origin.z, 7)) continue;
        parts.root.makeRotationY(-p.heading).setPosition(origin.x, p.y - 21, origin.z);
        const relief = inTube ? 43 + random() * 25 : 24 + (1 + Math.sin(d * .042 + s)) * 6.5 + random() ** 2 * 24;
        outcrop(world, rock, 8.1 + random() * 2, relief);
      }
    }
    if ((d - 40) % 144 === 0) parts.finish(root);
  }
  parts.finish(root);
}
