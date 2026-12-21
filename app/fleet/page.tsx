import type { Metadata } from "next";
import { FleetViewer } from "@/components/fleet/FleetViewer";

export const metadata: Metadata = {
  title: "海陆空展厅 | Geo City 3D",
  description: "切换概念超跑、倾转涵道飞行器与科考潜艇，旋转放大查看细节。",
};

export default function FleetPage() {
  return <FleetViewer />;
}
