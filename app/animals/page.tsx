import type { Metadata } from "next";
import { AnimalBook } from "@/components/animals/AnimalBook";

export const metadata: Metadata = {
  title: "动物认知卡 | Geo City 3D",
  description: "和孩子一起看图认识 10 类 60 种动物，听名字、听叫声，再从九张图里找一找。",
};

export default function AnimalsPage() {
  return <AnimalBook />;
}
