import { useEffect, useRef, type ReactNode } from "react";
import type { Game, RaceSummary } from "@/hooks/kart/useKart";
import { DRIVERS, formatTime, KARTS, LEVELS, POINTS } from "@/lib/kart/grid";
import { SCHEMES } from "@/lib/kart/paint";
import { Primary, Tool, Tools } from "./Controls";
import { Icon } from "./Icon";
import ui from "./dialogs.module.css";

function Dialog({ children, label, finish }: { children: ReactNode; label: string; finish?: boolean }) {
  const node = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = node.current!;
    element.showModal();
    element.querySelector<HTMLButtonElement>("[data-primary]")?.focus({ preventScroll: true });
    element.scrollTop = 0;
    return () => element.close();
  }, []);
  return <dialog className={ui.dialog} data-finish={finish} ref={node} aria-label={label} onCancel={event => event.preventDefault()}>{children}</dialog>;
}

const guide = [
  ["W ↑", "油门", "倒计时最后 0.45 秒按下，获得起步加速。"],
  ["A D", "转向", "方向键也可转向。松开方向回正，弯前轻点刹车。"],
  ["S ↓", "刹车", "持续按住可倒车。碰到护栏会失速并中断喷射。"],
  ["Shift", "漂移", "也可用空格。转向时按住，反打控制角度。集气条亮黄后松开小喷，继续漂到粉色可触发强力小喷。"],
  ["X", "氮气", "漂移、跟车和吃能量环都能集气。满一格按 X 或 Ctrl，最多存两格。喷射结束前 0.2 秒可提前按键接下一瓶。"],
  ["Space", "空中特技", "蓝色箭头加速，橙色跳台起飞。腾空后再按一次漂移键，落地时获得喷射。"],
  ["Q / Z", "道具赛", "穿过闪电方块拾取道具，按键或点道具栏释放。护盾抵挡攻击，脉冲震退对手。追踪弹锁定前车，拾取 2.8 秒后没有目标会转为超频加速。"],
  ["C / V", "镜头", "按 C 切换三档追车视角，按住 V 回头看。"],
  ["R / P", "复位与暂停", "R 回到当前路段中央。P 或 Esc 暂停，M 静音，F 全屏。"],
  ["手柄", "标准布局", "左摇杆转向，RT 加速，LT 刹车。B 漂移，X 氮气，Y 释放道具，LB 回头看。"],
];

export function Guide({ game }: { game: Game }) {
  return (
    <Dialog label="操作指南">
      <div className={ui.row}><h2>操作指南</h2><Tool icon="close" label="关闭指南" action={() => game.setGuide(false)} /></div>
      <p>{game.touch ? "触屏自动加速，倒计时最后 0.45 秒点氮气可弹射起步。支持多点触控。" : "方向键和 WASD 均可用。选车用左右键，切换赛道用上下键。"}</p>
      <div className={ui.instructions}>
        {guide.map(([key, action, tip]) => <div key={key}><kbd>{key}</kbd><div><b>{action}</b><p>{tip}</p></div></div>)}
      </div>
      <p>计时赛以最快单圈评定奖牌，影子车重放本机最快两圈。大奖赛按三站总积分排名，同分时本站名次靠前者优先。</p>
    </Dialog>
  );
}

export function PauseMenu({ game }: { game: Game }) {
  return (
    <Dialog label="比赛暂停">
      <div className={ui.pause}>
        <div className={ui.row}>
          <small>PAUSED</small><Tools game={game} />
        </div>
        <h2>比赛暂停</h2>
        <p>{game.track.circuit.name}　/　{KARTS[game.choice.kart].name}　/　{game.choice.mode === "trial" ? "计时赛" : LEVELS[game.choice.level]}</p>
        <Primary label="继续比赛" action={() => game.pause(false)} />
        <button type="button" className={ui.secondary} onClick={() => game.start()}><Icon name="reset" />重新开始本站</button>
        <button type="button" className={ui.secondary} onClick={game.garage}><Icon name="back" />返回车库</button>
      </div>
    </Dialog>
  );
}

export function Results({ game, result }: { game: Game; result: RaceSummary }) {
  const cup = game.choice.mode === "cup";
  const trial = game.choice.mode === "trial";
  const title = trial ? ["金牌", "银牌", "铜牌"][result.medal] || "计时完成" :
    cup && !game.more ? `总排名 第 ${result.overall} 名` : `${cup ? "本站" : ""}第 ${result.place} 名`;
  return (
    <Dialog label="比赛结算" finish>
      <div className={ui.finish}>
        <div className={ui.row}>
          <small>{cup ? `大奖赛　${game.round + 1} / 3` : trial ? "TIME TRIAL" : "FINISH"}　/　{game.track.circuit.name}</small>
          {result.saved && (result.faster || result.fasterLap) && <em>{result.faster ? "个人最佳" : "单圈最佳"}</em>}
        </div>
        <div className={ui.row}>
          <h2>{title}</h2>
          <div className={ui.time}><span>完赛时间</span><strong>{formatTime(result.time)}</strong></div>
        </div>
        <p className={ui.metrics}>
          {cup && <b>{game.more ? `总排名第 ${result.overall}` : `本站第 ${result.place}`}　·　{result.points[0]} 分</b>}
          <span>最快单圈 {formatTime(result.bestLap)}</span>
          <span>极速 {result.peak} km/h</span>
          <span>小喷 {result.drifts} 次</span>
          <span>氮气 {result.boosts} 次</span>
          {result.strikes !== undefined && <span>命中 {result.strikes} 次</span>}
        </p>
        {trial ? <div className={ui.trial}>
          {result.laps.map((t, i) => <div className={ui.row} key={i}><b>LAP 0{i + 1}</b><span>{formatTime(t)}</span></div>)}
          <p>{game.track.circuit.medals.map((s, i) => ["金牌", "银牌", "铜牌"][i] + " " + formatTime(s)).join("　 ")}</p>
        </div> : <ol className={ui.order}>
          {result.rows.map((car, i) => (
            <li key={car.id} data-you={!car.id}>
              <b>{i + 1}</b><i style={{ background: car.paint }} /><strong>{DRIVERS[car.id].name}</strong>
              {cup ? <><span>本站第 {car.rank}　+{POINTS[car.rank - 1]}</span><b>{car.points} 分</b></> :
                <span>{car.finish ? formatTime(car.finish) : `距终点 ${car.remaining} m`}</span>}
            </li>
          ))}
        </ol>}
        {game.paint.reward !== undefined && <div className={ui.reward}><Icon name="paint" /> 解锁涂装 · {SCHEMES[game.paint.reward].name}</div>}
        {(!result.saved || !game.paint.saved) && <p>本机存储不可用，本场新增纪录或奖励可能未保存。</p>}
        <div className={ui.buttons}>
          {(!cup || game.more) && <button className={ui.secondary} type="button" onClick={game.garage}>返回车库</button>}
          <Primary label={cup ? game.more ? "下一站" : "返回车库" : "再来一场"} action={game.advance} />
        </div>
      </div>
    </Dialog>
  );
}
