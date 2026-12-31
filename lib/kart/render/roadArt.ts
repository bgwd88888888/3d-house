import { DoubleSide, MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, RepeatWrapping, ShaderMaterial } from "three";
import type { CircuitId } from "../circuits";
import type { Track } from "../track";
import { canvasMap, randomSource } from "./geometry";
import { engraved } from "./worlds/guardrail";
import { roadLight } from "./roadLight";
import { groundMap, surfaceMap } from "./surfaceMap";
import { galleryWalls } from "./galleryWalls";
import { railPanels } from "./railPanels";
import { elevated, nightRace } from "./themes";

const lane = { bay: "#16c2eb", mesa: "#ff782f", metro: "#19f5ff", maple: "#ffc457", frost: "#36bbff", lantern: "#ff728a",
  bayan: "#ffdb4e", abyss: "#04ffff", celestial: "#f9dc81", caldera: "#ff741e", ruins: "#40ffb8", orbit: "#72b4ff" };
const rail = { bay: "#1465cb", mesa: "#ae3221", metro: "#9925e5", maple: "#b83822", frost: "#1679b7", lantern: "#77305a",
  bayan: "#1f7657", abyss: "#142963", celestial: "#b82731", caldera: "#53363a", ruins: "#046456", orbit: "#392e77" };
const terrain: Partial<Record<CircuitId, string>> = { frost: "#c6def6", maple: "#916c43", lantern: "#343856",
  bay: "#86cf64", bayan: "#adc460", caldera: "#462831", ruins: "#407556" };

function neonReflection() {
  const map = canvasMap(512, 512, c => {
    c.fillStyle = "#100d25";
    c.fillRect(0, 0, 512, 512);
    c.save();
    c.scale(1, 2);
    for (const s of [0, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = s ? 476 : 36;
        const y = 44 + i * 85;
        const g = c.createRadialGradient(x, y, 0, x, y, 73);
        g.addColorStop(0, s ? "#1d99cb" : "#b228a4");
        g.addColorStop(0.43, s ? "#204798" : "#811c7a");
        g.addColorStop(1, "#100d2500");
        c.fillStyle = g;
        c.fillRect(0, 0, 512, 256);
      }
    }
    c.restore();
    const random = randomSource(201);
    for (let i = 0; i < 850; i++) {
      const s = i % 2;
      const x = s ? 447 : 65;
      const spread = random() ** 2 * 105;
      c.fillStyle = s ? "#28eaff27" : "#ff31a636";
      c.fillRect(x + (s ? -1 : 1) * spread, random() * 512, random() * 4, 1 + random() * 24);
    }
  });
  map.wrapT = RepeatWrapping;
  return map;
}

function asphalt(id: CircuitId) {
  const night = nightRace(id);
  const fallback = canvasMap(256, 384, ctx => {
    ctx.scale(0.25, 0.25);
    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    const center = id === "maple" ? "#60616a" : id === "frost" ? "#698197" : id === "lantern" ? "#3b4569" : night ? "#414066" : id === "bay" ? "#747789" : "#847779";
    const edge = night ? "#232142" : "#4e505f";
    for (const [n, c] of [[0, edge], [0.18, center], [0.82, center], [1, edge]] as const) grad.addColorStop(n, c);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1536);
    for (const s of [0, 1]) {
      ctx.save();
      ctx.translate(s * 1024, 0);
      ctx.scale(s ? -1 : 1, 1);
      ctx.fillStyle = night ? "#282051" : "#323e54";
      ctx.fillRect(0, 0, 96, 1536);
      ctx.fillStyle = lane[id];
      ctx.fillRect(25, 0, 42, 1536);
      ctx.fillRect(78, 0, 4, 1536);
      ctx.fillStyle = night ? "#74f6ff84" : "#ffffff52";
      for (let i = 0; i < 24; i++) ctx.fillRect(113, 64 * i, i % 4 ? 8 : 33, 3);
      ctx.fillStyle = "#f9faff";
      ctx.fillRect(94, 0, 7, 1536);
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#f6faff" : night ? "#fc41b9" : "#f94732";
        ctx.fillRect(30, 64 * i, 34, 64);
        ctx.fillStyle = "#1e203436";
        ctx.fillRect(30, 64 * i, 34, 2);
      }
      ctx.fillStyle = night ? "#9ac3ffb3" : "#ebecf5bb";
      for (let i = 0; i < 3; i++) ctx.fillRect(370, 512 * i, 6, 192);
      ctx.restore();
    }
    if (id === "maple" || id === "lantern" || id === "frost") {
      ctx.fillStyle = id === "frost" ? "#ffbd5dcc" : "#ffc155c2";
      ctx.fillRect(502, 0, 5, 1536);
      ctx.fillRect(517, 0, 5, 1536);
    }
  });
  const map = surfaceMap(id, fallback);
  map.anisotropy = 8;
  const urban = id === "metro" || id === "lantern";
  const specular = id === "caldera" ? "#b2562c" : id === "abyss" ? "#3792a7" : night ? "#655d94" : "#222637";
  return new MeshPhongMaterial({ name: "pavement", map, side: DoubleSide, shininess: night ? 36 : 8,
    specular, emissive: urban ? "#ffffff" : 0, emissiveMap: urban ? neonReflection() : null });
}

function fasteners(c: CanvasRenderingContext2D, spacing: number) {
  const shade = c.createLinearGradient(0, 0, 0, 128);
  shade.addColorStop(0, "#030819a3");
  shade.addColorStop(0.12, "#ffffff12");
  shade.addColorStop(0.48, "#ffffff00");
  shade.addColorStop(0.83, "#060c254a");
  shade.addColorStop(1, "#040817d9");
  c.fillStyle = shade;
  c.fillRect(0, 0, 1024, 128);
  for (let x = 0; x < 1024; x += spacing) {
    c.fillStyle = "#152343";
    c.fillRect(x, 0, 16, 128);
    c.fillStyle = "#8998b4";
    c.fillRect(x + 2, 2, 9, 100);
    c.fillStyle = "#ffffffad";
    c.fillRect(x + 2, 2, 2, 100);
    for (const y of [15, 84]) {
      c.fillStyle = "#22314a";
      c.fillRect(x + 4, y, 6, 7);
      c.fillStyle = "#e4efef";
      c.fillRect(x + 5, y, 4, 3);
    }
  }
}

function barrier(id: CircuitId) {
  const map = railPanels(id, rail[id], lane[id], c => {
    if (engraved(c,id,rail[id],lane[id])) {
      fasteners(c,512);
      return;
    }
    if (id === "maple" || id === "frost" || id === "lantern" || id === "bayan") {
      const g = c.createLinearGradient(0, 0, 0, 128);
      for (const [t, color] of [[0, "#d6e3e9"], [.18, "#909ab1"], [.33, "#f4f5f3"], [.55, "#7c8699"], [.65, "#f5f6ff"], [1, "#505974"]] as const) g.addColorStop(t, color);
      c.fillStyle = g;
      c.fillRect(0, 0, 1024, 128);
      c.fillStyle = "#3c465a";
      c.fillRect(0, 99, 1024, 29);
      for (let i = 0; i < 3; i++) {
        const x = 1024 * i / 3;
        c.fillStyle = rail[id];
        c.fillRect(x + 17, 10, 64, 48);
        c.fillStyle = "#ffda55";
        c.fillRect(x + 25, 17, 48, 34);
        c.fillStyle = "#ff981f";
        for (let k = 0; k < 6; k++) c.fillRect(x + 26 + k * 8, 18, 3, 32);
        c.fillStyle = "#fffbd0";
        c.fillRect(x + 27, 19, 44, 9);
        c.fillStyle = "#192948";
        c.fillRect(x + 96, 56, 219, 13);
        c.fillStyle = lane[id];
        for (let k = 0; k < 7; k++) c.fillRect(x + 100 + 30*k, 59, 26, 6);
      }
      fasteners(c, 1024 / 3);
      return;
    }
    c.fillStyle = id === "metro" ? "#252249" : "#f3f8fe";
    c.fillRect(0, 0, 1024, 128);
    c.fillStyle = rail[id];
    c.fillRect(0, 0, 504, 128);
    c.fillStyle = "#fff";
    c.font = "italic 1000 81px Arial";
    c.fillText("VOLT", 194, 87);
    for (let i = 0; i < 12; i++) {
      if (i % 2 === Math.floor(i / 4) % 2) continue;
      const row = Math.floor(i / 4);
      c.fillRect(99 + i % 4 * 21 - row * 5, 24 + row * 21, 21, 21);
    }
    c.fillStyle = lane[id];
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      const x = 506 + i * 58;
      c.moveTo(x, 0);
      c.lineTo(x + 37, 0);
      c.lineTo(x + 114, 128);
      c.lineTo(x + 77, 128);
      c.fill();
    }
    c.fillStyle = "#15243f";
    c.fillRect(0, 101, 1024, 27);
    c.fillStyle = "#ffffff";
    c.fillRect(0, 13, 1024, 4);
    c.fillRect(0, 95, 1024, 3);
    c.fillStyle = rail[id];
    c.fillRect(862, 30, 114, 48);
    c.fillStyle = "#fcfdff";
    for (let i = 0; i < 5; i++) c.fillRect(868 + i * 21, 36, 15, 36);
    fasteners(c, 512);
  });
  map.wrapS = RepeatWrapping;
  return new MeshLambertMaterial({ map, side: DoubleSide, emissive: id === "metro" ? "#22153c" : 0 });
}

export function arrowArt(ramp: boolean) {
  const map = canvasMap(512, 1024, c => {
    c.scale(2, 2);
    const grad = c.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, ramp ? "#ffcc33" : "#4dfff5");
    grad.addColorStop(0.58, ramp ? "#ff6900" : "#0577ec");
    grad.addColorStop(1, ramp ? "#eb4317" : "#0361fa");
    c.fillStyle = grad;
    c.fillRect(0, 0, 256, 512);
    c.fillStyle = "#09236342";
    for (let i = 0; i < 128; i++) c.fillRect(0, 4*i, 256, 1);
    for (const x of [0, 238]) {
      c.fillStyle = "#131d39";
      c.fillRect(x, 0, 18, 512);
      c.fillStyle = ramp ? "#ffcc36" : "#0deaff";
      for (let i = 0; i < 16; i++) c.fillRect(x + 3, 32*i, 12, 27);
      c.fillStyle = "#ffffff";
      c.fillRect(x + 8, 0, 2, 512);
    }
    c.shadowBlur = 25;
    c.shadowColor = ramp ? "#ffcd00" : "#61ffff";
    c.fillStyle = "#fff";
    for (let i = 0; i < 3; i++) {
      const y = i * 153 + 29;
      c.beginPath();
      c.moveTo(26, y + 68);
      c.lineTo(128, y);
      c.lineTo(230, y + 68);
      c.lineTo(230, y + 128);
      c.lineTo(128, y + 60);
      c.lineTo(26, y + 128);
      c.fill();
      c.beginPath();
      c.moveTo(26, y + 143);
      c.lineTo(128, y + 75);
      c.lineTo(230, y + 143);
      c.strokeStyle = "#ffffffad";
      c.lineWidth = 4;
      c.stroke();
    }
  });
  return new MeshBasicMaterial({ map, side: DoubleSide, vertexColors: true });
}

export function tunnelLight(id: CircuitId) {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3,
    side: DoubleSide, uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      uniform float time;
      void main(){
        float edge = abs(st.x-.5)*2.;
        float light = pow(.5+.5*cos(st.y*6.28318), 5.);
        ${id === "bay" || id === "abyss" ? `
          vec2 p = vec2(st.x*14.,st.y*9.);
          p += .72*sin(p.yx*1.8+time);
          float shine = abs(sin(p.x + time) + sin(p.y - time*.83));
          float sun = .26*(1.-smoothstep(.06,.5,shine));
          vec3 color = vec3(.0,.12,.34) + vec3(.14,.58,.68)*(sun + light*edge*.28);
          gl_FragColor = vec4(color,.52);
        ` : id === "mesa" || id === "caldera" || id === "bayan" || id === "maple" || id === "lantern" ? `
          vec3 color = vec3(.062,.02,.016) + vec3(.95,.27,.032)*light*edge*edge;
          gl_FragColor = vec4(color,.37);
        ` : `
          vec3 color = ${id === "frost" ? "mix(vec3(.19,.6,1.),vec3(.63,.99,1.),st.x)" :
            id === "ruins" || id === "celestial" ? "mix(vec3(.04,.8,.6),vec3(.99,.67,.19),st.x)" :
            "mix(vec3(.92,.008,.29),vec3(.08,.59,1.),st.x)"};
          gl_FragColor = vec4(color,light * edge * .48);
        `}
        #include <colorspace_fragment>
      }`,
  });
}

export function roadArt(track: Track, clock: { value: number }) {
  const { id } = track.circuit;
  const surface = asphalt(id);
  roadLight(surface, id, clock);
  const night = nightRace(id);
  return {
    asphalt: surface, barrier: barrier(id),
    stripe: new MeshBasicMaterial({ color: lane[id], side: DoubleSide }),
    rim: new MeshBasicMaterial({ color: id === "metro" || id === "lantern" ? "#f632ec" : lane[id], side: DoubleSide }),
    structure: new MeshLambertMaterial({ color: id === "caldera" ? "#422732" : night ? "#29224d" : "#485777", side: DoubleSide }),
    grounds: new MeshLambertMaterial({ name: "shoulder", map: elevated(id) ? null : groundMap(track), color: terrain[id] ?? "#d88a53", side: DoubleSide }),
    tunnel: galleryWalls(track, lane[id]),
  };
}
