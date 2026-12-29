import { Vector3, type Object3D, type PerspectiveCamera } from "three";
import { clamp } from "../track";
import { studioLens } from "./garageFrame";

export const detailViews = {
  body: "全车", driver: "车手", nose: "车头", rim: "轮组", tail: "车尾",
};
export type DetailView = keyof typeof detailViews;

// Local target, field width/height, initial yaw and pitch, horizontal arc.
const framing = {
  body:   { center: [0,0.781,0], width: 5.96, height: 3.98, yaw: -0.69, pitch: 0.236, arc: Infinity },
  driver: { center: [0,1.147,0.078], width: 1.26, height: 1.37, yaw: -0.32, pitch: 0.139, arc: 1.92 },
  nose:   { center: [0,0.58,-1.724], width: 3.37, height: 2.07, yaw: -0.424, pitch: 0.377, arc: 1.18 },
  rim:    { center: [1.035,0.462,-1.063], width: 1.41, height: 1.41, yaw: 1.355, pitch: 0.174, arc: 0.916 },
  tail:   { center: [0,0.743,1.78], width: 3.26, height: 2.39, yaw: Math.PI+0.245, pitch: 0.209, arc: 1.186 },
} as const;

export class ModelViewer {
  view?: DetailView;
  private zoom = 1;
  private yaw = 0;
  private pitch = 0;
  private target = new Vector3();

  select(view?: DetailView) {
    this.view = view;
    this.zoom = 1;
    this.yaw = this.pitch = 0;
  }

  adjust(x: number, y: number, scale: number) {
    if (!this.view) return;
    const { arc,pitch } = framing[this.view];
    this.yaw = clamp(this.yaw-x*0.008,-arc,arc);
    this.pitch = clamp(this.pitch+y*0.006,0.012-pitch,1.25-pitch);
    this.zoom = clamp(this.zoom*scale,0.7,1.95);
  }

  frame(lens: PerspectiveCamera, root: Object3D) {
    if (!this.view) return 0;
    const shot = framing[this.view];
    const yaw = shot.yaw+this.yaw, pitch = shot.pitch+this.pitch;
    const wide = this.view === "body" || this.view === "tail" || this.view === "nose";
    const margin = wide && lens.aspect > 1.95 ? 1.09 : 1;
    const rise = this.view === "body" ? Math.max(0,pitch-0.26)*2.32 : 0;
    const height = Math.max((shot.height+rise)*margin,shot.width/lens.aspect)/this.zoom;
    const { radius, fov } = studioLens(height/(2*Math.tan(14*Math.PI/180)), 28);
    const run = radius*Math.cos(pitch);
    this.target.fromArray(shot.center).applyQuaternion(root.quaternion).add(root.position);
    lens.position.set(run*Math.sin(yaw),radius*Math.sin(pitch),-run*Math.cos(yaw))
      .applyQuaternion(root.quaternion).add(this.target);
    lens.lookAt(this.target);
    lens.fov = fov;
    if (lens.view?.enabled) lens.clearViewOffset();
    lens.updateProjectionMatrix();
    return yaw;
  }
}
