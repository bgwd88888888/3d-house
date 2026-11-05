import type { CSSProperties } from "react";
import { STICK_CATCH_WINDOW_MS, type StickCatchStick } from "@/lib/stickCatchRound";
import type { StickCatchLane } from "@/lib/stickCatchSchedule";
import styles from "./StickCatchGame.module.css";

type Props = {
  lane: StickCatchLane;
  stick: StickCatchStick;
  now: number;
  enabled: boolean;
  onGrab: (lane: StickCatchLane) => void;
};

function fallProgress(stick: StickCatchStick, now: number) {
  switch (stick.status) {
    case "hanging": return 0;
    case "falling": return Math.min(1, Math.max(0, (now - stick.releasedAt) / STICK_CATCH_WINDOW_MS));
    case "caught": return stick.reactionMs / STICK_CATCH_WINDOW_MS;
    case "missed": return 1;
  }
}

export function StickCatchColumn({ lane, stick, now, enabled, onGrab }: Props) {
  const number = lane + 1;
  const travel = fallProgress(stick, now) ** 2;
  const feedback = stick.status === "caught" ? `${Math.round(stick.reactionMs)} ms` : "漏接";

  return (
    <button
      type="button"
      className={styles.column}
      aria-label={`接第 ${number} 根`}
      aria-keyshortcuts={String(number)}
      data-state={stick.status}
      disabled={!enabled}
      onPointerDown={(event) => {
        if (event.button === 0) onGrab(lane);
      }}
      onKeyDown={(event) => {
        if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
      }}
      onClick={(event) => {
        if (event.detail === 0) onGrab(lane);
      }}
    >
      <span className={styles.track} aria-hidden="true">
        <span className={styles.hook} />
        <span className={styles.stick} style={{ "--travel": travel } as CSSProperties} />
        {stick.status === "caught" || stick.status === "missed" ? (
          <span className={styles.feedback}>{feedback}</span>
        ) : null}
      </span>
      <span className={styles.keyCap} aria-hidden="true">{number}</span>
    </button>
  );
}
