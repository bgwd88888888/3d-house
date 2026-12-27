import { MeshStandardMaterial, PlaneGeometry } from "three";
import { crests } from "../../crests";
import { canvasMap } from "../geometry";
import type { Kit } from "./construction";

export function badge({body,spec}: Kit) {
  const map = canvasMap(256,320,ctx => {
    ctx.translate(128,148);
    const outline = new Path2D("M0-135L112-98L102 23Q90 96 0 152Q-90 96-102 23L-112-98Z");
    ctx.fillStyle = "#080e20";
    ctx.fill(outline);
    ctx.strokeStyle = spec.alloy;
    ctx.lineWidth = 10;
    ctx.stroke(outline);
    ctx.fillStyle = spec.light;
    ctx.save();
    ctx.translate(-64,-66);
    ctx.scale(4,4);
    ctx.fill(new Path2D(crests[spec.id]));
    ctx.restore();
    ctx.fillStyle = "#ffffff";
    ctx.font = "italic 900 21px Arial";
    ctx.textAlign = "center";
    ctx.fillText("V O L T",0,91,93);
    ctx.fillStyle = spec.alloy;
    ctx.fillRect(-32,-91,64,4);
  });
  const finish = new MeshStandardMaterial({map,alphaTest:0.42,roughness:0.28,metalness:0.38});
  if ("chassis" in spec) {
    body.add(new PlaneGeometry(0.174,0.221),"white",[0,0.632,-1.559],undefined,[1.15,Math.PI,0],finish);
    return;
  }
  const ice = spec.id === "glacier";
  const z = ice ? -1.648 : -1.568;
  const y = ice ? 0.623 : spec.id === "phoenix" ? 0.715 : 0.677;
  const width = ice ? 0.138 : 0.192;
  body.add(new PlaneGeometry(width,width*1.29),"white",[0,y,z],undefined,[ice ? 1.033 : 1.12,Math.PI,0],finish);
}
