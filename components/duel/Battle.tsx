import { useBattle, type BattleProps } from "@/hooks/duel/useBattle";
import { arena } from "@/lib/duel/roster";
import { KeyHints } from "./KeyHints";
import { TouchPad } from "./TouchPad";
import styles from "./battle.module.css";

export function Battle(props: BattleProps) {
  const {canvas, input, status} = useBattle(props);
  return (
    <section className={styles.battle} onContextMenu={e => e.preventDefault()}>
      <div className={styles.back} style={{backgroundImage: `url(${arena(props.match.stage)})`}} />
      <canvas ref={canvas} aria-label="刃境决斗场，按 Esc 暂停" />
      <KeyHints mode={props.match.mode} />
      <div className={styles.pads} data-mode={props.match.mode}>
        <TouchPad input={input} side={0} status={status[0]} />
        {props.match.mode === "versus" && <TouchPad input={input} side={1} status={status[1]} />}
      </div>
    </section>
  );
}
