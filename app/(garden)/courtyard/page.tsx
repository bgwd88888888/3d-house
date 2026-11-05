import type { Metadata } from "next";
import { GardenSceneCanvas } from "@/components/GardenScene";
import { SCENE_LABELS } from "@/lib/sceneKinds";

export const metadata: Metadata = {
  title: `${SCENE_LABELS.courtyard} · Geo City 3D`,
  description: "从不同视角探索四进合院、锦鲤池与庭院景观。",
};

export default function CourtyardPage() {
  return <GardenSceneCanvas scene="courtyard" />;
}
