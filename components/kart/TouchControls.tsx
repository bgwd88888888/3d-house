import type { Game } from "@/hooks/kart/useKart";
import { useTouchButtons } from "@/hooks/kart/useTouchButtons";
import { useTouchBounds, useTouchLayout } from "@/hooks/kart/useTouchLayout";
import { padKeys } from "@/lib/kart/pad";
import type { Telemetry } from "@/lib/kart/telemetry";
import { SteeringStick } from "./SteeringStick";
import { TouchKey } from "./TouchKey";
import ui from "./touch.module.css";

export function TouchControls({ game, stats }: { game: Game; stats: Telemetry }) {
  const { pad, boxes, area } = useTouchLayout(game.settings.layouts, game.settings.values.buttons);
  useTouchBounds(pad, area, game.room.open, game.frameKeys);
  const { control } = game.settings.values;
  const { bind } = useTouchButtons(game.press, boxes, control === 1);
  return (
    <div className={ui.pad} ref={pad} onContextMenu={e => e.preventDefault()}>
      {control === 2 && <SteeringStick press={game.press} boxes={boxes} />}
      {padKeys.map(key => (key !== "item" || stats.inventory) && (control !== 2 || key !== "left" && key !== "right") &&
        <TouchKey key={key} action={key} box={boxes[key]} stats={stats} {...bind(key)} />)}
    </div>
  );
}
