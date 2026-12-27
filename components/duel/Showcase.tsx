import { fighters, player, portrait, type Match, type Side } from "@/lib/duel/roster";
import styles from "./select.module.css";

interface Props {
  match: Match;
  side: Side;
  current: boolean;
  onActivate: () => void;
}

export function Showcase({match, side, current, onActivate}: Props) {
  const id = match.picks[side];
  const hero = fighters[id];
  const tag = player(side, match.mode);
  return (
    <button type="button" className={styles.showcase} data-side={side} aria-pressed={current}
      aria-label={`为 ${tag} 选择角色，当前${hero.name}`} onClick={onActivate}>
      <span key={id} className={styles.art} style={{backgroundImage: `url(${portrait(id)}),url(/games/duel/card${id}.webp)`}} />
      <span className={styles.signature}>
        <span className={styles.title}>
          <b>{tag}</b><i />{hero.title}
        </span>
        <strong key={hero.name}>{hero.name}</strong>
        <span className={styles.technique}>
          <span>绝技</span>{hero.skill}<i /><em>{hero.hint}</em>
        </span>
      </span>
    </button>
  );
}
