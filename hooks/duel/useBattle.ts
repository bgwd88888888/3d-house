import { useEffect, useRef, useState } from "react";
import type { DuelAudio } from "@/lib/duel/audio";
import { binding, DuelInput, neutral } from "@/lib/duel/input";
import { decide } from "@/lib/duel/opponent";
import { drawArena } from "@/lib/duel/render/arena";
import type { ArtSet } from "@/lib/duel/render/loading";
import { readinessChanged, readiness } from "@/lib/duel/render/readiness";
import type { Match } from "@/lib/duel/roster";
import { step } from "@/lib/duel/simulation";
import { newDuel } from "@/lib/duel/state";
import type { Result } from "./useDuel";

export interface BattleProps {
  playing: boolean;
  match: Match;
  art: ArtSet;
  audio: DuelAudio;
  onPause: () => void;
  onFinish: (result: Result) => void;
}

const frame = 1000 / 60;

export function useBattle({playing, match, art, audio, onPause, onFinish}: BattleProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [game] = useState(() => newDuel(match));
  const [input] = useState(() => new DuelInput());
  const [status, setStatus] = useState(() => game.actors.map(readiness));

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d", {alpha: false})!;
    const touch = window.matchMedia("(any-pointer: coarse)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lastStatus = game.actors.map(readiness);
    const draw = () => {
      drawArena(ctx,game,art,touch.matches,reduce.matches);
      if (touch.matches && game.actors.some(a => readinessChanged(a,lastStatus[a.side]))) {
        lastStatus = game.actors.map(readiness);
        setStatus(lastStatus);
      }
    };
    const resize = () => {
      const scale = Math.min(2,window.devicePixelRatio,2880/Math.max(1,el.clientWidth));
      el.width = Math.max(1,Math.floor(el.clientWidth*scale));
      el.height = Math.max(1,Math.floor(el.clientHeight*scale));
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    if (!playing) return () => observer.disconnect();

    let id = 0;
    let prev = performance.now();
    let accumulated = 0;
    let bot = neutral();
    let thinking = 0;
    const loop = (now: number) => {
      accumulated += Math.max(0,Math.min(100,now-prev));
      prev = now;
      let advanced = false;
      while (accumulated >= frame) {
        const read = game.phase === "fight" && !game.stopped;
        if (read && match.mode === "solo" && --thinking <= 0) {
          bot = decide(game,Math.random());
          thinking = 12 + Math.floor(Math.random()*9);
        }
        const one = read ? input.sample(0,game.tick) : neutral();
        const two = !read ? neutral() : match.mode === "solo" ? bot : input.sample(1,game.tick);
        if (game.phase === "finish") input.clear();
        step(game,[one,two]);
        audio.update(game);
        advanced = true;
        accumulated -= frame;
        if (game.phase === "result" && game.winner !== null) {
          draw();
          onFinish({winner:game.winner,scores:game.scores,records:game.records});
          return;
        }
      }
      if (advanced) draw();
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);

    const down = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.code === "Escape") {
        e.preventDefault();
        if (!e.repeat) onPause();
        return;
      }
      const key = binding(e.code);
      if (!key || (key[0] && match.mode === "solo")) return;
      e.preventDefault();
      if (!e.repeat && game.phase !== "finish") input.press(e.code, ...key);
    };
    const up = (e: KeyboardEvent) => input.release(e.code);
    const hidden = () => { if (document.hidden) onPause(); };
    window.addEventListener("keydown",down);
    window.addEventListener("keyup",up);
    window.addEventListener("blur",onPause);
    document.addEventListener("visibilitychange",hidden);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(id);
      input.clear();
      window.removeEventListener("keydown",down);
      window.removeEventListener("keyup",up);
      window.removeEventListener("blur",onPause);
      document.removeEventListener("visibilitychange",hidden);
    };
  }, [game, playing, art, audio, input, match, onPause, onFinish]);

  return {canvas, input, status};
}
