"use client";

import Link from "next/link";
import { useStickCatch } from "@/hooks/useStickCatch";
import { STICK_CATCH_LANES } from "@/lib/stickCatchSchedule";
import { StickCatchColumn } from "./StickCatchColumn";
import styles from "./StickCatchGame.module.css";

const PHASE_LABELS = {
  idle: "待机",
  countdown: "准备",
  playing: "挑战中",
  finished: "本轮结束",
  interrupted: "已中断",
};

export function StickCatchGame() {
  const { phase, countdown, sticks, now, stats, emptyGrabs, start, grab } = useStickCatch();
  const active = phase === "countdown" || phase === "playing";
  const total = STICK_CATCH_LANES.length;
  const perfect = stats.caught === total && emptyGrabs === 0;
  const scoreItems = [
    { label: "接住", value: `${stats.caught}/${total}` },
    { label: "平均反应", value: stats.averageReactionMs === null ? "—" : `${stats.averageReactionMs} ms` },
    { label: "空抓", value: emptyGrabs },
  ];

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.topBar}>
          <Link className={styles.back} href="/">← 返回庭院</Link>
          <span className={styles.eyebrow}>GEO CITY ARCADE</span>
        </header>

        <section aria-labelledby="stick-catch-title">
          <div className={styles.intro}>
            <div>
              <p className={styles.eyebrow}>反应挑战</p>
              <h1 id="stick-catch-title">接棍子<span>.</span></h1>
            </div>
            <p>看见棍子脱钩，就点它所在的列。<br />电脑也可按 <kbd>1</kbd>–<kbd>6</kbd>。</p>
          </div>

          <dl className={styles.scoreboard}>
            {scoreItems.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>

          <div className={styles.machine}>
            <div className={styles.machineHeader}>
              <span className={styles.eyebrow}>DROP TEST / 06</span>
              <span className={styles.signal} data-phase={phase} role="status">{PHASE_LABELS[phase]}</span>
            </div>
            <div className={styles.board}>
              <div className={styles.rail} aria-hidden="true" />
              <div className={styles.columns} role="group" aria-label="六条接取列">
                {STICK_CATCH_LANES.map((lane) => (
                  <StickCatchColumn
                    key={lane}
                    lane={lane}
                    stick={sticks[lane]}
                    now={now}
                    enabled={phase === "playing"}
                    onGrab={grab}
                  />
                ))}
              </div>
              {countdown > 0 ? <div className={styles.countdown} aria-hidden="true">{countdown}</div> : null}
            </div>
            <p className={styles.machineFooter}>已处理 {stats.settled}/{total} 根</p>
          </div>

          <div className={styles.actions}>
            <p aria-live="polite">
              {phase === "finished" && perfect ? "完美接棒" : null}
              {phase === "finished" && !perfect ? `这轮接住了 ${stats.caught} 根` : null}
              {phase === "interrupted" ? "离开页面后，本轮已取消。" : null}
              {phase === "idle" ? "留意前后脚掉下来的两根。" : null}
            </p>
            <button type="button" className={styles.start} onClick={start} disabled={active}>
              {active ? "挑战中" : phase === "idle" ? "开始挑战" : "再来一局"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
