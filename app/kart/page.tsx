import type { Metadata } from "next";
import { KartGame } from "@/components/kart/KartGame";

export const metadata: Metadata = {
  title: "VOLT KART · 弧光飞驰",
  description: "驾驶原创卡丁车，驰骋海湾、峡谷、都市和三条高落差山道。挑战八车竞速、道具赛、个人计时和六站大奖赛。",
};

export default function KartPage() {
  return <KartGame />;
}
