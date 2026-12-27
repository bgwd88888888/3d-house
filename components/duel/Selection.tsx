import { useSelection } from "@/hooks/duel/useSelection";
import { fighters, player, sides, stages, type Match } from "@/lib/duel/roster";
import { Icon } from "./Icon";
import { Showcase } from "./Showcase";
import styles from "./select.module.css";

interface Props {
  initial: Match;
  enabled: boolean;
  onStart: (match: Match) => void;
  onPick: () => void;
}

export function Selection({initial, enabled, onStart, onPick}: Props) {
  const {match, active, setActive, select, shuffle, mode, stage} = useSelection(initial, enabled, onStart, onPick);
  return (
    <section className={styles.menu} aria-label="选择角色">
      <div className={styles.scene}>
        {sides.map(side => (
          <Showcase key={side} match={match} side={side} current={active === side}
            onActivate={() => { setActive(side); onPick(); }} />
        ))}
        <div className={styles.versus} aria-hidden="true" />
        <div className={styles.ruled}>三局两胜</div>
        <div className={styles.flecks} aria-hidden="true">
          {Array.from({length: 21}, (_, i) => (
            <i key={i} style={{left: (i * 37 % 99) + "%", animationDelay: -0.79 * i + "s", animationDuration: (7 + i % 7) + "s"}} />
          ))}
        </div>
      </div>
      <h1 className={styles.logo}>刃境<span>决斗场</span><small>BLADEBOUND</small></h1>
      <div className={styles.mode} aria-label="对战模式">
        <button aria-pressed={match.mode === "versus"} onClick={() => mode("versus")}><Icon name="versus" />双人对决</button>
        <button aria-pressed={match.mode === "solo"} onClick={() => mode("solo")}><Icon name="solo" />人机对战</button>
      </div>
      <div className={styles.deck}>
        <div className={styles.heading}>
          <span><kbd>A</kbd><kbd>D</kbd> 1P 选角</span>
          <i />
          <h2 aria-live="polite" data-side={active}><b>{player(active, match.mode)}</b> 选择角色</h2>
          <i />
          <span>{player(1, match.mode)} 选角 <kbd>←</kbd><kbd>→</kbd></span>
        </div>
        <div className={styles.roster}>
          {fighters.map((hero, id) => {
            const chosen = sides.filter(side => match.picks[side] === id);
            return (
              <button key={hero.name} className={styles.card} data-side={chosen[0]}
                aria-label={`${hero.name}，${hero.title}`} aria-pressed={chosen.length > 0}
                onClick={() => select(active, id)}>
                <span className={styles.thumb} style={{backgroundImage: `url(/games/duel/card${id}.webp)`}} />
                <strong>{hero.name}</strong>
                {chosen.map(side => <b data-side={side} key={side}>{player(side, match.mode)}</b>)}
              </button>
            );
          })}
        </div>
        <div className={styles.footer}>
          <div className={styles.stage}>
            <button aria-label="上一座擂台" onClick={() => stage(-1)}>‹</button>
            <button onClick={() => stage(1)} aria-label={`擂台 ${stages[match.stage]}，点击切换`}>
              <Icon name="mountain" />{stages[match.stage]}
            </button>
            <button aria-label="下一座擂台" onClick={() => stage(1)}>›</button>
          </div>
          <button className={styles.start} onClick={() => onStart(match)}>
            开始对决<kbd><Icon name="enter" /></kbd>
          </button>
          <button className={styles.shuffle} onClick={shuffle}><Icon name="dice" />随机选角</button>
        </div>
      </div>
      <div className={styles.lesson}><Icon name="info" />双击移动键闪避<span>长按攻击键连击</span></div>
    </section>
  );
}
