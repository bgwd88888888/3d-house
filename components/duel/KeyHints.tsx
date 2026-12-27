import { controls, keyName } from "@/lib/duel/input";
import { player, sides, type Mode } from "@/lib/duel/roster";
import styles from "./battle.module.css";

export function KeyHints({mode}: {mode: Mode}) {
  return (
    <div className={styles.hints}>
      {sides.map(side => (
        <div key={side}>
          {side === 1 && mode === "solo" ? <span>双击移动键闪避</span> : (
            <>
              <b>{player(side,mode)}</b>
              <kbd>{keyName(controls[side].left)} {keyName(controls[side].right)}</kbd>移动
              <kbd>{keyName(controls[side].jump)}</kbd>跳跃
              <kbd>{keyName(controls[side].guard)}</kbd>格挡
            </>
          )}
        </div>
      ))}
    </div>
  );
}
