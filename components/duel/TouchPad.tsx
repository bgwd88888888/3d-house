import { actions, legends, type DuelInput } from "@/lib/duel/input";
import type { Readiness } from "@/lib/duel/render/readiness";
import type { Side } from "@/lib/duel/roster";
import styles from "./battle.module.css";

const symbols = {left:"◀", right:"▶", jump:"跃", guard:"守", strike:"击", skill:"技", ultimate:"奥"};

export function TouchPad({input, side, status}: {input: DuelInput; side: Side; status: Readiness}) {
  return (
    <div className={styles.pad} data-player={side}>
      {actions.map(key => (
        <button key={key} aria-label={`${side+1}P ${legends[key]}`} data-key={key}
          data-cooling={key === "skill" && status.cooldown > 0 || undefined}
          data-charged={key === "ultimate" && status.charged || undefined}
          onPointerDown={e => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            input.press(String(e.pointerId),side,key);
          }}
          onPointerUp={e => input.release(String(e.pointerId))}
          onLostPointerCapture={e => input.release(String(e.pointerId))}
          onPointerCancel={e => input.release(String(e.pointerId))}>
          {key === "skill" && status.cooldown ? status.cooldown : symbols[key]}
        </button>
      ))}
    </div>
  );
}
