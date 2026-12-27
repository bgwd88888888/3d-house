import type { CSSProperties } from "react";
import type { Game } from "@/hooks/kart/useKart";
import { useKartStrip } from "@/hooks/kart/useKartStrip";
import { crests } from "@/lib/kart/crests";
import { KARTS } from "@/lib/kart/grid";
import ui from "./series.module.css";

export function SeriesPicker({ game }: { game: Game }) {
  const { strip, before, after } = useKartStrip(game.choice.kart);
  return (
    <div className={ui.series} role="group" aria-label="SSS 赛车">
      <div className={ui.count}>
        <b>SSS</b>
        <output aria-label="当前赛车序号">{game.choice.kart + 1} / {KARTS.length}</output>
      </div>
      <div ref={strip} className={ui.lineup} data-before={before} data-after={after}>
        {KARTS.map((spec, i) => (
          <button type="button" key={spec.id} className={ui.kart} aria-pressed={game.choice.kart === i}
            aria-label={`SSS ${spec.name} · ${spec.ports.length} 个喷口`} title={`${spec.equipment} · ${spec.style} (${i + 1})`}
            aria-keyshortcuts={String(i + 1)} style={{ "--glint": spec.core } as CSSProperties} onClick={() => game.select({ kart: i })}>
            <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden><path d={crests[spec.id]} /></svg>
            <span>{spec.name}<small>{spec.ports.length} 喷口</small></span>
          </button>
        ))}
      </div>
      <button type="button" className={ui.fire} onClick={game.toggleJets} title="车尾试喷 (X)" aria-label="试喷" aria-pressed={game.firing}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M12 1c1 6-5 7-4 12-2-1-2-3-2-5-6 8-1 15 6 15 9 0 12-11 5-16 0 3-1 4-2 4 1-4 0-7-3-10Zm0 12c4 3 4 7 0 8-4-1-3-4-1-6v2c1-1 2-2 1-4Z" />
        </svg>
        {game.firing ? "收起" : "试喷"}
      </button>
    </div>
  );
}
