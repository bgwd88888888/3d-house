import type { Metadata } from "next";
import { KartGame } from "@/components/kart/KartGame";

export const metadata: Metadata = {
  title: "VOLT KART · 弧光飞驰",
  description: "驾驶 SSS 赛车，带上飞行宠物，在巴音布鲁克、深海回廊等十二条赛道漂移、翻滚、飞越断桥。挑战八车竞速、道具赛、计时赛和十二站大奖赛。",
};

export default function KartPage() {
  return <KartGame />;
}
