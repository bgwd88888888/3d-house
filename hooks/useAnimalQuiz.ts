import { useState } from "react";
import { animals, type Animal } from "@/lib/animalCards";
import { createAnimalRound, getAnimalFeedback } from "@/lib/animalQuiz";
import { useAnimalSound } from "./useAnimalSound";

export type AnimalRound = {
  choices: Animal[];
  target: Animal;
  feedback: ReturnType<typeof getAnimalFeedback> | null;
  attempt: number;
};

export function useAnimalQuiz() {
  const [round, setRound] = useState<AnimalRound | null>(null);
  const { playing, play, stop } = useAnimalSound();
  const solved = round?.feedback?.result === "correct";

  function next() {
    if (round && !solved) return;
    const question = createAnimalRound(animals, round?.target);
    setRound({ ...question, feedback: null, attempt: 0 });
    // Start directly from the tap so mobile browsers can play the prompt.
    play("questions", question.target.id);
  }

  function replay() {
    if (round) play("questions", round.target.id);
  }

  function answer(pick: Animal) {
    if (!round || solved) return;
    const feedback = getAnimalFeedback(round.target, pick);
    setRound({ ...round, feedback, attempt: round.attempt + 1 });
    play("cues", feedback.clip);
  }

  function exit() {
    stop();
    setRound(null);
  }

  return { round, solved, reading: playing === "questions", audioError: playing === "error", next, replay, answer, exit };
}
