import { useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AnimationMixer, type AnimationClip, type Group, type Object3D } from "three";

export function useAircraftHover(clip?: AnimationClip) {
  const aircraft = useRef<Group>(null);
  const fans = useRef<Object3D[]>([]);
  const propellers = useRef<Object3D[]>([]);

  useLayoutEffect(() => {
    const model = aircraft.current;
    if (!model) return;
    const body = model.children[0];
    if (clip) {
      // Sample VELA's retracted gear before forward flight, then remove the film's travel.
      const mixer = new AnimationMixer(model);
      mixer.clipAction(clip).play();
      mixer.setTime(6);
      body.position.set(0, 0, 0);
      body.quaternion.identity();
    }
    fans.current = [];
    propellers.current = [];
    body.traverse((part) => {
      if (part.name.startsWith("Impeller_")) fans.current.push(part);
      if (part.name.startsWith("Propeller") && part.children.length) propellers.current.push(part);
    });
  }, [clip]);

  useFrame(({ clock }, delta) => {
    const model = aircraft.current;
    if (!model) return;
    model.position.y = Math.sin(clock.elapsedTime * 1.25) * 0.045;
    model.rotation.x = Math.sin(clock.elapsedTime * 0.76) * 0.025;
    const step = Math.min(delta, 0.05);
    for (const propeller of propellers.current) propeller.rotateZ(step * 12);
    for (const fan of fans.current) {
      const direction = fan.name.endsWith("FL") || fan.name.endsWith("RR") ? -1 : 1;
      fan.rotateY(direction * step * 6);
    }
  });

  return aircraft;
}
