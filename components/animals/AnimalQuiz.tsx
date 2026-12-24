import type { AnimalRound } from "@/hooks/useAnimalQuiz";
import type { Animal } from "@/lib/animalCards";
import { AnimalIcon } from "./AnimalIcon";
import { AnimalPortrait } from "./AnimalPortrait";
import styles from "./animals.module.css";

type Props = {
  round: AnimalRound;
  solved: boolean;
  reading: boolean;
  audioError: boolean;
  onAnswer: (animal: Animal) => void;
  onNext: () => void;
  onReplay: () => void;
};

export function AnimalQuiz({ round, solved, reading, audioError, onAnswer, onNext, onReplay }: Props) {
  const { target, choices, feedback, attempt } = round;

  return (
    <section className={styles.quiz} aria-label="找一找">
      <h2 aria-live="polite">找找看，<strong>{target.name}</strong>是哪一个？</h2>
      <div className={styles.grid}>
        {choices.map((animal) => (
          <button
            key={animal.id}
            aria-label={animal.name}
            aria-disabled={solved}
            data-result={feedback?.pick === animal ? feedback.result : undefined}
            onClick={() => onAnswer(animal)}
          >
            <AnimalPortrait animal={animal} />
            {feedback?.pick === animal && (
              <span key={attempt} aria-hidden="true">{solved ? <AnimalIcon name="check" /> : animal.name}</span>
            )}
          </button>
        ))}
      </div>
      <p role="status" className={styles.feedback} data-solved={solved}>
        {audioError && !solved ? (
          <span role="alert">声音没能播放，请再试一次</span>
        ) : (
          feedback?.message
        )}
      </p>
      <div className={styles.sounds}>
        <button data-sound={solved ? "next" : "questions"} data-reading={reading} onClick={solved ? onNext : onReplay}>
          {solved ? <>下一题<AnimalIcon name="arrow" /></> : <><AnimalIcon name="speaker" />再听一次</>}
        </button>
      </div>
    </section>
  );
}
