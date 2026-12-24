"use client";

import Link from "next/link";
import { useAnimalDeck } from "@/hooks/useAnimalDeck";
import { useAnimalQuiz } from "@/hooks/useAnimalQuiz";
import { AnimalCard } from "./AnimalCard";
import { AnimalIcon } from "./AnimalIcon";
import { AnimalPortrait } from "./AnimalPortrait";
import { AnimalQuiz } from "./AnimalQuiz";
import { GroupPicker } from "./GroupPicker";
import { ParentGuide } from "./ParentGuide";
import styles from "./animals.module.css";

export function AnimalBook() {
  const { round, solved, reading, audioError, next, replay, answer, exit } = useAnimalQuiz();
  const { group, selectGroup, current, selectAnimal, turn } = useAnimalDeck(!round);
  const { animals } = group;

  return (
    <main className={styles.book}>
      <header className={styles.header}>
        <h1><AnimalIcon name="paw" />动物认知卡</h1>
        <div className={styles.toolbar}>
          <nav className={styles.modes} aria-label="选择玩法">
            <button aria-pressed={!round} onClick={exit}><AnimalIcon name="book" />认一认</button>
            <button aria-pressed={!!round} onClick={round ? replay : next}><AnimalIcon name="search" />找一找</button>
          </nav>
          {!round && <GroupPicker group={group} onSelect={selectGroup} />}
        </div>
        <div className={styles.tools}>
          <ParentGuide />
          <Link href="/" aria-label="返回首页"><AnimalIcon name="home" /></Link>
        </div>
      </header>

      {round ? (
        <AnimalQuiz
          round={round}
          solved={solved}
          reading={reading}
          audioError={audioError}
          onAnswer={answer}
          onNext={next}
          onReplay={replay}
        />
      ) : (
        <section className={styles.stage} aria-label={group.label}>
          <p className="sr-only" role="status">{group.label}，{current.name}，{current.fact}</p>
          <div className={styles.deck}>
            <AnimalCard key={current.id} animal={current} turn={turn} />
            {([-1, 1] as const).map((step) => (
              <button key={step} className={styles.turn} data-step={step} aria-label={step === -1 ? "上一张" : "下一张"} onClick={() => turn(step)}>
                <AnimalIcon name="arrow" />
              </button>
            ))}
          </div>

          <nav className={styles.portraits} aria-label="选择动物">
            {animals.map((animal) => (
              <button key={animal.id} aria-pressed={animal === current} onClick={() => selectAnimal(animal)}>
                <AnimalPortrait animal={animal} />
                {animal.name}
              </button>
            ))}
          </nav>
        </section>
      )}
    </main>
  );
}
