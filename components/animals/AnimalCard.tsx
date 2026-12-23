import Image from "next/image";
import { useAnimalSound } from "@/hooks/useAnimalSound";
import { useCardGesture } from "@/hooks/useCardGesture";
import type { Animal } from "@/lib/animalCards";
import { AnimalIcon } from "./AnimalIcon";
import styles from "./animals.module.css";

const sounds = [
  { type: "names", label: "听名字", icon: "speaker" },
  { type: "calls", label: "听叫声", icon: "wave" },
] as const;

type Props = {
  animal: Animal;
  number: number;
  total: number;
  turn: (step: -1 | 1) => void;
};

export function AnimalCard({ animal, number, total, turn }: Props) {
  const { playing, toggle } = useAnimalSound(animal.id);
  const gesture = useCardGesture(turn, () => toggle("calls"));

  return (
    <article className={styles.card}>
      <button className={styles.picture} aria-label={`听${animal.name}的叫声`} aria-pressed={playing === "calls"} {...gesture}>
        <Image src={`/animals/pictures/${animal.id}.webp`} alt={animal.name} width={1024} height={512} unoptimized loading="eager" draggable={false} />
        <span className={styles.count} aria-hidden="true">
          <AnimalIcon name="paw" />{number}<span>/</span>{total}
        </span>
      </button>

      <div className={styles.caption}>
        <div className={styles.intro}>
          <h2>{animal.name} <span>{animal.pinyin}</span></h2>
          <p>{animal.fact}</p>
        </div>
        <div className={styles.sounds}>
          {sounds.map(({ type, icon, label }) => (
            <button key={type} data-sound={type} aria-pressed={playing === type} onClick={() => toggle(type)}>
              <AnimalIcon name={playing === type ? "stop" : icon} />
              {playing === type ? "停止" : label}
            </button>
          ))}
        </div>
      </div>
      {playing === "error" && <p className={styles.error} role="alert">声音没能播放，请再试一次</p>}
    </article>
  );
}
