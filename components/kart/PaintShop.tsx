import type { Game } from "@/hooks/kart/useKart";
import { available, colorsFor, SCHEMES } from "@/lib/kart/paint";
import { Icon } from "./Icon";
import { Primary, Tool } from "./Controls";
import ui from "./garage.module.css";
import styles from "./game.module.css";

export function PaintShop({ game, selected }: { game: Game; selected: number }) {
  const { collection, equip, saved } = game.paint;
  const locked = !available(selected, collection);
  return (
    <section className={ui.choose} aria-label="赛车涂装">
      <div className={ui.paint}>
        <div className={ui.subhead}>
          <h2><i className={styles.slash} />赛车涂装</h2>
          <Tool icon="close" label="返回赛事设置" action={() => game.previewPaint()} />
        </div>
        <div className={ui.swatches}>
          {SCHEMES.map((scheme, i) => {
            const { paint, trim } = colorsFor(game.choice.kart, i);
            return (
              <button type="button" key={scheme.name} onClick={() => game.previewPaint(i)} aria-pressed={i === selected}>
                <span style={{ background: `linear-gradient(115deg,${paint} 55%, ${trim} 56% 68%, ${paint} 69% 75%, ${trim} 76% 82%, ${paint} 83%)` }} />
                <strong>{scheme.name}</strong>
                {i === collection.active ? <Icon name="check" size={18} /> :
                  !available(i, collection) && <Icon name="lock" size={16} />}
              </button>
            );
          })}
        </div>
        <p>{locked ? SCHEMES[selected].task + "后解锁" : saved ? "涂装不影响赛车性能" : "当前浏览器无法保存涂装"}</p>
        {locked ? <Primary label="返回车库" action={() => game.previewPaint()} /> :
          <Primary label={collection.active === selected ? "完成" : "使用涂装"} action={equip} />}
      </div>
    </section>
  );
}
