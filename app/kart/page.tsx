import type { Metadata } from "next";
import { KartGame } from "@/components/kart/KartGame";

export const metadata: Metadata = {
  title: "VOLT KART · 弧光飞驰",
  description: "驾驶原创卡丁车，在晴湾环岛、赤岩裂谷和极夜天际挑战八车竞速、道具赛、个人计时和三站大奖赛。",
};

export default function KartPage() {
  return <KartGame />;
}
