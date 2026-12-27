import * as T from "three"
import type { Arena } from "../battle/maps"
import { seaShader } from "./exterior"
import { bitmap, type Palette } from "./kit"

export function environment() {
  const map = bitmap(512,256,c => {
    const gradient = c.createLinearGradient(0,0,0,256)
    for (const [n,col] of [[0,"#a6c6f4"],[.36,"#fafafa"],[.51,"#899baa"],[.55,"#2a2b33"],[1,"#7d7971"]] as const)
      gradient.addColorStop(n,col)
    c.fillStyle = gradient
    c.fillRect(0,0,512,256)
    c.fillStyle = "white"
    c.fillRect(36,34,50,90)
    c.fillRect(265,55,10,108)
    c.fillRect(375,92,100,19)
  })
  map.mapping = T.EquirectangularReflectionMapping
  return map
}

export function atmosphere(scene: T.Scene, map: Arena, palette: Palette, detail: number) {
  const { theme, fog, sun, sky } = map.zone
  const neon = theme === "neon", warm = theme === "villa"
  scene.fog = new T.FogExp2(fog, neon ? .025 : .012)
  scene.background = new T.Color(sky)
  scene.environmentIntensity = neon ? .18 : .34
  const skyMat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: {
      seconds: { value:0 }, water: { value:warm || theme==="port" },
      atlas: { value: palette.image("sky") }, row: { value: warm ? 0 : theme === "snow" ? 1 : 2 },
      tint: { value: new T.Color(sky) }, dark: { value: neon }
    },
    vertexShader: `
      varying vec3 vPosition;
      void main(){
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec3 vPosition;
      uniform sampler2D atlas;
      uniform float row;
      uniform vec3 tint;
      uniform bool dark;
      uniform bool water;
      uniform float seconds;
      ${seaShader}
      void main(){
        vec3 p = normalize(vPosition);
        float u = abs(fract(atan(p.x,p.z) / 6.283185 + .123)*2.-1.);
        float v = asin(p.y)*.86+(row == 0. ? .093 : .045);
        vec3 c = texture2D(atlas,vec2(u*.996+.002,(row+clamp(v,.01,.99))/3.)).rgb;
        if (water && p.y<0.) c = mix(c,sea(p,u),smoothstep(0.,.012,-p.y));
        if (row==1. && p.y<0.) c = mix(c,vec3(.53,.63,.77),smoothstep(0.,.046,-p.y));
        c = mix(c,tint,smoothstep(.74,1.,v));
        if(dark) c = c * vec3(.014,.016,.045) + vec3(.005,.004,.03);
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }
    `
  })
  const dome = new T.Mesh(new T.SphereGeometry(135,48,24),skyMat)
  dome.renderOrder = -100
  scene.add(dome)
  const key = new T.DirectionalLight(sun,neon ? 1.05 : warm ? 3.45 : 2.68)
  key.position.set(-33,warm ? 24 : 52,25)
  key.castShadow = true
  const edge = detail === 2 ? 4096 : detail === 1 ? 2048 : 1024
  key.shadow.mapSize.set(edge,edge)
  Object.assign(key.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: .2, far: 135 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias = -.00025
  key.shadow.normalBias = .032
  key.shadow.radius = 1.25
  scene.add(key,new T.HemisphereLight(neon ? 0x778bff : 0xe1edff, warm ? 0xd5a787 : neon ? 0xb15683 : 0xab9b92, neon ? 1.28 : 1.19))
  return { key, dome }
}
