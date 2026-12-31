import { useGarageFrame } from "@/hooks/kart/useGarageFrame";
import { useModelOrbit } from "@/hooks/kart/useModelOrbit";
import type { Game } from "@/hooks/kart/useKart";
import { CIRCUITS } from "@/lib/kart/circuits";
import { courseThemes, surfaces } from "@/lib/kart/courseThemes";
import { REGIONS, REGION_SIZE, trackAt } from "@/lib/kart/tracks";
import { formatTime, KARTS, LAPS, LEVELS, MODES, type Mode } from "@/lib/kart/grid";
import { keyHint } from "@/lib/kart/keyboard";
import { Icon, type Glyph } from "./Icon";
import { Primary, Tool, Tools } from "./Controls";
import { Gallery } from "./Gallery";
import { PaintShop } from "./PaintShop";
import { PetButton, PetPicker, PetTitle } from "./PetPicker";
import { RacerPicker } from "./RacerPicker";
import { SeriesPicker } from "./SeriesPicker";
import ui from "./garage.module.css";

const modes: [Mode, Glyph][] = [["race", "flag"], ["items", "box"], ["trial", "clock"], ["cup", "cup"]];
const stats = [
  ["极速", "top"], ["加速", "acceleration"], ["操控", "agility"], ["氮气", "nitro"],
] as const;
const limits = stats.map(([, key]) => Math.max(...KARTS.map(car => car[key])));

function CarPicker({ game }: { game: Game }) {
  const { kart } = game.choice;
  const spec = KARTS[kart];
  return (
    <>
      <div className={ui.number}>
        <strong>SSS</strong> {spec.ports.length} 喷口 <span>{spec.equipment}</span>
        <small>{spec.style}</small>
      </div>
      <div className={ui.model}>
        <h2>{spec.name} <b>{spec.model}</b><em>SSS · {spec.ports.length}喷</em></h2>
        <div className={ui.arrows}>
          <Tool icon="paint" label="赛车涂装" action={() => game.previewPaint(game.paint.preview === undefined ? game.paint.active : undefined)} />
          <Tool icon="left" label="上一辆车" action={() => game.cycleKart(-1)} />
          <Tool icon="right" label="下一辆车" action={() => game.cycleKart(1)} />
        </div>
      </div>
      <div className={ui.stats}>
        {stats.map(([name, key], i) => (
          <div key={name}><span>{name}</span><div><i style={{ width: spec[key] / limits[i] * 100 + "%" }} /></div></div>
        ))}
      </div>
    </>
  );
}

function TrackPicker({ game }: { game: Game }) {
  return (
    <div className={ui.courses} role="group" aria-label="选择赛道">
      {CIRCUITS.map((circuit, i) => {
        if (Math.floor(i / REGION_SIZE) !== Math.floor(game.choice.track / REGION_SIZE)) return null;
        const track = trackAt(i);
        const surface = surfaces[courseThemes[circuit.id].kind];
        const selected = game.choice.track === i;
        return (
          <button type="button" className={ui.course} key={circuit.id} onClick={() => game.select({ track: i })} aria-pressed={selected}
            title={`${surface.name} · ${surface.tip}`}>
            <i className={ui.cover} style={{ backgroundImage: `url(/games/kart/${circuit.id}.jpg)` }} />
            <div className={ui.courseText}>
              <small>{String(i + 1).padStart(2, "0")} &nbsp; / &nbsp; {circuit.title}</small>
              <strong>{circuit.name}</strong>
              {selected && game.loadingTrack ? <span role="status">正在准备赛道…</span> :
              <span>{(track.length / 1000).toFixed(2)} KM <i /> {track.circuit.cut ? "↕ " + track.relief + "m" : LAPS + " 圈"}</span>}
            </div>
            <svg viewBox="0 0 200 200" fill="none" className={ui.outline} aria-hidden>
              <polygon points={track.outline.points} stroke="currentColor" strokeWidth="6" strokeLinejoin="round" />
              {track.outline.cuts.map((points, i) => {
                const cut = track.cuts[i];
                return !cut.speed && !cut.secondLap && <polyline key={cut.name} points={points} stroke="#4bffc4" strokeWidth={7} />;
              })}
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
  const orbit = useModelOrbit(game.orbit);
  const { gallery, controls, drivers } = useGarageFrame(!game.detail, game.frameGarage);
  const { choice, record } = game;
  const { bindings } = game.settings;
  const companion = game.pet.preview;
  if (game.detail) return <Gallery game={game} />;
  const trial = choice.mode === "trial";
  const cup = choice.mode === "cup";
  const play = <Primary label={cup ? "开启大奖赛" : game.room.invite ? "单人比赛" : "开始比赛"} action={game.firstRace} />;
  return (
    <div className={ui.garage} data-firing={game.firing}>
      <header className={ui.header}>
        <h1 className={ui.logo} aria-label="VOLT KART 弧光飞驰">
          <svg viewBox="0 0 58 46" fill="currentColor" aria-hidden>
            <path d="M1 4h13l7 17-7 10L1 4Zm17 0h12l-6 11ZM38 4h18L24 44h-9l16-23h-6Z" />
          </svg>
          <span>VOLT<b>KART</b></span>
        </h1>
        {companion === undefined && <SeriesPicker game={game} />}
        <Tools game={game} />
      </header>
      <div className={ui.rotate} {...orbit}>
        <span><Icon name="rotate" size={17} /> 拖动旋转</span>
      </div>
      <div ref={gallery} className={ui.gallery}>
        <PetButton game={game} />
        {companion === undefined && <button type="button" onClick={() => game.inspect("body")}>
          <Icon name="camera" size={18} />赏车
        </button>}
      </div>
      <RacerPicker ref={drivers} racer={choice.racer} choose={racer => game.select({ racer })} hidden={companion !== undefined} />
      <section className={ui.car} ref={controls} aria-label={companion === undefined ? "选择赛车" : "宠物预览"}>
        {companion === undefined ? <CarPicker game={game} /> : <PetTitle game={game} id={companion} />}
      </section>
      {companion !== undefined ? <PetPicker game={game} selected={companion} /> : game.paint.preview !== undefined ? <PaintShop game={game} selected={game.paint.preview} /> :
      <section className={ui.choose} aria-label="赛事设置">
        <div className={ui.modes}>
          {modes.map(([mode, icon]) => (
            <button type="button" key={mode} aria-pressed={mode === choice.mode} onClick={() => game.select({ mode })}>
              <Icon name={icon} size={17} />{MODES[mode]}
            </button>
          ))}
        </div>
        <div className={ui.subhead}>
          <div className={ui.regions} role="group" aria-label={cup ? "首站赛道" : "赛道组"}>
            {REGIONS.map((name, i) => <button type="button" key={name} aria-pressed={Math.floor(choice.track / REGION_SIZE) === i}
              onClick={() => game.select({ track: i * REGION_SIZE + choice.track % REGION_SIZE })}>{name}</button>)}
          </div>
          {trial ? <span>影子车</span> : (
            <button type="button" onClick={() => game.select({ level: (choice.level + 1) % LEVELS.length })} title="切换对手难度">
              <span>{cup ? CIRCUITS.length + " 站" : "8 车"}</span><b>{LEVELS[choice.level]}</b><Icon name="right" size={15} />
            </button>
          )}
        </div>
        <TrackPicker game={game} />
        <div className={ui.record}>
          <span><Icon name="clock" size={15} />最佳单圈</span>
          <b>{formatTime(record?.lap ?? Infinity)}</b>
          {trial && <span>金牌 {formatTime(game.track.circuit.medals[0])}</span>}
        </div>
        {game.room.invite ? <div className={ui.invite}>
          <button type="button" onClick={game.room.show}>联机房间</button>
          {play}
        </div> : play}
      </section>}
      <div className={ui.tips}>
        {companion !== undefined ? <span>拖动旋转宠物 · 仅外观，不影响赛车性能</span> :
        game.touch ? <span>触屏自动油门 · 横屏游玩视野更宽</span> : <>
          <span><kbd>{keyHint(bindings, "gas")}</kbd> 油门</span>
          <span><kbd>{keyHint(bindings, "left")}</kbd><kbd>{keyHint(bindings, "right")}</kbd> 转向</span>
          <span><kbd>{keyHint(bindings, "drift")}</kbd> 漂移</span>
          <span><kbd>{keyHint(bindings, "boost")}</kbd> 氮气</span>
          {choice.mode === "items" ? <span><kbd>{keyHint(bindings, "item")}</kbd> 道具</span> : <span><kbd>Enter</kbd> 出发</span>}
        </>}
      </div>
    </div>
  );
}
