import type { Game } from "@/hooks/kart/useKart";
import { useKeyboardEditor } from "@/hooks/kart/useKeyboardEditor";
import { actionLabels, keyboardActions, keyLabel, type KeySlot } from "@/lib/kart/keyboard";
import { Primary } from "./Controls";
import { Icon } from "./Icon";
import { Dialog } from "./RaceDialogs";
import dialog from "./dialogs.module.css";
import ui from "./keyboard.module.css";

const columns = ["主键", "备用键"];
const slotLabel = ({ action, index }: KeySlot) => `${actionLabels[action]} · ${columns[index]}`;

type EditorActionsProps = { label: string; cancel: () => void; confirm: () => void; disabled?: boolean };

function EditorActions({ label, cancel, confirm, disabled }: EditorActionsProps) {
  return <div className={dialog.buttons}>
    <button type="button" className={dialog.secondary} onClick={cancel}>取消</button>
    <Primary label={label} action={confirm} disabled={disabled} />
  </div>;
}

export function KeyboardEditor({ settings }: Pick<Game, "settings">) {
  const close = () => settings.edit(false);
  const editor = useKeyboardEditor(settings.bindings, close);
  const { draft, capture } = editor;
  const conflict = capture?.conflict;
  const operation = capture && draft[capture.slot.action][capture.slot.index] ? "交换" : "移动";
  return <>
    <Dialog label="自定义键位">
      <div className={ui.editor}>
        <div className={dialog.row}>
          <h2>自定义键位</h2>
          <button type="button" className={ui.reset} onClick={editor.reset}><Icon name="reset" size={16} />恢复默认</button>
        </div>
        <p role="status" data-error={!!capture?.error}>
          {capture?.error || (capture ? `为「${slotLabel(capture.slot)}」按下新键，Esc 取消录入。` : "点击键位后按下新键。保存后，用同一浏览器打开本站即可沿用。")}
        </p>
        <div className={ui.scroll}>
          <table aria-label="比赛按键">
            <thead>
              <tr><th scope="col">操作</th>{columns.map(label => <th key={label} scope="col">{label}</th>)}<th aria-label="清除备用键" /></tr>
            </thead>
            <tbody>
              {keyboardActions.map(action => <tr key={action}>
                <th scope="row">{actionLabels[action]}</th>
                {([0, 1] as const).map(index => {
                  const slot = { action, index };
                  const code = draft[action][index];
                  const active = capture?.slot.action === action && capture.slot.index === index;
                  const label = code ? keyLabel(code) : "未设置";
                  return <td key={index}>
                    <button type="button" className={ui.key} aria-pressed={active} aria-label={`${slotLabel(slot)} ${label}`}
                      data-empty={!code} onClick={() => editor.select(active ? undefined : slot)}>
                      {active ? "请按键" : code ? label : "＋"}
                    </button>
                  </td>;
                })}
                <td>{draft[action][1] && <button type="button" className={ui.clear} title="清除备用键"
                  aria-label={`清除${actionLabels[action]}备用键`} onClick={() => editor.clear({ action, index: 1 })}>
                  <Icon name="close" size={16} />
                </button>}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <EditorActions label="保存" cancel={close} confirm={() => settings.saveBindings(draft)} disabled={!!capture} />
      </div>
    </Dialog>
    {capture && conflict && <Dialog label="键位冲突">
      <div className={ui.conflict}>
        <h2>{operation}键位？</h2>
        <p>该键已被「{slotLabel(conflict.other)}」占用，确认后将同时调整这两个键位。</p>
        {[capture.slot, conflict.other].map(({ action, index }) => (
          <div className={ui.change} key={action + index}>
            <b>{slotLabel({ action, index })}</b>
            <kbd>{keyLabel(draft[action][index]) || "—"}</kbd>
            <Icon name="right" size={16} />
            <kbd>{keyLabel(conflict.next[action][index]) || "—"}</kbd>
          </div>
        ))}
        <EditorActions label={`确认${operation}`} cancel={() => editor.select()} confirm={editor.confirm} />
      </div>
    </Dialog>}
  </>;
}
