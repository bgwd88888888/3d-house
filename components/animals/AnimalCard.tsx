import Image from "next/image";
import { useAnimalSound } from "@/hooks/useAnimalSound";
import { useCardGesture } from "@/hooks/useCardGesture";
import type { Animal } from "@/lib/animalCards";
import { AnimalIcon } from "./AnimalIcon";
import styles from "./animals.module.css";

const sounds = {
  names: { label: "听名字", icon: "speaker" },
  calls: { label: "听叫声", icon: "wave" },
  facts: { label: "听介绍", icon: "book" },
} as const;

type Props = {
  animal: Animal;
  turn: (step: -1 | 1) => void;
};

export function AnimalCard({ animal, turn }: Props) {
  const { playing, toggle } = useAnimalSound();
  const gesture = useCardGesture(turn, () => toggle(animal.audio, animal.id));

  return (
    <article className={styles.card}>
      <button className={styles.picture} aria-label={`${animal.name}，${sounds[animal.audio].label}`} aria-pressed={playing === animal.audio} {...gesture}>
        <picture>
          {animal.mobilePicture && (
            <source media="(max-width: 47rem) and (orientation: portrait)" srcSet={`/animals/mobile/${animal.id}.webp`} />
          )}
          <Image src={`/animals/pictures/${animal.id}.webp`} alt={animal.name} data-animal={animal.id} width={1024} height={512} unoptimized loading="eager" draggable={false} />
        </picture>
      </button>

      <div className={styles.caption}>
        <div className={styles.intro}>
          <h2>{animal.name} <span>{animal.pinyin}</span></h2>
          <p>{animal.fact}</p>
        </div>
        <div className={styles.sounds}>
          {(["names", animal.audio] as const).map((type) => (
            <button key={type} data-sound={type} aria-pressed={playing === type} onClick={() => toggle(type, animal.id)}>
              <AnimalIcon name={playing === type ? "stop" : sounds[type].icon} />
              {playing === type ? "停止" : sounds[type].label}
            </button>
          ))}
        </div>
      </div>
      {playing === "error" && <p className={styles.error} role="alert">声音没能播放，请再试一次</p>}
    </article>
  );
}
