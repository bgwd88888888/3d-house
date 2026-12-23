import type { Metadata } from "next";
import { AnimalBook } from "@/components/animals/AnimalBook";

export const metadata: Metadata = {
  title: "动物认知卡 | Geo City 3D",
  description: "和孩子一起翻看陆地、海洋和天空里的动物，听名字，猜叫声。",
};

export default function AnimalsPage() {
  return <AnimalBook />;
}
