import type { Ref } from "react";
import { RACERS } from "@/lib/kart/racers";
import ui from "./racers.module.css";

function Portrait({ index }: { index: number }) {
  const { hair, shade, light, iris, color } = RACERS[index];
  return (
    <svg aria-hidden viewBox="0 0 56 56">
      <circle cx="28" cy="28" r="28" fill={color} />
      <path d="M-8 50 54 6v53H3Z" fill={shade} opacity=".45" />
      <path d="M6 57q3-16 22-16t22 16" fill="#1a1b35" />
      {index === 0 && <path d="M7 32q-6 1-5 14l9-6h34l9 6q1-13-5-14" fill={shade} />}
      <path d="M7 28Q7 6 28 6t21 22l-4 13-9 8H20l-9-8Z" fill="#141b32" />
      <path d="M8 21Q13 4 28 5q15 0 20 16L28 18Z" fill={shade} />
      <path d="M16 17 22 6l4-1-3 11Zm24 0L34 6l-4-1 3 11Z" fill={light} />
      <path d="M10 21q18-6 36 0" stroke={color} strokeWidth="2" fill="none" />
      {index === 2 ? <>
        <path d="M9 23q19-6 38 0l-3 12-16 4-16-4Z" fill="#334674" />
        <path d="M10 25l18 5 18-5-3 4-15 4-15-4Z" fill={iris} />
      </> : <>
        <path d="M10 23q18-6 36 0l-3 11-15 4-15-4Z" fill="#ffdbc1" />
        <path d="M10 23q18-6 36 0l-3 9-4-9-5 2-3-3-4 4-5-4-5 3-4 7Z" fill={hair} />
        {[20, 36].map(x => <g key={x}>
          <ellipse cx={x} cy="30.5" rx="3.15" ry="3.2" fill={iris} />
          <circle cx={x - 1} cy="29.6" r="1.2" fill="white" />
          <path d={`M${x - 4} 28q4-1 8 0`} stroke={shade} strokeWidth="1.8" fill="none" />
        </g>)}
      </>}
      <path d="M22 42h12m-11 3h10M7 27v5m42-5v5" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function RacerPicker({ racer, choose, ref, hidden }: { racer: number; hidden?: boolean; choose: (id: number) => void; ref: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className={ui.picker} style={hidden ? { visibility: "hidden" } : undefined} role="group" aria-label="选择车手">
      {RACERS.map(({ name }, i) =>
        <button type="button" key={name} title={name} aria-label={`车手${name}`} aria-pressed={racer === i} onClick={() => choose(i)}>
          <Portrait index={i} /><span>{name}</span>
        </button>)}
    </div>
  );
}
