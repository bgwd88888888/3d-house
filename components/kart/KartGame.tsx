"use client";

import { useRef } from "react";
import { useKart } from "@/hooks/kart/useKart";
import { Garage } from "./Garage";
import { FinishFlag } from "./FinishFlag";
import { Guide, PauseMenu, Results } from "./RaceDialogs";
import { RaceHud } from "./RaceHud";
import styles from "./game.module.css";

export function KartGame() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useKart(canvas);
  return (
    <main className={styles.game} aria-label="弧光飞驰">
      <canvas className={styles.canvas} ref={canvas} aria-label="3D 卡丁车赛道" />
      {(!game.ready || game.error) && <div className={styles.loading} role="status">
        <strong>VOLT KART</strong>
        {!game.error && <i />}
        <span>{game.error || "正在准备赛道…"}</span>
      </div>}
      {game.ready && game.phase === "garage" && <Garage game={game} />}
      {game.phase === "race" && game.stats && <RaceHud game={game} stats={game.stats} />}
      {game.phase === "pause" && <PauseMenu game={game} />}
      {game.phase === "flag" && game.result && <FinishFlag time={game.result.time}
        place={game.choice.mode === "trial" ? undefined : game.result.place} onSkip={game.showResults} />}
      {game.phase === "finish" && game.result && <Results game={game} result={game.result} />}
      {game.guide && <Guide game={game} />}
    </main>
  );
}
