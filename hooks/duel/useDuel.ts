import { useCallback, useEffect, useState } from "react";
import { DuelAudio } from "@/lib/duel/audio";
import { loadArt, type ArtSet } from "@/lib/duel/render/loading";
import type { Match, Pair, Side } from "@/lib/duel/roster";
import type { RecordLine } from "@/lib/duel/state";
import { initialMatch } from "./useSelection";

export interface Result {
  winner: Side;
  scores: Pair<number>;
  records: Pair<RecordLine>;
}
type View = "selection" | "loading" | "battle" | "error";
type Modal = "guide" | "pause" | null;

export function useDuel() {
  const [audio] = useState(() => new DuelAudio());
  const [muted, setMuted] = useState(false);
  const [match, setMatch] = useState(initialMatch);
  const [art, setArt] = useState<ArtSet>();
  const [view, setView] = useState<View>("selection");
  const [modal, setModal] = useState<Modal>(null);
  const [result, setResult] = useState<Result>();
  const [attempt, setAttempt] = useState(0);
  const playing = view === "battle" && !modal && !result;

  useEffect(() => () => audio.dispose(), [audio]);
  useEffect(() => { audio.music(playing, muted); }, [audio, playing, muted]);

  const pause = useCallback(() => setModal("pause"), []);
  const close = () => setModal(null);

  async function start(selected: Match) {
    audio.reset();
    audio.unlock();
    setView("loading");
    setMatch(selected);
    setResult(undefined);
    close();
    try {
      setArt(await loadArt(selected));
      setView("battle");
      if (document.hidden) pause();
    } catch {
      setView("error");
    }
  }

  function restart() {
    audio.reset();
    setResult(undefined);
    close();
    setAttempt(value => value + 1);
  }

  function leave() {
    setView("selection");
    setArt(undefined);
    setResult(undefined);
    close();
    audio.reset();
  }

  return {
    view, modal, match, art, audio, muted, playing, result, attempt, start, pause, close, leave, restart,
    finish: setResult, guide: () => setModal("guide"), toggleMute: () => setMuted(value => !value),
  };
}
