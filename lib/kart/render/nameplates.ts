import { Mesh, MeshBasicMaterial, PlaneGeometry, type Group, type PerspectiveCamera } from "three";
import type { Race } from "../race";
import { clamp } from "../track";
import { canvasMap } from "./geometry";
import type { Vehicle } from "./vehicle";

const height = 28;

function badge(name: string, self: boolean) {
  const font = 'bold 14px system-ui, "PingFang SC", sans-serif';
  const accent = self ? "#e0ff35" : "#62eeff";
  const ink = "#07162e";
  let width = 0;
  const map = canvasMap(1, height * 3, ctx => {
    ctx.font = font;
    width = clamp(Math.ceil(ctx.measureText(name).width) + 20, 44, 154);
    ctx.canvas.width = width * 3;
    ctx.scale(3, 3);
    ctx.beginPath();
    ctx.roundRect(1, 1, width - 2, 21, 6);
    ctx.fillStyle = self ? accent : "rgba(4, 15, 35, .9)";
    ctx.fill();
    ctx.strokeStyle = self ? ink : accent;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(width / 2 - 5, 22);
    ctx.lineTo(width / 2, 27);
    ctx.lineTo(width / 2 + 5, 22);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = self ? ink : "white";
    ctx.fillText(name, width / 2, 11.5, width - 16);
  });
  const material = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false });
  return { material, aspect: width / height };
}

type Bounds = Pick<DOMRect, "left" | "right" | "top" | "bottom">;

export function freeBottom(left: number, right: number, bottom: number, h: number, occupied: Bounds[]) {
  for (let i = 0; i < occupied.length; i++) {
    const box = occupied[i];
    if (left >= box.right + 2 || right <= box.left - 2 || bottom <= box.top || bottom - h >= box.bottom) continue;
    bottom = box.top - 1;
    i = -1;
  }
  return bottom;
}

// Attach to the race scene, not the cached player vehicle. The scene owns the textures.
export function driverNames(actors: Group, drivers: NonNullable<Race["entrants"]>, local: number) {
  const plane = new PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const tags = drivers.map(({ name }, slot) => {
    const { material, aspect } = badge(name, slot === local);
    const mesh = new Mesh(plane, material);
    actors.add(mesh);
    return { mesh, slot, aspect, left: 0, right: 0, top: 0, bottom: 0, depth: 0 };
  });
  const placed: Bounds[] = [];
  return (cars: Vehicle[], camera: PerspectiveCamera, pixels: number, keys: DOMRect[]) => {
    camera.updateMatrixWorld();
    const focal = pixels * camera.projectionMatrix.elements[5] / 2;
    const width = pixels * camera.aspect;
    const size = clamp(Math.min(width, pixels) / 540, 0.9, 1.24);
    for (const tag of tags) {
      const { slot, mesh } = tag;
      const { root, rig } = cars[slot];
      mesh.visible = false;
      if (!root.visible || drivers[slot].ai) continue;
      // Follow the centre of rotation through ramps and barrel rolls. Keep text upright.
      const view = rig.localToWorld(mesh.position.set(0, 0.76, 0));
      view.y += 1.15;
      view.applyMatrix4(camera.matrixWorldInverse);
      const depth = -view.z;
      tag.depth = depth;
      if (depth < 2 || depth > 80) continue;
      const x = width / 2 + view.x * focal / depth;
      tag.bottom = pixels / 2 - view.y * focal / depth;
      if (x < 0 || x > width || tag.bottom < 0 || tag.bottom > pixels) continue;
      const h = height * size * clamp(1.08 - depth * 0.006, 0.8, 1);
      const w = h * tag.aspect;
      tag.left = clamp(x - w / 2, 3, width - w - 3);
      tag.right = tag.left + w;
      tag.top = tag.bottom - h;
      mesh.visible = true;
      mesh.material.opacity = Math.min(1, (depth - 2) / 2, (80 - depth) / 22);
    }

    // Reserve the nearest names first and lift a following label only if it overlaps.
    tags.sort((a, b) => Number(b.slot === local) - Number(a.slot === local) || a.depth - b.depth);
    placed.length = 0;
    placed.push(...keys);
    for (const tag of tags) {
      const { mesh, left, right, bottom, top, depth } = tag;
      if (!mesh.visible) continue;
      const h = bottom - top;
      tag.bottom = freeBottom(left, right, bottom, h, placed);
      tag.top = tag.bottom - h;
      if (bottom - tag.bottom > h * (depth < 12 ? 3.5 : 1.6) || tag.top < 0) {
        mesh.visible = false;
        continue;
      }
      placed.push(tag);
      const unit = depth / focal;
      mesh.position.x = ((left + right - width) / 2) * unit;
      mesh.position.y = (pixels / 2 - tag.bottom) * unit;
      mesh.position.applyMatrix4(camera.matrixWorld);
      mesh.quaternion.copy(camera.quaternion);
      mesh.scale.set((right - left) * unit, h * unit, 1);
    }
  };
}
