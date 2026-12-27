import { useEffect, useRef } from "react";
import type { Game } from "@/hooks/kart/useKart";
import { useLayoutEditor } from "@/hooks/kart/useTouchLayout";
import { keyLabels, padKeys } from "@/lib/kart/pad";
import { TouchKey } from "./TouchKey";
import ui from "./touch.module.css";

export function LayoutEditor({ settings }: Pick<Game, "settings">) {
  const dialog = useRef<HTMLDialogElement>(null);
  const editor = useLayoutEditor(settings.layouts, settings.values.buttons);
  const { pad, active, selected, area, boxes, draft, blocked, layout } = editor;
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog ref={dialog} className={ui.editor} aria-label="自定义键位" onCancel={() => settings.edit(false)}>
      <div className={ui.toolbar}>
        <div>
          <strong>{area.orientation === "portrait" ? "竖屏" : "横屏"} · {blocked ? "按键重叠" : "拖动按键"}</strong>
          <button type="button" onClick={editor.mirror}>{layout.leftHand ? "右手漂移" : "左手漂移"}</button>
          <button type="button" onClick={editor.reset}>重置</button>
          <button type="button" onClick={() => settings.edit(false)}>取消</button>
          <button type="button" disabled={blocked} onClick={() => settings.saveLayouts(draft)}>保存</button>
        </div>
        <div>
          <b>{active === "item" ? "道具" : keyLabels[active]}</b>
          {(["scale", "alpha"] as const).map(prop => {
            const value = Math.round((selected[prop] ?? 1) * 100);
            const label = prop === "scale" ? "大小" : "透明度";
            return <label key={prop}>{label}
              <input type="range" aria-label={label} min={prop === "scale" ? 70 : 25} max={prop === "scale" ? 145 : 100}
                step={5} value={value} onChange={e => editor.change({ [prop]: Number(e.target.value) / 100 })} />
              <output>{value}%</output>
            </label>;
          })}
        </div>
      </div>
      <div ref={pad} className={ui.pad} onContextMenu={e => e.preventDefault()}>
        {padKeys.map(key => <TouchKey key={key} action={key} box={boxes[key]} {...editor.bind(key)} />)}
      </div>
    </dialog>
  );
}
