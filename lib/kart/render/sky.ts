import {
  BackSide, ClampToEdgeWrapping, Color, DirectionalLight, EquirectangularReflectionMapping, Fog, HemisphereLight, Mesh,
  MirroredRepeatWrapping, NoColorSpace, PCFShadowMap, Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3, type WebGLRenderer,
} from "three";
import type { CircuitId } from "../circuits";
import { canvasMap } from "./geometry";
import { surfaceMap } from "./surfaceMap";
import { horizonUV, nightRace } from "./themes";

const LIGHT = {
  bay: {
    top: "#1262d4", horizon: "#99eaff", fog: "#bfebfc", sun: "#fff0cf",
    sky: "#e0f3ff", bottom: "#aab8d1", direction: [-82, 110, -47], power: 2.33,
  },
  mesa: {
    top: "#624887", horizon: "#ffb565", fog: "#ffb379", sun: "#ffdb99",
    sky: "#ffe2db", bottom: "#f39b77", direction: [55, 58, -91], power: 2.69,
  },
  maple: {
    top: "#4963aa", horizon: "#ffc682", fog: "#ffc48b", sun: "#ffe2aa",
    sky: "#fff0d9", bottom: "#ed997a", direction: [74, 48, -98], power: 2.44,
  },
  frost: {
    top: "#0c65ae", horizon: "#a1e4ff", fog: "#c5ebff", sun: "#fff0e2",
    sky: "#c9e8ff", bottom: "#9ab3d7", direction: [-92, 108, -39], power: 2.29,
  },
  lantern: {
    top: "#0a1233", horizon: "#865299", fog: "#52477e", sun: "#afc5ff",
    sky: "#a6c1ff", bottom: "#a379ae", direction: [41, 95, -71], power: 1.69,
  },
  metro: {
    top: "#140d48", horizon: "#713bba", fog: "#482678", sun: "#9aabff",
    sky: "#c6caff", bottom: "#916bec", direction: [-74, 85, 30], power: 1.89,
  },
  bayan: {
    top: "#1189cb", horizon: "#ffe7b5", fog: "#8f9787", sun: "#fff0bc",
    sky: "#fff8dc", bottom: "#abc380", direction: [72, 76, -94], power: 2.27,
  },
  abyss: {
    top: "#06badc", horizon: "#12668e", fog: "#136b90", sun: "#99faff",
    sky: "#99eaff", bottom: "#417bd9", direction: [-42, 128, -34], power: 1.93,
  },
  celestial: {
    top: "#3baadc", horizon: "#fff6e9", fog: "#feece1", sun: "#fff3cf",
    sky: "#fffbf9", bottom: "#949cde", direction: [87, 98, -37], power: 2.32,
  },
  caldera: {
    top: "#220e2b", horizon: "#ff7143", fog: "#994452", sun: "#ffceb5",
    sky: "#c4c4ed", bottom: "#ff6136", direction: [64, 84, -59], power: 2.07,
  },
  ruins: {
    top: "#2a87bb", horizon: "#b3e9dc", fog: "#b1dcd6", sun: "#fff2c1",
    sky: "#e5fcfd", bottom: "#7fba8b", direction: [47, 123, -33], power: 2.3,
  },
  orbit: {
    top: "#0a0b28", horizon: "#35387a", fog: "#333969", sun: "#fff4fd",
    sky: "#b6d7ff", bottom: "#7e6afa", direction: [89, 50, -85], power: 2.15,
  },
};

function skyDome(theme: CircuitId) {
  const palette = LIGHT[theme];
  const clouds = surfaceMap("clouds", 94);
  clouds.colorSpace = NoColorSpace;
  const horizon = surfaceMap(theme, 94, "skies");
  horizon.wrapS = MirroredRepeatWrapping;
  horizon.wrapT = ClampToEdgeWrapping;
  const mat = new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: {
      topColor: { value: new Color(palette.top) }, bottomColor: { value: new Color(palette.horizon) },
      clouds: { value: clouds }, panorama: { value: horizon },
      horizon: { value: new Vector2(...horizonUV[theme]) },
      night: { value: theme === "metro" || theme === "lantern" }, sunset: { value: theme === "mesa" || theme === "maple" },
      alpine: { value: theme === "lantern" },
      ridge: { value: theme === "frost" ? 2 : theme === "maple" || theme === "lantern" ? 1 : 0 },
      lightDir: { value: new Vector3(...palette.direction).normalize() },
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.);
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: `
      varying vec3 direction;
      uniform vec3 topColor, bottomColor, lightDir;
      uniform sampler2D clouds, panorama;
      uniform vec2 horizon;
      uniform bool night, sunset, alpine;
      uniform float ridge;
      float hash(vec2 p){
        vec3 p3 = fract(vec3(p.xyx)*.1031);
        p3 += dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      vec3 atmosphere(vec3 d){
        float h = clamp(d.y,0.,1.);
        float l = clamp(dot(d,lightDir),0.,1.);
        vec3 base = mix(bottomColor,topColor,pow(h,.55));
        base += vec3(1.,.82,.66) * (pow(l,8.)*.25+pow(l,128.)*.7+smoothstep(.997,.998,l));
        vec2 p = d.xz / (h+.065) * 1.6;
        vec2 uv = p * .084;
        float n = texture2D(clouds, uv).r;
        if (night) {
          float star = hash(floor(p*23.));
          base += vec3(.65,.83,1.) * step(.996,star)*smoothstep(.07,.5,h);
          base += vec3(.22,.04,.15) * pow(1.-h,7.);
          float ribbon = h-.44-.126*sin(3.1*d.x+.53)-.063*sin(6.74*d.z);
          base += vec3(.016,.31,.29)*exp(-17.*abs(ribbon))*(.42+.58*n);
          base += vec3(.22,.031,.47)*exp(-12.*abs(ribbon+.067));
          vec3 delta = d-normalize(vec3(.46,.38,-1.));
          float radius = length(delta);
          base += vec3(.252,.135,.36)*exp(-radius*4.6);
          vec3 moon = mix(vec3(.41,.22,.92),vec3(.89,.99,1.),smoothstep(-.14,.085,delta.y));
          base = mix(base,moon,1.-smoothstep(.136,.138,radius));
          float rings = length(vec2(delta.x+delta.z*.45,(delta.y-.212*delta.x)*5.));
          if (alpine) {
            base = mix(mix(bottomColor,topColor,pow(h,.49)),vec3(.96,.94,1.),1.-smoothstep(.066,.068,radius));
            base += vec3(.32,.39,.74)*exp(-radius*12.)+vec3(.55)*step(.997,star)*smoothstep(.07,.5,h);
          } else base += vec3(1.,.247,.52)*(1.-smoothstep(.002,.007,abs(rings-.236)))*step(-.04,delta.z);
          base += vec3(.11,.045,.16)*smoothstep(.4,.72,n)*(1.-smoothstep(.09,.36,h));
        } else {
          float sunward = texture2D(clouds, uv + lightDir.xz*.018).r;
          float cloud = smoothstep(.405,.57,n) * smoothstep(.02,.19,h);
          float edge = clamp(.46 + (n-sunward)*2.9 + l*.5,0.,1.);
          vec3 shade = sunset ? vec3(.58,.16,.21) : vec3(.56,.74,.96);
          vec3 glow = sunset ? vec3(1.,.73,.39) : vec3(1.,.99,.965);
          base = mix(base, mix(shade,glow,edge), cloud);
          if (sunset) {
            float disc = dot(d,normalize(vec3(.234,.263,-1.)));
            base += vec3(1.,.42,.1)*pow(max(0.,disc),32.);
            base += vec3(1.,.84,.42)*smoothstep(.992,.9926,disc);
          }
        }
        if (ridge > .5 && h < .45) {
          vec2 az = normalize(d.xz);
          float tex = noise(az*42.)*.039 + noise(az*97.)*.012;
          float m = noise(az*7.)*.15 + abs(noise(az*14.)-.5)*.17 + tex;
          float line = ridge > 1.5 ? m*1.37 : m;
          float cliff = noise(az*39. + h*7.);
          vec3 rock = mix(topColor,bottomColor,.35+cliff*.38);
          if (ridge > 1.5 && h > line*.7 + cliff*.09 - .04) rock = mix(vec3(.54,.72,.94),vec3(.95),cliff);
          vec3 distant = mix(rock,bottomColor,.15+.48*(1.-smoothstep(0.,line,h)));
          if (alpine) distant = vec3(.066,.05,.185)*(.66+cliff*.62);
          base = mix(base,distant,1.-smoothstep(line-.002,line,h));
        }
        return base;
      }
      void main(){
        vec3 d = normalize(direction);
        vec3 color;
        if (textureSize(panorama, 0).x < 2) {
          color = atmosphere(d);
        } else {
          float u = atan(d.x, -d.z) * .318309886 + horizon.y;
          float v = asin(clamp(d.y, -.9999, .9999)) * .998 + horizon.x;
          // Differentiate the unwrapped azimuth so crossing north never selects
          // a blurry mip level, even during a very fast change of heading.
          vec2 slope = vec2(-d.z, d.x) * .318309886 / max(.005, dot(d.xz,d.xz));
          vec2 dx = vec2(dot(slope, dFdx(d.xz)), dFdx(v));
          vec2 dy = vec2(dot(slope, dFdy(d.xz)), dFdy(v));
          color = textureGrad(panorama, vec2(u, v), dx, dy).rgb;
          color = mix(color, topColor, smoothstep(.875, 1.045, v));
          color = mix(bottomColor * .48, color, smoothstep(-.08, .113, v));
        }
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  });
  mat.addEventListener("dispose", () => { clouds.dispose(); horizon.dispose(); });
  const sky = new Mesh(new SphereGeometry(570, 32, 16), mat);
  sky.frustumCulled = false;
  // Let the depth test reject sky fragments already covered by opaque scenery.
  sky.renderOrder = 20;
  return sky;
}

function reflectionMap(id: CircuitId) {
  const map = canvasMap(512, 256, ctx => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    const night = nightRace(id);
    gradient.addColorStop(0, night ? "#151152" : "#448ada");
    gradient.addColorStop(0.29, night ? "#8768ff" : "#bfdefe");
    gradient.addColorStop(0.34, night ? "#343065" : "#54618a");
    gradient.addColorStop(0.405, night ? "#bb97ff" : "#f8ffff");
    gradient.addColorStop(0.432, night ? "#32184c" : "#252a3e");
    gradient.addColorStop(0.52, "#252b48");
    gradient.addColorStop(0.697, night ? "#381949" : "#636c83");
    gradient.addColorStop(1, "#101325");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 256);
    for (const x of [-18,110,238,366,494]) {
      ctx.fillStyle = night ? "#5bcaff" : "#fbffff";
      ctx.fillRect(x,48,76,8);
      ctx.fillRect(x,58,76,2);
      ctx.fillStyle = "#0b0b1b";
      ctx.fillRect(x+37,67,52,27);
    }
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = night && i % 2 === 0 ? "#18edff" : "#ffffff";
      ctx.fillRect(i * 43, 82 + 14 * Math.cos(i), 26, 10);
      ctx.fillStyle = "#111225";
      ctx.fillRect(i * 43 + 21, 110, 14, 23);
      ctx.fillStyle = night && i % 2 === 0 ? "#ff58bd" : "#cce7ff";
      ctx.fillRect(i * 43 + 2, 132, 29, 4);
    }
    // Softbox streaks curve across the shoulders as the body turns.
    for (let i = 0; i < 4; i++) {
      const x = 128 * i;
      const edge = ctx.createLinearGradient(x, 0, x + 109, 0);
      edge.addColorStop(0, "#ffffff00");
      edge.addColorStop(0.53, night ? "#76faff" : "#fcffff");
      edge.addColorStop(1, night ? "#b475ff00" : "#dfedff00");
      ctx.fillStyle = edge;
      ctx.beginPath();
      ctx.moveTo(x, 86);
      ctx.lineTo(x + 109, 45);
      ctx.lineTo(x + 109, 67);
      ctx.lineTo(x, 89);
      ctx.fill();
      ctx.fillRect(x, 118, 109, 5);
      ctx.fillRect(x, 126, 109, 1.5);
      ctx.fillStyle = night ? (i % 2 ? "#ff279f" : "#24ccff") : (i % 2 ? "#91cbff" : "#ffdc99");
      ctx.fillRect(x + 3, 107, 71, 3);
    }
  });
  map.mapping = EquirectangularReflectionMapping;
  return map;
}

export function lighting(scene: Scene, renderer: WebGLRenderer, theme: CircuitId) {
  const p = LIGHT[theme];
  const night = nightRace(theme);
  scene.background = new Color(p.horizon);
  scene.environment = reflectionMap(theme);
  scene.environmentIntensity = 0.83;
  const horizon = theme === "abyss" ? 282 : theme === "lantern" ? 495 :
    theme === "orbit" || theme === "celestial" || theme === "bayan" ? 650 :
    theme === "maple" || theme === "frost" || theme === "ruins" ? 548 : night ? 355 : 422;
  const fog = new Fog(p.fog, 61, horizon);
  scene.fog = fog;
  function viewDistance(detail: number) {
    fog.far = horizon * detail;
    return fog.far + 24;
  }
  const hemi = new HemisphereLight(p.sky, p.bottom, night ? 1.64 : 1.63);
  const sun = new DirectionalLight(p.sun, p.power);
  const direction = new Vector3(...p.direction);
  sun.position.copy(direction);
  sun.castShadow = true;
  const { shadow } = sun;
  shadow.mapSize.set(1536, 1536);
  shadow.normalBias = 0.038;
  shadow.bias = -0.00018;
  shadow.radius = 2.5;
  const cam = shadow.camera;
  Object.assign(cam, { left: -43, right: 43, top: 43, bottom: -43, near: 2, far: 290 });
  cam.updateProjectionMatrix();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const rim = new DirectionalLight(theme === "abyss" ? "#73efff" : theme === "caldera" ? "#ff753c" : night ? "#ff48ae" : "#afd9ff", night ? 1.75 : 0.67);
  rim.position.set(20, 10, 93);
  scene.add(hemi, sun, sun.target, rim, skyDome(theme));
  function setResolution(ultra: boolean) {
    const size = Math.min(renderer.capabilities.maxTextureSize, ultra ? 2560 : 1536);
    if (shadow.mapSize.x === size) return;
    shadow.map?.dispose();
    shadow.map = null;
    shadow.mapSize.set(size, size);
    shadow.needsUpdate = true;
  }
  return { sun, direction, rim, hemi, viewDistance, setResolution };
}
