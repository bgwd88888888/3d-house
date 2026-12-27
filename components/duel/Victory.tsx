import type { Result } from "@/hooks/duel/useDuel";
import { fighters, player, portrait, type Match } from "@/lib/duel/roster";
import { Dialog } from "./Dialog";
import styles from "./victory.module.css";
import game from "./game.module.css";

interface Props {
  result: Result;
  match: Match;
  onAgain: () => void;
  onLeave: () => void;
}

export function Victory({result, match, onAgain, onLeave}: Props) {
  const {winner, scores, records} = result;
  const heroId = match.picks[winner];
  const tag = player(winner,match.mode);
  return (
    <Dialog title={`${tag} · ${fighters[heroId].name}获胜`} illustrated>
      <div className={styles.banner} style={{backgroundImage: `url(${portrait(heroId)})`}}>
        <div className={styles.score}>
          <span>1P</span>{scores.join(" ∶ ")}<span>{player(1,match.mode)}</span>
        </div>
      </div>
      <div className={styles.summary}>
        <div className={styles.stats}>
          {([["命中次数", "hits"], ["最高连击", "longest"], ["成功格挡", "guards"]] as const).map(([name, value]) => (
            <div key={value}>
              <b>{records[0][value]}</b>{name}<b>{records[1][value]}</b>
            </div>
          ))}
        </div>
        <div className={game.actions}>
          <button onClick={onAgain}>再战一场</button>
          <button onClick={onLeave}>返回选角</button>
        </div>
      </div>
    </Dialog>
  );
}
