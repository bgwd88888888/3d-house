import Image from "next/image";
import type { Animal } from "@/lib/animalCards";

export function AnimalPortrait({ animal }: { animal: Animal }) {
  return (
    <Image src={`/animals/portraits/${animal.id}.webp`} alt="" width={192} height={192} unoptimized draggable={false} />
  );
}
