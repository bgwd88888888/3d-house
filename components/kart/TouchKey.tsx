import type { ButtonHTMLAttributes } from "react";
import { keyLabels, type KeyBox, type PadKey } from "@/lib/kart/pad";
import { ITEMS } from "@/lib/kart/items";
import type { Telemetry } from "@/lib/kart/telemetry";
import { Icon } from "./Icon";
import ui from "./touch.module.css";

function DriftMark({ stats }: { stats?: Telemetry }) {
  return (
    <>
      <svg viewBox="0 0 40 32" className={ui.skid} aria-hidden>
        <g transform="rotate(13 22 11)" fill="currentColor">
          <path fillRule="evenodd" d="M8 12 11 5Q12 2 15 2H29Q32 2 33 5L36 12V20H31V18H13V20H8ZM13 10H31L29 5H15ZM11 13V15H17L16 13ZM33 13H28L27 15H33Z" />
        </g>
        <path d="M9 20C0 24 18 25 5 29M28 25C21 26 33 29 22 31" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <svg viewBox="0 0 100 100" className={ui.charge} fill="none" strokeWidth="5" aria-hidden>
        <circle cx="50" cy="50" r="47" stroke="var(--acid)" pathLength="1" strokeDasharray={`${stats?.doubleWindow || stats?.drift || 0} 1`} />
        <circle cx="50" cy="50" r="47" stroke="#ff68d6" pathLength="1" strokeDasharray={`${stats?.extra || 0} 1`} />
      </svg>
    </>
  );
}

type KeyProps = { action: PadKey; box: KeyBox; stats?: Telemetry } & ButtonHTMLAttributes<HTMLButtonElement>;

export function TouchKey({ action, box, stats, ...input }: KeyProps) {
  const item = stats?.inventory?.item;
  const info = action === "item" && item && ITEMS[item];
  const ready = stats && (action === "mini" ? !!stats.miniReady : action === "boost" &&
    (stats.time < 0 ? stats.time >= -0.45 : stats.nitro >= 1 && (!stats.boostLeft || stats.canChain)));
  const double = action === "drift" && !!stats?.doubleWindow;
  const { x, y, width, height, opacity } = box;
  const style = { left: x, top: y, width, height, opacity, "--key": width + "px", "--accent": info ? info.color : undefined };
  return (
    <button type="button" className={ui[action]} data-action={action} style={style} aria-label={keyLabels[action]}
      data-ready={ready} data-double={double} {...input}>
      {(action === "left" || action === "right") && (
        <svg viewBox="0 0 46 40" fill="currentColor" aria-hidden>
          <path d="M19 2H32L16 20L32 38H19L3 20Z" />
          <path d="M36 2H43L27 20L43 38H36L20 20Z" opacity=".52" />
        </svg>
      )}
      {action === "item" && <><Icon name={!item ? "box" : item === "overdrive" ? "bolt" : item} />{info ? info.name : "道具箱"}</>}
      {action === "brake" && <><Icon name="brake" />刹车</>}
      {action === "drift" && <><DriftMark stats={stats} />{double ? "双喷" : "漂移"}</>}
      {action === "boost" && <><Icon name="bolt" />氮气</>}
      {action === "mini" && <><Icon name="go" />{stats?.miniReady || "小喷"}</>}
    </button>
  );
}
