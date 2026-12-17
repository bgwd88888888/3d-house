import type { Metadata } from "next";
import { AbyssViewer } from "@/components/abyss/AbyssViewer";

export const metadata: Metadata = {
  title: "深潜者 07 | Geo City 3D",
  description: "旋转、放大深海科考潜艇，近看球形观察舱和七叶推进器。",
};

export default function AbyssPage() {
  return <AbyssViewer />;
}
