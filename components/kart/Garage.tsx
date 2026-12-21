import type { CSSProperties } from "react";
import { tracks, type Game } from "@/hooks/kart/useKart";
import { formatTime, KARTS, LAPS, LEVELS, MODES, type Mode } from "@/lib/kart/grid";
import { Icon, type Glyph } from "./Icon";
import { Primary, Tool, Tools } from "./Controls";
import { PaintShop } from "./PaintShop";
import styles from "./game.module.css";
import ui from "./garage.module.css";

const modes: [Mode, Glyph][] = [["race", "flag"], ["items", "box"], ["trial", "clock"], ["cup", "cup"]];

function CarPicker({ game }: { game: Game }) {
  const { kart } = game.choice;
  const spec = KARTS[kart];
  const values = [spec.top / 51, spec.acceleration / 24, spec.agility / 1.16];
  return (
    <section className={ui.car} aria-label="选择赛车">
      <div className={ui.number}><i /> 0{kart + 1} <span>/ 03</span><small>{["均衡型", "操控型", "极速型"][kart]}</small></div>
      <div className={ui.model}>
        <h2>{spec.name} <b>{spec.model}</b></h2>
        <div className={ui.arrows}>
          <Tool icon="paint" label="赛车涂装" action={() => game.previewPaint(game.paint.preview === undefined ? game.paint.collection.active : undefined)} />
          <Tool icon="left" label="上一辆车" action={() => game.cycleKart(-1)} />
          <Tool icon="right" label="下一辆车" action={() => game.cycleKart(1)} />
        </div>
      </div>
      <div className={ui.stats}>
        {["极速", "加速", "操控"].map((name, i) => (
          <div key={name}><span>{name}</span><div><i style={{ width: values[i] * 100 + "%" }} /></div></div>
        ))}
      </div>
    </section>
  );
}

function TrackPicker({ game }: { game: Game }) {
  return (
    <div className={ui.courses} role="group" aria-label="选择赛道">
      {tracks.map((track, i) => {
        const { circuit } = track;
        const selected = game.choice.track === i;
        return (
          <button type="button" className={ui.course} key={circuit.id} onClick={() => game.select({ track: i })} aria-pressed={selected}
            style={{ "--track": `url(/games/kart/${circuit.id}.jpg)` } as CSSProperties}>
            <div className={ui.courseText}>
              <small>0{i + 1} &nbsp; / &nbsp; {circuit.title}</small>
              <strong>{circuit.name}</strong>
              <span>{(track.length / 1000).toFixed(2)} KM <i /> {LAPS} 圈</span>
            </div>
            <svg viewBox="0 0 200 200" fill="none" className={ui.outline} aria-hidden>
              <polygon points={track.outline.points} stroke="currentColor" strokeWidth="9" strokeLinejoin="round" />
              <circle cx={track.outline.x} cy={track.outline.z} r="11" fill="currentColor" />
            </svg>
            {selected && <div className={ui.check}><Icon name="check" size={16} /></div>}
          </button>
        );
      })}
    </div>
  );
}

export function Garage({ game }: { game: Game }) {
  const { choice, record } = game;
  const trial = choice.mode === "trial";
  const cup = choice.mode === "cup";
  return (
    <div className={ui.garage}>
      <header className={ui.header}>
        <h1 className={ui.logo} aria-label="VOLT KART 弧光飞驰">
          <svg viewBox="0 0 58 46" fill="currentColor" aria-hidden>
            <path d="M1 4h13l7 17-7 10L1 4Zm17 0h12l-6 11ZM38 4h18L24 44h-9l16-23h-6Z" />
          </svg>
          <span>VOLT<b>KART</b></span>
        </h1>
        <Tools game={game} />
      </header>
      <div className={ui.rotate} onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) game.spin(e.movementX); }}>
        <span><Icon name="rotate" size={17} /> 拖动旋转</span>
      </div>
      <CarPicker game={game} />
      {game.paint.preview !== undefined ? <PaintShop game={game} selected={game.paint.preview} /> :
      <section className={ui.choose} aria-label="赛事设置">
        <div className={ui.modes}>
          {modes.map(([mode, icon]) => (
            <button type="button" key={mode} aria-pressed={mode === choice.mode} onClick={() => game.select({ mode })}>
              <Icon name={icon} size={17} />{MODES[mode]}
            </button>
          ))}
        </div>
        <div className={ui.subhead}>
          <h2><i className={styles.slash} />{cup ? "首站赛道" : "选择赛道"}</h2>
          {trial ? <span>个人最佳影子车</span> : (
            <button type="button" onClick={() => game.select({ level: (choice.level + 1) % LEVELS.length })} title="切换对手难度">
              {cup ? "三站积分" : choice.mode === "items" ? "8 车对战" : "8 车竞速"} <b>{LEVELS[choice.level]}</b><Icon name="right" size={15} />
            </button>
          )}
        </div>
        <TrackPicker game={game} />
        <div className={ui.record}>
          <span><Icon name="clock" size={15} />最佳单圈</span>
          <b>{formatTime(record?.lap ?? Infinity)}</b>
          {trial && <span>金牌 {formatTime(game.track.circuit.medals[0])}</span>}
        </div>
        <Primary label={cup ? "开启大奖赛" : "开始比赛"} action={game.firstRace} />
      </section>}
      <div className={ui.tips}>
        {game.touch ? <span>触屏自动油门 · 横屏游玩视野更宽</span> : <>
          <span><kbd>W</kbd> 油门</span><span><kbd>A</kbd><kbd>D</kbd> 转向</span>
          <span><kbd>Shift</kbd> 漂移</span><span><kbd>X</kbd> 氮气</span>
          {choice.mode === "items" ? <span><kbd>Q</kbd> 道具</span> : <span><kbd>Enter</kbd> 出发</span>}
        </>}
      </div>
    </div>
  );
}
