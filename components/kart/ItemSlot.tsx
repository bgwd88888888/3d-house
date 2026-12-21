import type { Game } from "@/hooks/kart/useKart";
import { ITEMS } from "@/lib/kart/items";
import type { Telemetry } from "@/lib/kart/telemetry";
import { Icon } from "./Icon";
import ui from "./hud.module.css";

export function ItemSlot({ game, inventory }: { game: Game; inventory: NonNullable<Telemetry["inventory"]> }) {
  const { item, incoming, shield, strikes } = inventory;
  const info = item && ITEMS[item];
  return (
    <>
      <button type="button" className={ui.slot} aria-label="使用道具 (Q)"
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId);
          game.press(e.pointerId, "item");
        }}
        onPointerUp={e => game.press(e.pointerId)} onLostPointerCapture={e => game.press(e.pointerId)}>
        <i style={{ color: info?.color }}><Icon name={!item ? "box" : item === "overdrive" ? "bolt" : item} size={25} /></i>
        <div><strong>{info?.name ?? "道具箱"}{!game.touch && "  [Q]"}</strong>
          <small>{info?.tip ?? (strikes ? `已命中 ${strikes} 次` : "拾取闪电方块")}</small></div>
      </button>
      {(incoming || shield > 0) && <div className={ui.alert} data-safe={shield > 0}>
        {shield > 0 ? `护盾　${shield.toFixed(1)}s` : "追踪弹接近"}
      </div>}
    </>
  );
}
