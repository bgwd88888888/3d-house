import type { Metadata } from "next";
import { GardenSceneCanvas } from "@/components/GardenScene";
import { SCENE_LABELS } from "@/lib/sceneKinds";

export const metadata: Metadata = {
  title: `${SCENE_LABELS.cottage} · Geo City 3D`,
  description: "查看西式小屋、花园和池塘，切换晴天、阴天与黄昏。",
};

export default function CottagePage() {
  return <GardenSceneCanvas scene="cottage" />;
}
