import type { Game } from "@/hooks/kart/useKart";
import { assistModes, buttonSizes, hapticModes, qualityModes, steeringModes, touchModes } from "@/lib/kart/settings";
import ui from "./dialogs.module.css";

const groups = [
  { key: "steering", title: "转向", options: steeringModes },
  { key: "assist", title: "防撞", options: assistModes },
  { key: "quality", title: "画质", options: qualityModes },
  { key: "control", title: "方向", options: touchModes, mobile: true },
  { key: "buttons", title: "按键", options: buttonSizes, mobile: true },
  { key: "haptics", title: "振动", options: hapticModes, mobile: true },
] as const;

export function DrivingSettings({ settings, touch }: Pick<Game, "settings" | "touch">) {
  return (
    <div className={ui.settings} data-touch={touch}>
      {groups.filter(group => !("mobile" in group) || touch && (group.key !== "haptics" || typeof navigator.vibrate === "function"))
        .map(({ key, title, options }) => (
        <div key={key} role="group" aria-label={title}>
          <b>{title}</b>
          {options.map(({ label }, i) => (
            <button key={label} type="button" aria-pressed={settings.values[key] === i}
              onClick={() => settings.select(key, i)}>{label}</button>
          ))}
        </div>
      ))}
      <button className={ui.custom} type="button" onClick={() => settings.edit(true)}>自定义键位</button>
      {!touch && !settings.bindingsSaved && <p role="status">浏览器无法保存键位，本次设置仅在当前页面有效。</p>}
    </div>
  );
}
