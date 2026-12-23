"use client";

import Image from "next/image";
import Link from "next/link";
import { useAnimalDeck } from "@/hooks/useAnimalDeck";
import { habitats } from "@/lib/animalCards";
import { AnimalCard } from "./AnimalCard";
import { AnimalIcon } from "./AnimalIcon";
import { ParentGuide } from "./ParentGuide";
import styles from "./animals.module.css";

export function AnimalBook() {
  const { habitat, selectHabitat, index, selectAnimal, turn } = useAnimalDeck();
  const { animals } = habitat;
  const current = animals[index];

  return (
    <main className={styles.book}>
      <header className={styles.header}>
        <h1><AnimalIcon name="paw" />动物认知卡</h1>
        <nav className={styles.habitats} aria-label="选择动物的生活环境">
          {habitats.map((item) => (
            <button key={item.id} data-habitat={item.id} aria-pressed={item === habitat} onClick={() => selectHabitat(item)}>
              <AnimalIcon name={item.id} />
              {item.label}
            </button>
          ))}
        </nav>
        <div className={styles.tools}>
          <ParentGuide />
          <Link href="/" aria-label="返回首页"><AnimalIcon name="home" /></Link>
        </div>
      </header>

      <section className={styles.stage} aria-label={`${habitat.label}动物`}>
        <p className="sr-only" role="status">{current.name}，第 {index + 1} 张，共 {animals.length} 张。{current.fact}</p>
        <div className={styles.deck}>
          <AnimalCard key={current.id} animal={current} number={index + 1} total={animals.length} turn={turn} />
          {([-1, 1] as const).map((step) => (
            <button key={step} className={styles.turn} data-step={step} aria-label={step === -1 ? "上一张" : "下一张"} onClick={() => turn(step)}>
              <AnimalIcon name="arrow" />
            </button>
          ))}
        </div>

        <nav className={styles.portraits} aria-label="选择动物">
          {animals.map((animal, position) => (
            <button key={animal.id} aria-pressed={animal === current} onClick={() => selectAnimal(position)}>
              <Image src={`/animals/portraits/${animal.id}.webp`} alt="" width={96} height={96} unoptimized draggable={false} />
              {animal.name}
            </button>
          ))}
        </nav>
      </section>
    </main>
  );
}
