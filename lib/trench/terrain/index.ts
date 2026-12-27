import {
  DoubleSide, MeshStandardMaterial, RepeatWrapping, Scene, SRGBColorSpace, Texture, TextureLoader, Vector2,
} from "three";
import { barriers } from "./barricades";
import { Batch } from "./batch";
import { addStubble, desolation } from "./debris";
import { addPuddles, soil } from "./soil";
import { distressedLinen, parapet } from "./trench";
import { village } from "./village";

export { groundY } from "./earth";

function surface(name: string, relief: number) {
  const loader = new TextureLoader();
  const texture = (suffix: string) => {
    const map = loader.load(`./terrain/${name}${suffix}.webp`);
    map.wrapS = map.wrapT = RepeatWrapping;
    map.anisotropy = 4;
    if (!suffix) map.colorSpace = SRGBColorSpace;
    return map;
  };
  return new MeshStandardMaterial({
    map: texture(""), normalMap: texture("-n"), normalScale: new Vector2(relief, relief),
    roughness: 0.86, vertexColors: true, side: DoubleSide,
  });
}

export function createTerrain(scene: Scene, horizon: Texture) {
  const earth = new Batch();
  const wood = new Batch();
  const metal = new Batch();
  const walls = new Batch();
  const cloth = new Batch();
  const bark = new Batch();
  const grass = new Batch();
  const grit = new Batch();
  soil(earth);
  parapet(cloth, wood, metal);
  barriers(wood, metal);
  village(walls, wood);
  desolation(grit, bark, grass);

  const stone = surface("stone", 0.72);
  const mud = surface("soil", 0.83);
  earth.add(scene, "Shell craters", mud, false);
  wood.add(scene, "Timber", surface("oak", 0.86));
  metal.add(scene, "Wire and fittings", new MeshStandardMaterial({
    vertexColors: true, roughness: 0.58, metalness: 0.42, side: DoubleSide,
  }));
  walls.add(scene, "Houses", stone);
  cloth.add(scene, "Earth bags", distressedLinen(surface("linen", 1.42), mud.map));
  bark.add(scene, "Burned trees", surface("bark", 0.75));
  grit.add(scene, "Shrapnel and gravel", stone, false);
  const sway = addStubble(scene, grass);
  const ripple = addPuddles(scene, horizon, mud);
  return {
    update(time: number) {
      sway(time);
      ripple(time);
    },
  };
}
