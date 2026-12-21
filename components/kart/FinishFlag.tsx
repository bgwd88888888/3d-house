import { formatTime } from "@/lib/kart/grid";
import ui from "./dialogs.module.css";

export function FinishFlag({ time, place, onSkip }: { time: number; place?: number; onSkip: () => void }) {
  return (
    <button type="button" className={ui.flag} onClick={onSkip} aria-label="跳过冲线镜头，查看成绩">
      <strong>FINISH</strong>
      <span>{place && <b>第 {place} 名</b>}{formatTime(time)}</span>
    </button>
  );
}
