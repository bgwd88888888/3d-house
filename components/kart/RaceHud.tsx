import type { Game } from "@/hooks/kart/useKart";
import { formatTime, LAPS } from "@/lib/kart/grid";
import { keyHint } from "@/lib/kart/keyboard";
import { buttonSizes } from "@/lib/kart/settings";
import { clamp } from "@/lib/kart/track";
import type { Telemetry } from "@/lib/kart/telemetry";
import { Tool } from "./Controls";
import { Icon } from "./Icon";
import { ItemSlot } from "./ItemSlot";
import ui from "./hud.module.css";
import { TouchControls } from "./TouchControls";
import { TurnIndicator } from "./TurnIndicator";

function Gauge({ stats }: { stats: Telemetry }) {
  const progress = Math.min(stats.speed / 250, 1);
  return (
    <div className={ui.gauge} data-boost={!!stats.turbo}>
      <svg viewBox="0 0 200 156" fill="none" aria-hidden>
        <path d="M29 143a87 87 0 1 1 142 0" stroke="#0c1325a3" strokeWidth="14" />
        <path d="M29 143a87 87 0 1 1 142 0" stroke="currentColor" strokeWidth="9" pathLength="1" strokeDasharray={`${progress} 1`} />
        {Array.from({ length: 31 }, (_, i) => <path key={i} transform={`rotate(${(i - 15) * 8.7} 100 93)`} d={i % 5 === 0 ? "M100 18v11" : "M100 18v5"} stroke="white" strokeWidth={i % 5 === 0 ? 2.6 : 1.3} />)}
      </svg>
      <div><strong>{stats.speed}</strong><span>{stats.reverse ? "R" : "KM/H"}</span></div>
    </div>
  );
}

function Standings({ stats }: { stats: Telemetry }) {
  const start = Math.max(0, Math.min(stats.order.length - 4, stats.position - 3));
  return (
    <div className={ui.rank}>
      <div><strong>{stats.position}</strong><span> / {stats.order.length}</span></div>
      <ol>
        {stats.order.slice(start, start + 4).map((car, i) => (
          <li key={car.id} data-you={car.self}>
            <b>{start + i + 1}</b><i style={{ background: car.color }} />
            <span>{car.name}</span>
            {!car.self && <small>{car.finish ? "终点" : (car.gap > 0 ? "+" : "") + Math.round(car.gap) + "m"}</small>}
          </li>
        ))}
      </ol>
    </div>
  );
}

function MiniMap({ game, stats }: { game: Game; stats: Telemetry }) {
  const map = game.track.outline;
  const player = stats.order[stats.position - 1];
  return (
    <svg viewBox="0 0 200 222" fill="none" strokeLinejoin="round" className={ui.map} aria-label="实时路线">
      <polygon points={map.points} stroke="#0c1229bd" strokeWidth={10} />
      <polygon points={map.points} stroke="#f5faffee" strokeWidth={4} />
      {!stats.shortcut && <polygon points={map.points} stroke="var(--acid)" strokeWidth={6} strokeLinecap="round"
        pathLength={1000} strokeDasharray="48 952" strokeDashoffset={-1000 * stats.progress * LAPS} />}
      {map.cuts.map((points, i) => {
        const cut = game.track.cuts[i];
        const active = stats.branch === cut.name;
        const approach = stats.fork?.name === cut.name;
        if (!active && !approach && (cut.speed || cut.secondLap && stats.lap === 1)) return null;
        return <polyline key={cut.name} points={points} stroke={approach && !stats.fork?.open ? "#ffac58" : "#40ffc2"} strokeWidth={active ? 7 : 4} />;
      })}
      <text x="100" y="214" textAnchor="middle" className={ui.altitude} fill={stats.shortcut ? "#40ffc2" : "white"}>
        {stats.branch ?? stats.elevation + "m"}　{stats.grade > 0 && "+"}{stats.grade}%
      </text>
      <path d={`M${map.x - 8} ${map.z}h16`} stroke="#11162b" strokeWidth="4" />
      {stats.ghost && <circle cx={stats.ghost.x} cy={stats.ghost.y} r="6.5" fill="#0f1c32" stroke="#61faff" strokeWidth="3" />}
      {stats.order.filter(c => !c.self).map(c => <circle key={c.id} cx={c.x} cy={c.y} r="5.4" fill={c.color} stroke="#141733" strokeWidth={2} />)}
      <path transform={`translate(${player.x} ${player.y}) rotate(${stats.heading * 180 / Math.PI})`} d="M0-12 9 10 0 6-9 10Z" stroke="#10142a" fill="var(--acid)" strokeWidth={2} />
    </svg>
  );
}

function Nitro({ game, stats }: { game: Game; stats: Telemetry }) {
  const { touch, settings } = game;
  const miniKey = keyHint(settings.bindings, "mini");
  return (
    <div className={ui.nitro} data-ready={stats.nitro >= 1}>
      {stats.drift > 0 ? <div className={ui.drift} data-charged={stats.drift === 1} data-full={stats.extra === 1}>
        <div><i style={{ width: stats.drift * 100 + "%" }} /><i style={{ width: stats.extra * 100 + "%" }} /></div>
        {stats.extra === 1 ? "松开 · 强力小喷" : stats.drift === 1 ? "松开漂移 · 小喷" : "漂移集气"}
      </div> : stats.doubleWindow > 0 ? <div className={ui.drift} data-charged>
        <div><i style={{ width: stats.doubleWindow * 100 + "%" }} /></div>
        回正再按漂移 · {touch ? "滑动双喷" : `${miniKey} 双喷`}
      </div> : !touch && stats.miniReady ? <div className={ui.drift} data-charged>按 {miniKey} · {stats.miniReady}</div> : stats.boostLeft > 0 && <span className={ui.boostTime} data-chain={stats.canChain}>
        {stats.queued ? "已接续" : stats.canChain ? "可接氮气" : `喷射 ${(Math.ceil(stats.boostLeft * 10) / 10).toFixed(1)}s`}
      </span>}
      <div className={ui.tanks}>
        <Icon name="bolt" size={25} />
        {[0, 1].map(i => <div key={i} data-full={stats.nitro >= i + 1}><i style={{ width: clamp(stats.nitro - i, 0, 1) * 100 + "%" }} /></div>)}
        {!touch && <kbd>{keyHint(settings.bindings, "boost")}</kbd>}
      </div>
    </div>
  );
}

export function RaceHud({ game, stats }: { game: Game; stats: Telemetry }) {
  const trial = game.choice.mode === "trial";
  const { countdown, time, turn } = stats;
  return (
    <div className={ui.hud} data-touch={game.touch} data-boost={!!stats.turbo} data-double={stats.doubleBoost} data-hit={stats.damage}
      data-keys={game.touch ? buttonSizes[game.settings.values.buttons].size : undefined}>
      {trial ? <div className={ui.trial}>
        <b>计时赛</b>
        <span>最佳单圈　{formatTime(Math.min(stats.bestLap, game.record?.lap ?? Infinity))}</span>
        {stats.delta != null && <span className={ui.delta} data-sign={Math.sign(stats.delta)}><span>影子车　</span>{stats.delta > 0 ? "+" : ""}{stats.delta.toFixed(2)}s</span>}
      </div> : <Standings stats={stats} />}
      <div className={ui.timer}>
        <span>LAP <b>{stats.lap}</b> / {LAPS}</span>
        <strong>{formatTime(Math.max(0, time))}</strong>
        <div><i style={{ width: stats.progress * 100 + "%" }} /></div>
        <small>本圈　{formatTime(Math.max(0, stats.lapTime))}</small>
      </div>
      <div className={ui.actions}>
        {game.touch && <Tool icon="reset" label="复位" action={game.reset} />}
        <Tool icon="camera" label={game.touch ? "切换镜头" : `切换镜头 (${keyHint(game.settings.bindings, "camera")})`} action={game.changeCamera} />
        <Tool icon="pause" label={game.room.open ? "联机菜单 (Esc)" : "暂停 (Esc)"} action={() => game.pause(true)} />
      </div>
      {countdown && <div key={countdown} className={ui.countdown} data-online={game.room.open}>
        <strong>{countdown}</strong>
        {time < 0 && <span data-launch={time >= -0.45}>{game.touch
          ? time < -0.45 ? "自动油门 · 最后 0.45 秒点氮气弹射" : "现在点氮气！"
          : time < -0.45 ? "最后 0.45 秒按下油门可弹射起步" : "现在加速！"}</span>}
      </div>}
      {stats.fork ? <div className={ui.fork} data-locked={!stats.fork.open}>
        {stats.fork.side < 0 && <Icon name="left" />}
        <span>{stats.fork.name}　{stats.fork.entry} m
          {stats.fork.requirement && <small>{stats.fork.open ? "已开放" : stats.fork.requirement}</small>}
        </span>
        {stats.fork.side > 0 && <Icon name="right" />}
      </div> : !countdown && !!turn && <TurnIndicator turn={turn} following={stats.following} />}
      <div className={ui.feedback}>
        {stats.message && <b key={stats.message}>{stats.message}</b>}
        {stats.sector > 0 && <small>S{stats.sector} ・ {formatTime(stats.split)}</small>}
      </div>
      <MiniMap game={game} stats={stats} />
      {stats.inventory && <ItemSlot game={game} inventory={stats.inventory} />}
      <Nitro game={game} stats={stats} />
      <Gauge stats={stats} />
      {game.touch && <TouchControls game={game} stats={stats} />}
    </div>
  );
}
