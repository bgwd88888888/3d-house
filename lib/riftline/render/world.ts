import * as T from "three"
import type { SceneFrame } from "../replay"
import { weapons } from "../catalog"
import { bearing, distance, floorAt, origin } from "../battle/geometry"
import type { Match, Point } from "../battle/types"
import { buildArena } from "./arena"
import { actorBatch } from "./actorBatch"
import { arenaShading } from "./occlusion"
import { disposeTree, Palette } from "./kit"
import { environment } from "./light"
import { fieldWeapons } from "./guns"
import { meleeWeapon } from "../meleeCatalog"
import { copyArm } from "./arms"
import { fragModel } from "./frag"
import { gait } from "./gait"
import { copyLeg } from "./legs"
import { pose, soldier } from "./soldier"
import { operatorFor } from "./operators"
import { weather } from "./weather"
import { firstPerson } from "./viewmodel"
import { effects, flareTexture } from "./effects"

export function createRenderer(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference:"high-performance" })
  renderer.autoClear = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  return renderer
}

export function createWorld(renderer: T.WebGLRenderer, game: Match, quality: number, skin=0,
  roles:readonly (number|undefined)[]=[], viewerId=0) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(70,1,.049,200)
  const palette = new Palette(), env = environment(), flare = flareTexture()
  scene.environment = env
  const { dome, key, wet } = buildArena(scene,game.map,palette,quality)
  const shade = quality ? arenaShading(scene,game.map) : undefined
  const looks=game.fighters.map(p=>operatorFor(p.team,p.id,roles[p.id]))
  const knifeOnly=game.rules.mode===2
  const fp = firstPerson(env,flare,skin,game.map,key,quality,looks[viewerId],game.rules.mode)
  const gear = new Palette()
  const templates = new Map<number,ReturnType<typeof soldier>>()
  const guns = fieldWeapons(gear,game.rules.mode)
  const players = game.fighters.map(p=>{
    const look=looks[p.id]
    const template = templates.get(look.id) ?? soldier(gear,look)
    templates.set(look.id,template)
    const root = template.root.clone(true)
    const copy = (obj: T.Object3D) => root.children[template.root.children.indexOf(obj)] as T.Group
    const body = copy(template.body)
    const gun = body.children[template.body.children.indexOf(template.gun)] as T.Group
    for (const item of guns) gun.add(item.clone())
    if (quality) root.traverse(obj=>{
      if (obj instanceof T.Mesh && !obj.material.transparent) obj.castShadow=true
    })
    return { root, body, head:copy(template.head), gun, knifeOnly, support:copyArm(template.support,body), grip:copyArm(template.grip,body),
      shadow:copy(template.shadow) as unknown as typeof template.shadow, step:gait(p.id),
      left:copyLeg(template.left,copy(template.left.top)), right:copyLeg(template.right,copy(template.right.top)) }
  })
  const actors=actorBatch(scene,players.map(model=>model.root))
  const fx = effects(scene,flare,game.map)
  const particles = weather(scene,game.map,quality)
  const frag = fragModel(gear)
  const grenades = game.fighters.map(()=>{
    const obj = frag.clone()
    scene.add(obj)
    return obj
  })
  const vector = new T.Vector3()
  let tilt = 0, shake = 0, previousY = 0
  let width = 0, height = 0, zoom = 1
  let nextShadow = -1, viewer = -1
  function resize() {
    const w = innerWidth, h = innerHeight
    const density = quality===2 ? Math.max(2,devicePixelRatio) : devicePixelRatio
    const dpr = Math.min(density,[1,1.5,2.5][quality], Math.sqrt([1550000,3700000,8400000][quality]/(w*h)),renderer.capabilities.maxTextureSize/Math.max(w,h))
    width = w
    height = h
    renderer.setPixelRatio(dpr)
    renderer.setSize(width,height,false)
    camera.aspect = width/height
  }
  function draw(id: number, dt: number, frame:SceneFrame=game, inspecting=false) {
    if (viewer!==id) {
      viewer=id
      previousY=tilt=shake=0
      zoom=1
      if (quality) nextShadow=-1
      fx.clear()
      fp.reset()
    }
    if (width!==innerWidth || height!==innerHeight) resize()
    const p = frame.fighters[id], time = frame.time
    fx.update(dt)
    particles(time,dt)
    for(const q of frame.fighters) {
      const model = players[q.id]
      pose(model,q,dt)
      if (q.id === id || (q.team===p.team && distance(q,p)<.76)) model.root.visible = false
    }
    for(const e of frame.events) {
      fx.emit(e,frame.fighters[e.from],e.from===id,players[e.from]?.gun)
      if (e.type==="hit" && e.target===id) {
        const angle=bearing(p,frame.fighters[e.from]).yaw-p.yaw
        shake=Math.sin(angle)*Math.min(.048,.014+(e.value??0)*.00057)
      }
      if (e.type==="blast" && e.pos) {
        const force=Math.max(0,1-distance(p,e.pos)/9)
        shake+=force*.038*(Math.sin(bearing(p,e.pos).yaw-p.yaw)>0?1:-1)
      }
      if (e.type==="parry" && (e.from===id || e.target===id)) {
        shake=e.from===id ? -.016 : .038
        if (e.target===id) fp.lower(.29)
      }
      if (e.from!==id) continue
      if (e.type==="shot") {
        fp.fireGun(e.weapon!)
      }
      if (e.type==="hit" && e.melee!==undefined) {
        shake=(p.knifeSide||1)*meleeWeapon(e.melee).impact*(p.knifeHeavy?1:.7)
      }
      if (e.type==="slash") fp.strike(!!e.heavy,e.side)
      if (e.type==="throw") fp.lower(.5)
      if (e.type==="spawn") { fp.reset(); shake=0 }
      if (e.type==="swap" || e.type==="spawn") fp.lower(.25)
    }
    grenades.forEach((obj,i)=>{
      const g = frame.frags[i]
      obj.visible = !!g
      if (g) {
        const floor=floorAt(g.x,g.z,game.map.solids)
        obj.position.set(g.x,Math.max(g.y,floor+.101),g.z)
        obj.rotation.set(9*g.life,g.owner+4*g.life,5*g.life)
      }
    })
    const eye = origin(p)
    const f = Math.min(1,p.speed/6)
    const target = p.hp ? eye.y : p.y+.43
    previousY = !previousY || Math.abs(target-previousY)>1.6 ? target :
      previousY+(target-previousY)*(1-Math.exp(-(p.hp ? 27 : 5)*dt))
    camera.position.set(p.x,previousY+(p.aim?0:Math.sin(time*16)*.024*f),p.z)
    tilt += ((p.hp ? 0 : -.34)-tilt)*(1-Math.exp(-dt*4))
    camera.rotation.set(p.pitch+p.recoil,-p.yaw,tilt+shake*(p.aim?.42:1),"YXZ")
    const aim = p.aim && p.hp ? 1/weapons[p.gun].zoom : p.sprint ? 1.09 : 1
    zoom += (aim-zoom)*(1-Math.exp(-dt*24))
    camera.fov = T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(camera.aspect<1.2?39.5:34))*zoom))
    camera.updateProjectionMatrix()
    actors.update(camera,game.map.solids)
    dome.position.copy(camera.position)
    dome.material.uniforms.seconds.value=time
    shake *= Math.exp(-dt*12)
    wet?.render(renderer,camera)
    if (time>=nextShadow) {
      renderer.shadowMap.needsUpdate = true
      nextShadow = quality ? time+(quality===2?.014:.03) : Infinity
    }
    renderer.clear()
    renderer.render(scene,camera)
    return fp.draw(renderer,p,dt,time,camera,inspecting,looks[id])
  }
  function project(point: Point) {
    vector.copy(point).project(camera)
    if (vector.z>1 || vector.z<0) return null
    return { x: (vector.x+1)*width/2, y: (1-vector.y)*height/2 }
  }
  function dispose() {
    actors.dispose()
    shade?.dispose()
    wet?.dispose()
    key.shadow.dispose()
    fp.dispose()
    fx.dispose()
    dome.material.uniforms.atlas.value.dispose()
    disposeTree(scene)
    disposeTree(fp.scene)
    env.dispose()
    flare.dispose()
    renderer.renderLists.dispose()
  }
  return { draw, project, dispose, ready: Promise.all([palette.ready(),gear.ready(),fp.ready]) }
}
