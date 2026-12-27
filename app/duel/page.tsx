import type { Metadata } from "next";
import { DuelGame } from "@/components/duel/DuelGame";

export const metadata: Metadata = {
  title: "刃境 · 双人决斗场",
  description: "十位武者，三座擂台。与朋友同屏对决，或独自挑战电脑对手。",
};

export default function DuelPage() {
  return <DuelGame />;
}
