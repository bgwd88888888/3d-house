import { useEffect, useState } from "react";
import { binding } from "@/lib/duel/input";
import { fighters, stages, type Match, type Mode, type Pair, type Side } from "@/lib/duel/roster";

export const initialMatch: Match = { picks: [0, 1], stage: 0, mode: "versus" };

export function useSelection(initial: Match, enabled: boolean, start: (match: Match) => void, sound: () => void) {
  const [match, setMatch] = useState(initial);
  const [active, setActive] = useState<Side>(0);

  function select(side: Side, index: number) {
    setMatch(prev => {
      const picks: Pair<number> = [...prev.picks];
      picks[side] = index;
      return {...prev, picks};
    });
    setActive(side === 0 ? 1 : 0);
    sound();
  }

  function shuffle() {
    const first = Math.floor(Math.random() * fighters.length);
    const second = (first + 1 + Math.floor(Math.random() * (fighters.length - 1))) % fighters.length;
    setMatch(prev => ({...prev, picks: [first, second]}));
    sound();
  }

  function mode(value: Mode) {
    setMatch(prev => ({...prev, mode: value}));
    setActive(0);
    sound();
  }

  function stage(direction: number) {
    setMatch(prev => ({...prev, stage: (prev.stage + direction + stages.length) % stages.length}));
    sound();
  }

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
      if (e.code === "Enter" && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        start(match);
        return;
      }
      const key = binding(e.code);
      if (!key) return;
      const [side, action] = key;
      if (action !== "left" && action !== "right") return;
      e.preventDefault();
      if (e.target instanceof HTMLButtonElement) e.target.blur();
      const count = fighters.length;
      const index = (match.picks[side] + (action === "left" ? -1 : 1) + count) % count;
      select(side, index);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return {match, active, setActive, select, shuffle, mode, stage};
}
