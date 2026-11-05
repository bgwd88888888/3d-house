import type { Metadata } from "next";
import { StickCatchGame } from "@/components/stick-catch/StickCatchGame";

export const metadata: Metadata = {
  title: "接棍子 | Geo City 3D",
  description: "六根棍子随机掉落，看准位置，在落地前接住它们。",
};

export default function StickCatchPage() {
  return <StickCatchGame />;
}
