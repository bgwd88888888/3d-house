import type { Game } from "@/hooks/kart/useKart";
import { useTouchButtons } from "@/hooks/kart/useTouchButtons";
import { useTouchLayout } from "@/hooks/kart/useTouchLayout";
import { padKeys } from "@/lib/kart/pad";
import type { Telemetry } from "@/lib/kart/telemetry";
import { TouchKey } from "./TouchKey";
import ui from "./touch.module.css";

export function TouchControls({ game, stats }: { game: Game; stats: Telemetry }) {
  const { pad, boxes } = useTouchLayout(game.settings.layouts, game.settings.values.buttons);
  const { bind } = useTouchButtons(game.press, boxes);
  return (
    <div className={ui.pad} ref={pad} onContextMenu={e => e.preventDefault()}>
      {padKeys.map(key => (key !== "item" || stats.inventory) &&
        <TouchKey key={key} action={key} box={boxes[key]} stats={stats} {...bind(key)} />)}
    </div>
  );
}
