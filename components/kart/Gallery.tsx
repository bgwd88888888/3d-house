import { KARTS } from "@/lib/kart/grid";
import { RACERS } from "@/lib/kart/racers";
import { detailViews, type DetailView } from "@/lib/kart/render/modelViewer";
import type { Game } from "@/hooks/kart/useKart";
import { useModelOrbit } from "@/hooks/kart/useModelOrbit";
import { Tool } from "./Controls";
import { Icon } from "./Icon";
import ui from "./gallery.module.css";

export function Gallery({ game }: { game: Game }) {
  const { kart,racer } = game.choice;
  const orbit = useModelOrbit(game.orbit);
  return (
    <section className={ui.gallery} aria-label="赏车">
      <div className={ui.orbit} {...orbit} />
      <header>
        <button type="button" onClick={() => game.inspect()}><Icon name="back" />返回车库</button>
        <strong>{KARTS[kart].name} <i>{KARTS[kart].model}</i> <small>{kart + 1} / {KARTS.length}</small></strong>
        <button type="button" onClick={() => game.select({racer:(racer+1)%RACERS.length})} title="切换车手">
          {RACERS[racer].name}<Icon name="rotate" />
        </button>
      </header>
      <footer>
        <p>{game.touch ? "拖动旋转 · 双指缩放" : "拖动旋转 · 滚轮缩放"} · 再点当前视角复位</p>
        <div className={ui.views}>
          <Tool icon="left" label="上一辆车" action={() => game.cycleKart(-1)} />
          <nav aria-label="赏车视角">
            {(Object.keys(detailViews) as DetailView[]).map(view =>
              <button key={view} type="button" aria-pressed={view===game.detail} onClick={()=>game.inspect(view)}>
                {detailViews[view]}
              </button>)}
          </nav>
          <Tool icon="right" label="下一辆车" action={() => game.cycleKart(1)} />
        </div>
      </footer>
    </section>
  );
}
