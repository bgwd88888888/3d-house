import type { Animal } from "./animalCards";

export function createAnimalRound(animals: readonly Animal[], previous?: Animal, random = Math.random) {
  const pool = [...animals];
  const choices = Array.from({ length: 9 }, () => {
    const index = Math.floor(random() * pool.length);
    return pool.splice(index, 1)[0];
  });
  const targets = choices.filter((animal) => animal !== previous);
  const target = targets[Math.floor(random() * targets.length)];

  return { choices, target };
}

export function getAnimalFeedback(target: Animal, pick: Animal) {
  const result = pick.id === target.id ? "correct" : "retry";
  return {
    pick,
    result,
    clip: `${result}/${pick.id}`,
    message: result === "correct" ? `对啦，是${pick.name}！` : `我是${pick.name}，再找找看！`,
  } as const;
}
