import ui from "./latency.module.css";

export function Latency({ ms }: { ms?: number | null }) {
  const bars = ms == null ? 0 : ms < 60 ? 3 : ms < 120 ? 2 : 1;
  const quality = ["测量中", "较差", "一般", "良好"][bars];
  return (
    <span className={ui.latency} data-bars={bars} title={`网络质量 · ${quality}`}>
      <svg viewBox="0 0 14 12" width="14" height="12" aria-hidden>
        {[0, 1, 2].map(i => <rect key={i} x={i * 5} y={8 - 4 * i} width="3.5" height={4 + 4 * i}
          rx="0.9" fill="currentColor" opacity={i < bars ? 1 : 0.32} />)}
      </svg>
      {ms ?? "–"} ms
    </span>
  );
}
