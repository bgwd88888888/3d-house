import type { Game } from "@/hooks/kart/useKart";
import type { Action } from "@/lib/kart/input";
import { Icon } from "./Icon";
import ui from "./hud.module.css";

function Pedal({ game, action, label }: { game: Game; action: Action; label: string }) {
  return <button type="button" aria-label={label} onContextMenu={e => e.preventDefault()}
    onPointerDown={e => {
      e.currentTarget.setPointerCapture(e.pointerId);
      game.press(e.pointerId, action);
    }}
    onLostPointerCapture={e => game.press(e.pointerId)}
    onPointerUp={e => game.press(e.pointerId)} onPointerCancel={e => game.press(e.pointerId)}>
    {action === "left" || action === "right" ? <Icon name={action} size={27} /> : label}
  </button>;
}

export function TouchControls({ game }: { game: Game }) {
  return (
    <div className={ui.touch}>
      <div>
        <Pedal game={game} action="left" label="左转" />
        <Pedal game={game} action="right" label="右转" />
        <button type="button" onClick={game.reset}>复位</button>
      </div>
      <div>
        <Pedal game={game} action="brake" label="刹车" />
        <Pedal game={game} action="drift" label="漂移" />
        <Pedal game={game} action="boost" label="氮气" />
      </div>
    </div>
  );
}
