import { shell, type Section } from "../coachwork";
import { insert } from "../finish";
import type { XYZ } from "../geometry";
import { loft, refine } from "../sculpt";
import { blade, black, graphite, mirror, sides, stroke, type Kit } from "./construction";
import { speedsterScreen } from "./screen";
import { undertray } from "./undertray";

// The crown height, waist, rear haunch and flying buttress define the
// individual silhouettes independently from the existing nose and wing.
const contours = {
  phoenix: [0.033, 1.03, 0.046, 0.646], glacier: [0.016, 0.959, 0.009, 0.81],
  eclipse: [0.009, 1.056, 0.017, 0.892], regent: [0.072, 1.127, 0.098, 0.594],
  falcon: [-0.006, 1.051, 0.036, 0.708], zero: [-0.012, 0.956, 0.013, 0.876],
  thunder: [0.049, 1.111, 0.074, 0.677],
};

function shoulder({ body, m, spec, paint, trim }: Kit, s: number) {
  const [rise, waist, arch] = contours[spec.id];
  // z, inside, outside, crest, vertical drop on the door shoulder
  const guide = [
    [-1.718,0.435,0.466,0.53,0.067],[-1.376,0.396,0.918,0.762,0.096],
    [-1.083,0.407,1.139,0.959+rise,0.156],[-0.82,0.51,1.196,0.989+rise,0.131],
    [-0.587,0.548,1.174,0.918+rise,0.139],[-0.307,0.524,1.125,0.835+rise,0.151],
    [-0.043,0.509,waist,0.816+rise,0.229],[0.223,0.514,waist+0.035,0.887+rise,0.268],
    [0.512,0.486,1.18,1.015+arch,0.249],[0.817,0.395,1.238,1.063+arch,0.162],
    [1.127,0.442,1.24,1.064+arch,0.179],[1.39,0.538,1.172,1.009+arch,0.157],
    [1.609,0.619,1.102,0.909+arch,0.159],[1.681,0.896,1.033,0.863+arch,0.051],
  ];
  const contour = body.lowDetail ? [[0,-0.36],[0.57,0],[1,-0.29],[0.95,-1],[0.18,-0.86]]
    : [[0,-0.335],[0.067,-0.207],[0.294,-0.059],[0.433,-0.012],[0.587,0],[0.684,-0.016],
      [0.86,-0.073],[0.939,-0.142],[0.989,-0.24],[1,-0.277],[0.995,-0.332],[0.953,-0.82],
      [0.887,-0.985],[0.827,-1],[0.695,-0.891],[0.118,-0.803],[0.027,-0.705],[0,-0.613]];
  if (s < 0) contour.reverse();
  const rows = refine(guide,body.lowDetail ? 1 : body.compact ? 2 : 4);
  body.add(loft(rows.map(([z,a,b,h,d]) => contour.map(([x,y]): XYZ => [s*(a+(b-a)*x),h+d*y,z]))),paint);
  if (body.lowDetail) return;
  const crease = guide.slice(2,13).map(([z,,b,h,d]): XYZ => [b-0.002,h-d*0.294,z]);
  stroke(body,m.metal,spec.alloy,s,0.009,crease);
  const belt = guide.slice(2,12).map(([z,a,b,h,d]): XYZ => [a+(b-a)*0.109,h-d*0.159,z]);
  stroke(body,m.rubber,graphite,s,0.011,belt);
  for (const i of [0,1,2]) {
    const z = 0.732+i*0.087;
    shell(body,graphite,mirror([[z,0.667,1.049+arch,0.025,0.014],[z+0.023,0.82,1.067+arch,0.212,0.025],
      [z+0.061,1.005,1.066+arch,0.15,0.026],[z+0.081,1.113,1.06+arch,0.018,0.009]],s),m.rubber);
  }
  blade(body, trim, s, [[1.122,0.399,-0.404,0.027],[1.166,0.488,-0.157,0.069],
    [1.188,0.653,0.199,0.073],[1.207,0.866,0.468,0.019]],0.049);
}

function buttress({ body, m, paint, trim, spec }: Kit, s: number) {
  const [rise,,,length] = contours[spec.id];
  const spine: Section[] = [
    [-0.63,0.584,0.902,0.157,0.046],[-0.341,0.553,0.931,0.242,0.132],
    [0.024,0.548,0.916,0.232,0.211],[0.193,0.524,0.99,0.243,0.301],
    [0.416,0.433,1.162+rise,0.356,0.479],[0.574,0.357,1.22+rise,0.463,0.49],
    [length+0.194,0.269,1.124+rise,0.458,0.281],[1.279,0.224,1.021,0.387,0.135],[1.605,0.202,0.97,0.086,0.047],
  ];
  shell(body,paint,mirror(spine,s));
  if (body.lowDetail) return;
  stroke(body,m.metal,trim,s,0.014,spine.map(([z,x,y,w,h]): XYZ => [x+w*0.235,y+h*0.51,z]));
  shell(body,graphite,mirror([[0.312,0.591,1.035,0.026,0.039],[0.409,0.574,1.119,0.121,0.263],
    [0.628,0.524,1.169,0.191,0.266],[1.093,0.442,1.061,0.076,0.043]],s),m.glass);
  if (m.grille) insert(body,m.grille,[[0.635*s,1.042,0.438],[0.599*s,1.053,0.855],
    [0.564*s,1.083,0.929],[0.601*s,1.259,0.579],[0.646*s,1.193,0.511]],0.091);
}

function mirrorPod({ body, paint, spec, m }: Kit, s: number) {
  stroke(body,m.metal,graphite,s,0.027,[[0.649,0.87,-0.483],[0.812,1.022,-0.459],[0.986,1.079,-0.48]]);
  shell(body,paint,mirror([[-0.602,1.047,1.124,0.084,0.032],[-0.539,1.038,1.126,0.258,0.115],
    [-0.457,1.069,1.117,0.292,0.134],[-0.43,1.084,1.113,0.268,0.118]],s));
  body.round("#b2e5ff",[s*1.081,1.116,-0.421],[0.216,0.083,0.017],0.008,[0,0,0.086*s],m.glass);
  stroke(body,m.bright,spec.light,s,0.007,[[1,1.127,-0.607],[1.102,1.132,-0.593],[1.176,1.142,-0.543]]);
}

export function streamliner(kit: Kit) {
  const { body, m } = kit;
  for (const s of sides) {
    shoulder(kit,s);
    buttress(kit,s);
    if (!body.lowDetail) mirrorPod(kit,s);
  }
  shell(body,black,[[-1.16,0,0.82,0.68,0.075],[-0.69,0,0.824,1.14,0.182],
    [-0.442,0,0.819,1.066,0.103]],m.rubber);
  speedsterScreen(kit);
  if (!body.lowDetail) undertray(kit);
}
