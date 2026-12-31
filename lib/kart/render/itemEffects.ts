import {
  AdditiveBlending, BoxGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D,
  ShaderMaterial, SphereGeometry, TorusGeometry, Vector3,
} from "three";
import { LANES } from "../items";
import type { Race } from "../race";
import { lerp, roadPosition } from "../track";
import { canvasMap } from "./geometry";
import type { Warp } from "./magneticRide";
import type { Vehicle } from "./vehicle";

function capsules(count: number) {
  const map = canvasMap(128, 128, c => {
    const g = c.createLinearGradient(0, 0, 68, 128);
    g.addColorStop(0, "#fafda8");
    g.addColorStop(0.4, "#ffd725");
    g.addColorStop(1, "#ff672a");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = "#fffbd1";
    c.lineWidth = 6;
    c.strokeRect(4, 4, 120, 120);
    c.beginPath();
    c.moveTo(71, 18); c.lineTo(30, 71); c.lineTo(58, 71); c.lineTo(51, 111);
    c.lineTo(101, 48); c.lineTo(73, 48); c.closePath();
    c.fillStyle = "#331853";
    c.fill();
  });
  const mesh = new InstancedMesh(new BoxGeometry(1.47, 1.47, 1.47), new MeshBasicMaterial({ map }), count * LANES.length);
  mesh.frustumCulled = false;
  return mesh;
}

function createField() {
  const shield = new Mesh(new SphereGeometry(2, 28, 16), new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `
      varying float rim;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        rim=1.-max(dot(normalize(-pos.xyz),normalize(normalMatrix*normal)),0.);
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader: `
      varying float rim;
      void main(){gl_FragColor=vec4(.1,.87,1.,.062+.88*rim*rim);}
    `,
  }));
  shield.scale.set(0.82, 0.69, 1.13);
  const wave = new Mesh(new TorusGeometry(1, 0.039, 8, 60), new MeshBasicMaterial({
    color: "#ff67ff", blending: AdditiveBlending, transparent: true, depthWrite: false,
  }));
  const bolt = new Group();
  const core = new SphereGeometry(0.45, 14, 10);
  bolt.add(new Mesh(core, new MeshBasicMaterial({ color: "#fff1a8" })));
  const glow = new Mesh(core, new MeshBasicMaterial({ color: "#ff5925", transparent: true, opacity: 0.68 }));
  glow.scale.setScalar(1.61);
  bolt.add(glow);
  const tail = new Mesh(new BoxGeometry(0.23, 0.23, 2.71), new MeshBasicMaterial({ color: "#ffbb42" }));
  tail.position.z = -1.3;
  bolt.add(tail);
  return { shield, wave, bolt };
}

export function itemEffects(race: Race, cars: Vehicle[], root: Group, warp?: Warp) {
  const { battle, track } = race;
  if (!battle) return;
  const boxes = capsules(battle.stations.length);
  const marker = new Object3D();
  const stations = battle.stations.map(d => {
    const p = track.at(d);
    return LANES.map(x => {
      marker.position.copy(roadPosition(p, x, 1.51));
      warp?.(marker, d, x);
      return marker.position.clone();
    });
  });
  const fields = cars.map(() => {
    const field = createField();
    root.add(field.shield, field.wave, field.bolt);
    return field;
  });
  root.add(boxes);
  return () => {
    const { time, player } = race;
    let count = 0;
    stations.forEach((row, i) => {
      if (battle.slots[0].taken[i] === player.laps.length) return;
      row.forEach((position, lane) => {
        marker.position.copy(position);
        marker.position.y += 0.17 * Math.cos(time * 3 + lane);
        marker.rotation.set(0.23, time * 1.89 + lane, 0.18);
        marker.updateMatrix();
        boxes.setMatrixAt(count++, marker.matrix);
      });
    });
    boxes.count = count;
    boxes.instanceMatrix.needsUpdate = true;
    fields.forEach(({ shield, wave, bolt }, i) => {
      const { missile, shield: until, pulse, hit } = battle.slots[i];
      const car = cars[i];
      shield.visible = until > time && until > 0;
      if (shield.visible) {
        shield.quaternion.copy(car.root.quaternion);
        shield.position.set(0, race.cars[i].height + 0.76, 0).applyQuaternion(shield.quaternion).add(car.root.position);
      }
      if (hit > time && hit > 0) car.rig.rotation.z += 0.19 * Math.sin((hit - time) * 26);
      wave.visible = pulse > time && pulse > 0;
      if (wave.visible) {
        wave.position.set(0, 0.52, 0).applyQuaternion(car.root.quaternion).add(car.root.position);
        wave.quaternion.copy(car.root.quaternion);
        wave.rotateX(-Math.PI / 2);
        wave.scale.setScalar(1 + 22 * (1 - (pulse - time) / 0.57));
        wave.material.opacity = (pulse - time) * 1.75;
      }
      bolt.visible = !!missile;
      if (!missile) return;
      const to = race.cars[missile.target];
      const t = (time - missile.launched) / missile.duration;
      const distance = lerp(missile.origin, to.distance, t);
      const p = track.at(distance, missile.shortcut);
      bolt.position.copy(roadPosition(p, lerp(missile.side, to.offset, t), 1.5 + 2.8 * Math.sin(Math.PI * t)));
      bolt.lookAt(new Vector3(Math.sin(p.heading), p.grade, -Math.cos(p.heading)).add(bolt.position));
      warp?.(bolt, distance, lerp(missile.side, to.offset, t));
    });
  };
}
