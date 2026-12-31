import * as T from "three"
import type { Arena } from "../battle/maps"
import { seaShader } from "./exterior"
import { bitmap, type Palette } from "./kit"

const daylight = {
  port:   { direction:[-39,47,23], strength:3.23, haze:.012, sky:0xd4e8ff, bounce:0xbfa388 },
  sand:   { direction:[41,46,-24], strength:3.56, haze:.016, sky:0xcce9ff, bounce:0xe09466 },
  snow:   { direction:[-30,42,-40],strength:3.19, haze:.014, sky:0xbed6ff, bounce:0xcbdef4 },
  neon:   { direction:[-27,57,18], strength:1.05, haze:.025, sky:0x778bff, bounce:0xb15683 },
  garden: { direction:[-43,39,19], strength:3.38, haze:.014, sky:0xffeddb, bounce:0xab765c },
  villa:  { direction:[51,26,-22], strength:4.12, haze:.015, sky:0xffcfbd, bounce:0xd5977c }
} as const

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
  const light=daylight[theme]
  const sunPosition=new T.Vector3(...light.direction)
  scene.fog = new T.FogExp2(fog, light.haze)
  scene.background = new T.Color(sky)
  scene.environmentIntensity = neon ? .18 : .30
  const skyMat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: {
      sunlight: { value:sunPosition.clone().normalize() }, sunColor: { value:new T.Color(sun) },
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
      uniform vec3 sunlight;
      uniform vec3 sunColor;
      ${seaShader}
      void main(){
        vec3 p = normalize(vPosition);
        float drift=sin(seconds*.015)*.011*smoothstep(.04,.43,p.y);
        float u = abs(fract(atan(p.x,p.z) / 6.283185 + .123+drift)*2.-1.);
        float v = asin(p.y)*.86+(row == 0. ? .093 : .045);
        vec3 c = texture2D(atlas,vec2(u*.996+.002,(row+clamp(v,.01,.99))/3.)).rgb;
        if (water && p.y<0.) c = mix(c,sea(p,u),smoothstep(0.,.012,-p.y));
        if (row==1. && p.y<0.) c = mix(c,vec3(.53,.63,.77),smoothstep(0.,.046,-p.y));
        c = mix(c,tint,smoothstep(.74,1.,v));
        if(dark) c = c * vec3(.014,.016,.045) + vec3(.005,.004,.03);
        else {
          float sunDot=clamp(dot(p,sunlight),0.,1.);
          float glow=.13*pow(sunDot,7.)+.37*pow(sunDot,140.)+1.75*pow(sunDot,2500.);
          c+=sunColor*glow;
        }
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }
    `
  })
  const dome = new T.Mesh(new T.SphereGeometry(135,48,24),skyMat)
  dome.renderOrder = -100
  scene.add(dome)
  const key = new T.DirectionalLight(sun,light.strength)
  key.position.copy(sunPosition)
  key.castShadow = true
  const edge = detail === 2 ? 4096 : detail === 1 ? 2048 : 1024
  key.shadow.mapSize.set(edge,edge)
  Object.assign(key.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: .2, far: 135 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias = -.00025
  key.shadow.normalBias = .032
  key.shadow.radius = 1.25
  scene.add(key,new T.HemisphereLight(light.sky,light.bounce,neon ? 1.28 : 1.13))
  return { key, dome }
}
