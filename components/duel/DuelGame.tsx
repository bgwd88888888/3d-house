"use client";

import { useSyncExternalStore } from "react";
import { useDuel } from "@/hooks/duel/useDuel";
import { Victory } from "./Victory";
import { Battle } from "./Battle";
import { Dialog } from "./Dialog";
import { Guide } from "./Guide";
import { Selection } from "./Selection";
import { Toolbar } from "./Toolbar";
import styles from "./game.module.css";

// Account for the editor controls on hosted copies, without shrinking the standalone game.
const subscribe = () => () => {};
const hosted = () => location.hostname.endsWith(".chatgpt.site");

export function DuelGame() {
  const hasTools = useSyncExternalStore(subscribe, hosted, () => false);
  const game = useDuel();
  const {view, modal, art, match, result, close} = game;

  return (
    <main data-hosted={hasTools || undefined} className={styles.game} onPointerDown={() => game.audio.unlock()}
      onClick={e => { if (e.detail > 0 && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur(); }}>
      {view === "selection" && <Selection initial={match} enabled={!modal}
        onStart={game.start} onPick={() => game.audio.pick()} />}
      {view === "loading" && <div role="status" className={styles.loading}>正在布置擂台…</div>}
      {view === "battle" && art && <Battle key={game.attempt} match={match} art={art} audio={game.audio}
        playing={game.playing} onPause={game.pause} onFinish={game.finish} />}
      {(view === "selection" || view === "battle") && <Toolbar muted={game.muted} onMute={game.toggleMute}
        onGuide={game.guide} onPause={view === "battle" ? game.pause : undefined} />}
      {modal === "guide" && <Dialog title="操作说明" onClose={close}><Guide /></Dialog>}
      {modal === "pause" && (
        <Dialog title="对决暂停" onClose={close}>
          <div className={styles.actions}>
            <button onClick={close}>继续对决</button>
            <button onClick={game.restart}>重新开局</button>
            <button onClick={game.leave}>返回选角</button>
          </div>
        </Dialog>
      )}
      {view === "error" && (
        <Dialog title="擂台加载失败">
          <div className={styles.actions}>
            <button onClick={() => game.start(match)}>重新加载</button>
            <button onClick={game.leave}>返回选角</button>
          </div>
        </Dialog>
      )}
      {result && <Victory result={result} match={match} onAgain={game.restart} onLeave={game.leave} />}
    </main>
  );
}
