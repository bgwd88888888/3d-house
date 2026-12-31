import {
  AdditiveBlending, Color, DoubleSide, Float32BufferAttribute, LatheGeometry, Matrix4, MeshBasicMaterial, Vector2, Vector3,
} from "three";
import { canvasMap } from "../geometry";
import { quad, sides, type Scenery } from "../scenery";
import { instances } from "../worlds/instances";

const profile = [[.22,-.6],[.38,-.51],[.46,-.31],[.48,0],[.46,.31],[.38,.51],[.22,.6]];
const paper = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 10);
const hues = ["#ac1820","#ff391c","#ff8422","#fff398","#ff9128","#fe3521","#b51529"];
const tint = new Float32BufferAttribute(Array.from({ length: paper.attributes.position.count }, (_, i) => {
  const color = new Color(hues[i % hues.length]);
  return color.multiplyScalar(Math.floor(i / hues.length) % 2 ? .77 : 1).toArray();
}).flat(), 3);

function paperSkin() {
  const map = canvasMap(160, 128, ctx => {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 160, 128);
    ctx.fillStyle = "#b15735ab";
    for (let y = 4; y < 128; y += 10) ctx.fillRect(0, y, 160, 1.7);
    ctx.fillStyle = "#c56c4570";
    for (let x = 0; x < 160; x += 16) ctx.fillRect(x, 0, 2, 128);
  });
  return new MeshBasicMaterial({ map, vertexColors: true, side: DoubleSide });
}

function lampGlow() {
  const map = canvasMap(96, 96, ctx => {
    const light = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    light.addColorStop(0, "#ffb036ae");
    light.addColorStop(.35, "#ff641c50");
    light.addColorStop(1, "#ff352000");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 96, 96);
  });
  return new MeshBasicMaterial({ map, blending: AdditiveBlending, transparent: true, depthWrite: false,
    side: DoubleSide, forceSinglePass: true, vertexColors: true });
}

export function paperLamps(world: Scenery) {
  const glow = lampGlow(), lit = paperSkin();
  const place = instances(world, p => {
    p.add(paper, tint, [0, -.69, 0], undefined, undefined, lit);
    for (const s of sides) {
      p.rod("#422038", [0, -.69 + s * .53, 0], [0, -.69 + s * .68, 0], .32, undefined, 7);
      p.rod("#ffcc68", [0, -.69 + s * .50, 0], [0, -.69 + s * .54, 0], .38, lit, 7);
    }
    for (const angle of [0, Math.PI / 2]) {
      p.add(quad, "#fff2c2", [0,-.69,0], [3.79,4.46,1], [0,angle,0], glow);
    }
    p.box("#ff9a3b", [0,-1.52,0], [.074,.35,.074], undefined, lit);
    p.box("#ff4729", [0,-1.76,0], [.142,.32,.142], undefined, lit);
  }, 177, (pose, time, i) => {
    pose.rotation.z = .095 * Math.sin(1.82 * time + i * 1.65);
  });
  const hang = (frame: Matrix4, x: number, y: number, z: number, size = 1) => {
    place(frame.clone().multiply(new Matrix4().makeTranslation(x, y, z)).scale(new Vector3(size, size, size)), .21);
  };
  return { hang, glow };
}
