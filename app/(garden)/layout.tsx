import type { ReactNode } from "react";
import { GardenSceneLayout } from "@/components/GardenScene";

export default function GardenLayout({ children }: { children: ReactNode }) {
  return <GardenSceneLayout>{children}</GardenSceneLayout>;
}
