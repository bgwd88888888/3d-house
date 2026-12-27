import type { Game } from "@/hooks/kart/useKart";
import { assistModes, buttonSizes, qualityModes, steeringModes } from "@/lib/kart/settings";
import ui from "./dialogs.module.css";

const groups = [
  { key: "steering", title: "转向", options: steeringModes },
  { key: "assist", title: "防撞", options: assistModes },
  { key: "quality", title: "画质", options: qualityModes },
  { key: "buttons", title: "按键", options: buttonSizes },
] as const;

export function DrivingSettings({ settings, touch }: Pick<Game, "settings" | "touch">) {
  return (
    <div className={ui.settings} data-touch={touch}>
      {groups.map(({ key, title, options }) => (touch || key !== "buttons") && (
        <div key={key} role="group" aria-label={title}>
          <b>{title}</b>
          {options.map(({ label }, i) => (
            <button key={label} type="button" aria-pressed={settings.values[key] === i}
              onClick={() => settings.select(key, i)}>{label}</button>
          ))}
        </div>
      ))}
      {touch && <button className={ui.custom} type="button" onClick={() => settings.edit(true)}>自定义键位</button>}
    </div>
  );
}
