import { DoubleSide, Matrix4, MeshBasicMaterial, PlaneGeometry } from "three";
import { canvasMap } from "./geometry";
import type { Scenery } from "./scenery";
import { instances } from "./worlds/instances";

function fabric([base, light, trim]: string[]) {
  const map = canvasMap(192, 512, c => {
    const dye = c.createLinearGradient(0, 0, 192, 512);
    dye.addColorStop(0, trim);
    dye.addColorStop(.34, base);
    dye.addColorStop(1, "#101932");
    c.fillStyle = dye;
    c.fillRect(0, 0, 192, 512);
    c.fillStyle = light;
    c.fillRect(0, 0, 192, 11);
    c.fillRect(0, 496, 192, 16);
    c.fillStyle = "#fff";
    for (let i = 0; i < 16; i++) c.fillRect(48 * (i % 4) + 24 * (Math.floor(i / 4) % 2), 32 + 24 * Math.floor(i / 4), 24, 24);
    c.beginPath();
    c.moveTo(101, 158); c.lineTo(167, 158); c.lineTo(94, 254);
    c.lineTo(163, 249); c.lineTo(47, 403); c.lineTo(87, 293);
    c.lineTo(28, 296); c.fill();
    c.fillStyle = light;
    for (let i = 0; i < 3; i++) {
      const y = 401 + 22 * i;
      c.beginPath();
      c.moveTo(0, y + 41); c.lineTo(192, y - 22); c.lineTo(192, y - 11); c.lineTo(0, y + 52); c.fill();
    }
    const shade = c.createLinearGradient(0, 0, 192, 0);
    ["#030b295c", "#ffffff27", "#090d2945", "#ffffff22", "#08163427"].forEach((color, i) => shade.addColorStop(i / 4, color));
    c.fillStyle = shade;
    c.fillRect(0, 0, 192, 512);
  });
  return new MeshBasicMaterial({ map, side: DoubleSide });
}

export function raceBanner(world: Scenery) {
  const cloth = new PlaneGeometry(1.26, 3.39, 8, 2);
  const { position, uv } = cloth.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i);
    position.setZ(i, u * (.14 * Math.sin(u * 8 + uv.getY(i)) - .18));
    position.setY(i, position.getY(i) - .19 * u ** 2);
  }
  const place = instances(world, p => p.add(cloth, "#fff", [.65, 4.13, 0]), 174, undefined, false, fabric(world.palette));
  const reverse = new Matrix4().makeRotationY(Math.PI);
  return (pole: Matrix4, side: number) => place(side > 0 ? pole.clone() : pole.clone().multiply(reverse));
}
