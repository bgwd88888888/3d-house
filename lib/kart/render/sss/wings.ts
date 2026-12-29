import { Group, PlaneGeometry, RingGeometry, TorusGeometry } from "three";
import { Parts } from "../geometry";
import { decal } from "../livery";
import { falcon, sportTips, thunder, zero } from "../spoiler";
import { aura, type Flare } from "./aura";
import { blade, graphite, sides, stroke, type Kit, type Rib } from "./construction";

function plume({ spec, paint, trim, m }: Kit, fan: Parts, s: number) {
  for (let i=0; i<4; i++) {
    const x = 1.32 - i*0.092, y = 1.116 - i*0.298, z = 0.63 + i*0.165;
    const feather: Rib[] = [[0.014,0,0.012,0.174],[0.381,0.095-i*0.047,0.193+i*0.038,0.294],
      [0.814,y*0.343,z*0.66,0.261],[x-0.114,y*0.761,z*0.96,0.142],[x,y,z,0.008]];
    blade(fan, i % 2 ? "#b1102c" : paint, s, feather, 0.155);
    const quill = feather.map(([a,b,c,w]): Rib => [a,b+w*0.39,c,w*0.328]);
    blade(fan, trim, s, quill, 0.123);
    stroke(fan, m.bright, i%2 ? "#ff8b25" : spec.light, s, 0.018,
      feather.slice(1).map(([a,b,c,w])=>[a,b - w*0.14,c+w*0.31]));
  }
  blade(fan, trim, s, [[0,0,0,0.215],[0.364,0.374,0.081,0.239],
    [0.619,0.588,0.014,0.144],[0.734,0.928,-0.124,0.008]],0.102);
  stroke(fan,m.bright,spec.light,s,0.022,[[0.094,0.079,0.116],[0.372,0.389,0.175],[0.66,0.704,0.029]]);
}

function delta({ spec, paint, trim, m }: Kit, fan: Parts, s: number) {
  const top: Rib[] = [[-0.201,0.055,-0.06,0.146],[0.287,0.104,0.071,0.234],
    [0.689,0.293,0.377,0.197],[1.332,0.549,0.994,0.021]];
  blade(fan, paint, s, top, 0.404);
  blade(fan, spec.dark, s, [[-0.007,-0.111,-0.074,0.117],[0.326,-0.103,0.032,0.173],
    [0.938,0.054,0.586,0.184],[1.258,0.211,0.927,0.012]],0.22);
  stroke(fan,m.bright,spec.light,s,0.031,[[0.016,0.098,0.167],[0.28,0.11,0.273],
    [0.672,0.309,0.591],[1.324,0.553,0.988]]);
  blade(fan, trim, s, [[0.28,-0.255,0.131,0.117],[0.628,0.185,0.117,0.301],
    [0.89,0.817,0.395,0.214],[1.131,1.282,0.87,0.009]],0.217);
  blade(fan, paint, s, [[0.495,0.16,0.144,0.211],[0.611,0.748,0.184,0.159],
    [0.752,1.097,0.353,0.014]],0.136);
  stroke(fan,m.bright,"#b8ffff",s,0.02,[[0.706,0.26,0.283],[0.966,0.788,0.542],[1.133,1.284,0.867]]);
  for (let k=0;k<3;k++) {
    fan.box(spec.light,[s*(0.191+0.154*k),-0.061+k*0.044,0.155+k*0.08],
      [0.069,0.284,0.082],[0,0,-s*0.69],m.bright);
  }
}

function crescent({ spec, paint, trim, m }: Kit, fan: Parts, s: number) {
  const arc = (radius: number, z: number, width: number): Rib[] => Array.from({length: 19}, (_, i) => {
    const t = i / 18;
    const a = -1.74 + t * 3.5;
    return [0.584 + Math.cos(a) * radius, 0.523 + Math.sin(a) * radius, z + t * 0.375,
      width * (Math.sin(t * Math.PI) * 0.696 + 0.333) * (i === 18 ? 0.034 : 1)];
  });
  blade(fan, spec.dark, s, arc(0.697,0.24,0.281),0.196);
  blade(fan, paint, s, arc(0.701,0.147,0.22),0.152);
  blade(fan, trim, s, arc(0.794,0.267,0.09),0.089,m.bright);
  blade(fan, spec.light, s, arc(0.58,0.253,0.037),0.031,m.bright);
  blade(fan, paint, s, [[-0.054,0,0,0.169],[0.33,0.096,0.214,0.271],
    [0.529,0.527,0.424,0.196],[0.937,0.948,0.946,0.012]],0.172);
  blade(fan, spec.alloy, s, [[0.331,0.129,0.336,0.05],[0.753,0.3,0.592,0.133],[1.078,0.554,0.925,0.01]],0.104);
  const center = 0.575 * s;
  fan.add(new TorusGeometry(0.272,0.03,5,24),spec.alloy,[center,0.505,0.556]);
  fan.add(new TorusGeometry(0.225,0.011,4,24),spec.light,[center,0.505,0.57],undefined,undefined,m.bright);
  blade(fan,spec.light,s,[[0.58,0.303,0.584,0.014],[0.58,0.51,0.607,0.157],[0.58,0.705,0.699,0.008]],0.081,m.bright);
}

function battlement({ spec, paint, trim, m }: Kit, fan: Parts, s: number) {
  blade(fan,paint,s,[[-0.335,0.073,0.14,0.143],[0.23,0.097,0.221,0.226],
    [0.886,0.186,0.332,0.287],[1.219,0.409,0.277,0.113]],0.449);
  stroke(fan,m.metal,trim,s,0.065,[[0.176,0.013,0.356],[0.894,0.106,0.518],[1.196,0.411,0.34]]);
  for (let i=0; i<3; i++) {
    const x = 0.376+i*0.263;
    blade(fan,i%2 ? trim : paint,s,[[x,-0.189,0.225,0.111],[x+0.155,0.161,0.384,0.328],
      [x+0.157,0.512+i*0.127,0.414,0.206],[x+0.382,0.697+i*0.254,0.785,0.02]],0.229);
    stroke(fan,m.bright,i%2 ? "#fff5b7" : spec.light,s,0.021,[[x+0.144,0.236,0.536],
      [x+0.157,0.514+i*0.127,0.516],[x+0.382,0.697+i*0.254,0.785]]);
    fan.box(spec.light,[s*(x+0.14),0.061,0.57],[0.158,0.045,0.031],undefined,m.bright);
  }
  blade(fan,trim,s,[[0.008,0.207,0.154,0.126],[0.48,0.501,0.421,0.143],
    [0.775,0.581,0.61,0.078],[1.282,0.982,0.97,0.012]],0.119);
}

const build = { falcon, zero, thunder, phoenix: plume, glacier: delta, eclipse: crescent, regent: battlement };
const tips = { ...sportTips, phoenix: [1.32,1.116,0.63], glacier: [1.131,1.282,0.87], eclipse: [0.575,0.505,0.69], regent: [1.284,1.205,0.785] };
export function aeroRig(kit: Kit) {
  const { body, spec, m, trim } = kit;
  const wing = new Group();
  wing.position.set(0,1.17,1.279);
  const center = new Parts(m.enamel,body.lowDetail);
  center.round(graphite,[0,0,0],[1.627,0.157,0.364],0.04,undefined,m.carbon ?? m.enamel);
  center.box(trim,[0,0.085,0.055],[1.62,0.027,0.244]);
  center.box(spec.light,[0,0.012,0.189],[1.45,0.037,0.026],undefined,m.bright);
  if (!body.lowDetail) {
    center.round(spec.alloy,[0,0.008,0.212],[0.49,0.164,0.048],0.017,undefined,m.metal);
    for (const s of sides) {
      center.rod("#dbe7fa",[s*0.227,0.008,0.232],[s*0.227,0.008,0.239],0.009,m.metal,6);
      center.rod("#697391",[s*0.396,0.016,0.026],[s*0.694,0.101,0.026],0.074,m.metal,16);
      for (let i = 0; i < 5; i++) center.box(i%2 ? spec.dark : graphite,[s*(0.284+i*0.049),0.088,0.023],
        [0.026,0.05,0.224],[0,s*0.24,0],m.metal);
    }
    center.add(new PlaneGeometry(0.414,0.135), "white", [0,0.008,0.238], undefined, undefined,
      decal(spec.model, graphite, spec.light, 685));
  }
  center.finish(wing,false);
  const [x,y,z] = tips[spec.id];
  const fans = sides.map(s => {
    const parts = new Parts(m.enamel,body.lowDetail);
    build[spec.id](kit,parts,s);
    parts.rod(graphite,[0,0,-0.156],[0,0,0.268],0.157,m.metal,body.lowDetail ? 16 : 36);
    if (!body.lowDetail) {
      parts.rod(spec.alloy,[0,0,-0.173],[0,0,-0.156],0.137,m.metal,32);
      parts.rod(graphite,[0,0,-0.196],[0,0,-0.173],0.104,m.metal,18);
      parts.rod(trim,[0,0,-0.202],[0,0,-0.196],0.058,m.enamel,6);
    }
    parts.rod(trim,[0,0,0.268],[0,0,0.293],0.117,m.enamel,8);
    parts.rod(spec.light,[0,0,0.294],[0,0,0.301],0.063,m.bright,6);
    if (!body.lowDetail) {
      parts.add(new RingGeometry(0.072,0.118,32),graphite,[0,0,0.295],undefined,undefined,m.metal);
      parts.add(new RingGeometry(0.119,0.137,32),spec.alloy,[0,0,0.281],undefined,undefined,m.metal);
      const slot = new RingGeometry(0.088,0.107,4,1,0,0.43);
      for (let k = 0; k < 8; k++) {
        parts.add(slot,k % 2 ? trim : spec.light,[0,0,0.298],undefined,[0,0,k*Math.PI/4],m.bright);
      }
    }
    if (!body.lowDetail) {
      parts.add(new RingGeometry(0.123,0.156,36),spec.alloy,[0,0,0.27],undefined,undefined,m.metal);
      parts.rod(graphite,[0,0,0.293],[0,0,0.302],0.091,m.metal,18);
      parts.rod(spec.light,[0,0,0.302],[0,0,0.307],0.058,m.bright,8);
      for (let i = 0; i < 10; i++) {
        const a = i*Math.PI/5;
        parts.box(i%2 ? spec.dark : spec.alloy,[0.15*Math.cos(a),0.15*Math.sin(a),0.168],
          [0.036,0.035,0.198],[0,0,a],m.metal);
        parts.rod("#d8e1ec",[0.14*Math.cos(a),0.14*Math.sin(a),0.269],
          [0.14*Math.cos(a),0.14*Math.sin(a),0.276],0.009,m.metal,6);
      }
    }
    const fan = parts.group();
    const spot: Flare = [x*s,y,z,0.341];
    if (!body.lowDetail) fan.add(aura([spot,[0,0,0.32,0.205]],spec.core).mesh);
    fan.position.set(0.569*s,0,0);
    fan.scale.set(0.688,0.382,0.568);
    fan.traverse(node => { node.castShadow = false; });
    wing.add(fan);
    return fan;
  });
  let previous = -1;
  let load = 0;
  const reset = () => { previous = -1; load = 0; };
  const deploy = (time: number, target: number, turn: number, brake = 0) => {
    load += (target-load) * (1-Math.exp(-Math.max(0,time-previous)*(target>load ? 13 : 6)));
    previous = time;
    const resting = 0.035 * Math.sin(time * 2.25);
    const deployAngle = spec.id === "eclipse" ? 0.201 : 0.288;
    const extension = Math.min(1, load + brake * 0.24);
    fans.forEach((fan,i)=>{
      const s = sides[i];
      fan.scale.set(0.688 + 0.303 * extension, 0.382 + 0.49 * extension, 0.568 + 0.31 * extension);
      fan.rotation.z = (resting + deployAngle * load - 0.097)*s + turn*0.073;
      fan.rotation.y = (0.263 * load - 0.136) * s;
      fan.rotation.x = -brake * 0.23 + turn * s * load * 0.096;
      fan.position.x = (0.569+0.184*load)*s;
      fan.position.y = 0.127*load;
    });
    wing.rotation.x = -load*0.096 - brake*0.21;
  };
  return { wing, deploy, reset, fans, tip: [x,y,z] };
}
