import { useCallback, useEffect, useState } from "react";
import { animalGroups, animals, type AnimalGroup } from "@/lib/animalCards";

export function useAnimalDeck(enabled: boolean) {
  const [current, selectAnimal] = useState(animals[0]);
  const group = animalGroups.find((item) => item.animals.includes(current))!;

  function selectGroup(next: AnimalGroup) {
    if (next !== group) selectAnimal(next.animals[0]);
  }

  const turn = useCallback((step: -1 | 1) => {
    selectAnimal((animal) => animals[(animals.indexOf(animal) + step + animals.length) % animals.length]);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented) return;
      if (event.target instanceof Element && event.target.closest("dialog")) return;
      if (event.key === "ArrowLeft") turn(-1);
      if (event.key === "ArrowRight") turn(1);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, turn]);

  return { group, selectGroup, current, selectAnimal, turn };
}
