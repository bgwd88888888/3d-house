import {
  BackSide, Color, DirectionalLight, EquirectangularReflectionMapping, Fog, HemisphereLight, Mesh,
  PCFShadowMap, Scene, ShaderMaterial, SphereGeometry, Vector3, type WebGLRenderer,
} from "three";
import type { CircuitId } from "../circuits";
import { canvasMap } from "./geometry";

const LIGHT = {
  bay: {
    top: "#1262d4", horizon: "#99eaff", fog: "#bfebfc", sun: "#fff0cf",
    sky: "#e0f3ff", bottom: "#aab8d1", direction: [-82, 110, -47], power: 2.33,
  },
  mesa: {
    top: "#466bc7", horizon: "#ffc68a", fog: "#ffc69e", sun: "#ffe3a2",
    sky: "#ffeff8", bottom: "#f49d82", direction: [90, 79, -78], power: 2.46,
  },
  metro: {
    top: "#140d48", horizon: "#713bba", fog: "#482678", sun: "#9aabff",
    sky: "#aaa7ff", bottom: "#9264de", direction: [-74, 85, 30], power: 1.56,
  },
};

function skyDome(theme: CircuitId) {
  const palette = LIGHT[theme];
  const mat = new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: {
      topColor: { value: new Color(palette.top) }, bottomColor: { value: new Color(palette.horizon) },
      night: { value: theme === "metro" }, lightDir: { value: new Vector3(...palette.direction).normalize() },
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.);
      }`,
    fragmentShader: `
      varying vec3 direction;
      uniform vec3 topColor, bottomColor, lightDir;
      uniform bool night;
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
      void main(){
        vec3 d = normalize(direction);
        float h = clamp(d.y,0.,1.);
        float l = clamp(dot(d,lightDir),0.,1.);
        vec3 base = mix(bottomColor,topColor,pow(h,.55));
        base += vec3(1.,.82,.66) * (pow(l,8.)*.25+pow(l,128.)*.7+smoothstep(.997,.998,l));
        vec2 p = d.xz / (h+.065) * 1.6;
        if (night) {
          float star = hash(floor(p*23.));
          base += vec3(.65,.83,1.) * step(.996,star)*smoothstep(.07,.5,h);
          base += vec3(.22,.04,.15) * pow(1.-h,7.);
        } else {
          float n = noise(p)*.55 + noise(p*2.5)*.28 + noise(p*5.1)*.12 + noise(p*11.)*.05;
          float cloud = smoothstep(.48,.69,n) * smoothstep(.02,.24,h);
          base = mix(base, mix(vec3(.72,.85,1.),vec3(1.),smoothstep(.54,.72,n)), cloud);
        }
        gl_FragColor = vec4(base, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new Mesh(new SphereGeometry(570, 32, 16), mat);
  sky.frustumCulled = false;
  sky.renderOrder = -20;
  return sky;
}

function reflectionMap(id: CircuitId) {
  const map = canvasMap(512, 256, ctx => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    const night = id === "metro";
    gradient.addColorStop(0, night ? "#151152" : "#448ada");
    gradient.addColorStop(0.39, night ? "#9968ff" : "#e6faff");
    gradient.addColorStop(0.52, "#252b48");
    gradient.addColorStop(1, night ? "#3a3679" : "#8992ad");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = night && i % 2 === 0 ? "#18edff" : "#ffffff";
      ctx.fillRect(i * 43, 82 + 14 * Math.cos(i), 26, 10);
      ctx.fillStyle = "#111225";
      ctx.fillRect(i * 43 + 21, 110, 14, 23);
      ctx.fillStyle = night && i % 2 === 0 ? "#ff58bd" : "#cce7ff";
      ctx.fillRect(i * 43 + 2, 132, 29, 4);
    }
  });
  map.mapping = EquirectangularReflectionMapping;
  return map;
}

export function lighting(scene: Scene, renderer: WebGLRenderer, theme: CircuitId) {
  const p = LIGHT[theme];
  const night = theme === "metro";
  scene.background = new Color(p.horizon);
  scene.environment = reflectionMap(theme);
  scene.environmentIntensity = 0.83;
  scene.fog = new Fog(p.fog, 61, night ? 315 : 386);
  const hemi = new HemisphereLight(p.sky, p.bottom, night ? 1.27 : 1.63);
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
  const rim = new DirectionalLight(night ? "#ff48ae" : "#afd9ff", night ? 1.75 : 0.67);
  rim.position.set(20, 10, 93);
  scene.add(hemi, sun, sun.target, rim, skyDome(theme));
  return { sun, direction, rim, hemi };
}
