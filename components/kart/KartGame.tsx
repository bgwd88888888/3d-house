"use client";

import { useRef } from "react";
import { useKart } from "@/hooks/kart/useKart";
import { KeyboardEditor } from "./KeyboardEditor";
import { LayoutEditor } from "./LayoutEditor";
import { Garage } from "./Garage";
import { KartRoom } from "./KartRoom";
import { Latency } from "./Latency";
import { FinishFlag } from "./FinishFlag";
import { MusicDialog } from "./MusicDialog";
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
      {game.ready && !game.error && game.phase === "garage" && game.room.open && <KartRoom game={game} />}
      {game.phase === "race" && game.stats && <RaceHud game={game} stats={game.stats} />}
      {game.ready && !game.error && game.phase !== "pause" &&
        <span className={styles.fps} data-garage={game.phase === "garage"}>
          {game.phase === "race" && game.room.lobby && <Latency ms={game.room.latency[game.room.lobby.slot]} />}
          <span aria-label="实时帧率"><b>{game.fps ?? "–"}</b> FPS</span>
        </span>}
      {game.phase === "pause" && !game.settings.editing && <PauseMenu game={game} />}
      {game.phase === "flag" && game.result && <FinishFlag time={game.result.time}
        place={game.choice.mode === "trial" ? undefined : game.result.place} onSkip={game.showResults} />}
      {game.phase === "finish" && game.result && <Results game={game} result={game.result} />}
      {game.guide && !game.settings.editing && <Guide game={game} />}
      {game.audio.open && <MusicDialog audio={game.audio} />}
      {game.settings.editing && (game.touch ? <LayoutEditor settings={game.settings} /> : <KeyboardEditor settings={game.settings} />)}
    </main>
  );
}
