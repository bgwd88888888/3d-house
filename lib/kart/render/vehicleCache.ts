import { colorsFor } from "../paint";
import { disposeTree } from "./geometry";
import { rest } from "./suspension";
import { buildKart } from "./vehicle";

function entry(model: number, scheme: number, racer: number, mobileRace: boolean) {
  const { paint, trim } = colorsFor(model, scheme);
  const kart = buildKart(model, paint, model + 1, { trim, racer, mobileRace });
  const casters = new Set<number>();
  kart.root.traverse(part => { if (part.castShadow) casters.add(part.id); });
  return { kart, casters };
}

// A player model belongs to this cache across scene changes. Opponents belong
// to the race and are disposed with its actors.
export class VehicleCache {
  private readonly models = new Map<string, ReturnType<typeof entry>>();

  constructor(private readonly touch = false) {}

  acquire(model: number, scheme: number, racer: number, racing: boolean) {
    const mobileRace = this.touch && racing;
    const key = [model, scheme, racer, mobileRace].join("/");
    const existing = this.models.get(key);
    this.models.delete(key);
    // Release spare paint variants before allocating the race buffers.
    this.trim(racing ? 0 : 2);
    const item = existing ?? entry(model, scheme, racer, mobileRace);
    this.models.set(key, item);
    const { kart, casters } = item;
    kart.root.traverse(part => {
      part.layers.set(0);
      part.castShadow = !racing && casters.has(part.id);
    });
    kart.special.reset();
    kart.load = rest;
    kart.lastTime = 0;
    kart.head.rotation.x = 0;
    kart.shadow.position.y = 0.06;
    return kart;
  }

  private trim(limit: number) {
    for (const [key, { kart }] of this.models) {
      if (this.models.size <= limit) break;
      kart.root.removeFromParent();
      disposeTree(kart.root);
      this.models.delete(key);
    }
  }

  dispose() {
    this.trim(0);
  }
}
