import { useEffect, useRef, type ReactNode } from "react";
import type { Game, RaceSummary } from "@/hooks/kart/useKart";
import { CIRCUITS } from "@/lib/kart/circuits";
import { DRIVERS, formatTime, KARTS, LEVELS, POINTS } from "@/lib/kart/grid";
import { keyHint, type KeyBindings } from "@/lib/kart/keyboard";
import { Primary, Tool, Tools } from "./Controls";
import { DrivingSettings } from "./DrivingSettings";
import { Icon } from "./Icon";
import ui from "./dialogs.module.css";

export function Dialog({ children, label, finish }: { children: ReactNode; label: string; finish?: boolean }) {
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

const guide = (bindings: KeyBindings) => [
  [keyHint(bindings, "gas", true), "油门", "倒计时最后 0.45 秒按下，获得起步加速。", "自动", "倒计时最后 0.45 秒，氮气键亮起时点一下，弹射起步。"],
  [`${keyHint(bindings, "left")} / ${keyHint(bindings, "right")}`, "转向", `${keyHint(bindings, "left", true)} 左转，${keyHint(bindings, "right", true)} 右转，松开自动回正。漂移靠近护栏时会辅助收住侧滑，急弯仍需提前转向。`, "左右滑", "按住方向键滑到另一侧就能反打，松手或滑到中间回正。漂移靠近护栏时会辅助收住侧滑。"],
  [keyHint(bindings, "brake", true), "刹车", "持续按住可倒车。擦墙会轻微减速，重撞才会中断喷射。", "按住"],
  [keyHint(bindings, "drift", true), "漂移", "转向时按住漂移键，松方向可放宽路线，反打可收住车尾。集气条亮黄后松开漂移键小喷，漂到粉色可触发强力小喷。", "按住", "转向时按住漂移键，外圈集满黄色后松开小喷。继续漂到粉色满圈，松开可触发强力小喷。"],
  [keyHint(bindings, "mini", true), "出弯连招", "松漂后 0.6 秒内按小喷键，或回正再点漂移触发双喷。可先开氮气再接第二喷。腾空和落地时各有一次小喷。", "滑动", "漂移满黄圈，直接滑到小喷键触发双喷。也可先滑到氮气，再滑到小喷叠加加速。腾空和落地时各可点一次小喷。"],
  [keyHint(bindings, "boost", true), "氮气", "漂移、跟车和吃能量环都能集气。满一格按氮气键，最多存两格。喷射结束前 0.2 秒可提前按键接下一瓶。", "点按", "漂移、跟车和吃能量环都能集气，最多存两格。氮气键亮起时点按，喷射结束前 0.2 秒可接下一瓶。"],
  [keyHint(bindings, "drift", true), "空中特技", "驶上粉色斜坡外侧自动滚转，橙色跳台带你飞越断桥。普通起跳或飞越断桥时，腾空后轻点漂移键前翻，完成特技可获得落地喷射。", "点漂移"],
  [keyHint(bindings, "item", true), "道具赛", "穿过闪电方块拾取道具，按键或点道具栏释放。护盾抵挡攻击，脉冲震退对手。追踪弹锁定前车，拾取 2.8 秒后没有目标会转为超频加速。", "点道具"],
  ["岔路", "赛道近道", "绿色可通行，沿箭头一侧切入。橙色需达到标注时速或等到第 2 圈。入口前 84 米内达速就能锁定通行，未开放时沿主路走。"],
  ["飞跃", "穿环与落点", "从标记跳台起跳，穿环获得 35% 氮气，落在靶区触发强力喷射。两项奖励可叠加，第二圈靶区换边。"],
  ["路面", "特殊路段", "青色箭头指示有利路线，黄黑警示线标出易滑或减速区。留意赛道提示，第二圈部分路段会换边。"],
  ["路障", "击破与避让", "撞碎青色标记获得 18% 氮气。第二圈的红色障碍会横移，绕开或开氮气冲碎，直接撞上会减速。"],
  [`${keyHint(bindings, "camera")} / ${keyHint(bindings, "rear")}`, "镜头", `按 ${keyHint(bindings, "camera", true)} 循环切换追车、近景、远景、低机位和车头视角，按住 ${keyHint(bindings, "rear", true)} 回头看。`, "相机", "点右上角相机，循环切换追车、近景、远景、低机位和车头视角。"],
  [`${keyHint(bindings, "reset")} / P`, "复位与暂停", `按 ${keyHint(bindings, "reset", true)} 回到当前路段中央。P 或 Esc 暂停，M 全部静音，N 下一首，F 全屏。`, "右上角", "点回转箭头回到赛道中央，暂停后可以调节按键大小，点音符切歌或单独开关音乐、音效。"],
  ["宠物", "飞行跟随", "在车库点「宠物」预览，选好后点「带它出发」。选「不携带」可让它留在车库。车头视角和回头看时会暂时隐藏。"],
  ["手柄", "标准布局", "左摇杆转向，RT 加速，LT 刹车。B 漂移，X 氮气，RB 小喷，Y 释放道具，LB 回头看。"],
];

export function Guide({ game }: { game: Game }) {
  return (
    <Dialog label="游戏设置">
      <div className={ui.row}><h2>游戏设置</h2><Tool icon="close" label="关闭设置" action={() => game.setGuide(false)} /></div>
      <p>{game.touch ? "触屏自动加速。渐进模式下，往中间滑可微调方向，滑到另一侧反打。也可切换横向摇杆。漂移满黄圈后松开小喷，回正再点漂移或滑到小喷键可双喷。" : `车库用左右键选车、上下键换赛道，1–${KARTS.length} 直选 SSS，X 试喷。自定义键位仅在比赛中生效。`}</p>
      <DrivingSettings settings={game.settings} touch={game.touch} />
      <p>{game.touch ? "「极致」在比赛中会根据帧率微调分辨率，保留高精度阴影和远景细节。" : "「极致」提升分辨率、阴影和远景细节。发热或掉帧时可暂停切换「自动」。"}</p>
      <h3>操作指南</h3>
      <div className={ui.instructions} data-touch={game.touch}>
        {guide(game.settings.bindings).map(([key, action, tip, gesture = key, touchTip = tip]) => (
          <div key={action}><kbd>{game.touch ? gesture : key}</kbd><div><b>{action}</b><p>{game.touch ? touchTip : tip}</p></div></div>
        ))}
      </div>
      <p>计时赛以最快单圈评定奖牌，影子车重放本机最快两圈。大奖赛按 {CIRCUITS.length} 站总积分排名，同分时本站名次靠前者优先。</p>
    </Dialog>
  );
}

export function PauseMenu({ game }: { game: Game }) {
  return (
    <Dialog label="比赛暂停">
      <div className={ui.pause} data-touch={game.touch}>
        <div className={ui.row}>
          <small>{game.room.open ? "ONLINE" : "PAUSED"}</small><Tools game={game} />
        </div>
        <h2>{game.room.open ? "联机比赛仍在进行" : "比赛暂停"}</h2>
        <p>{game.track.circuit.name}　/　{KARTS[game.choice.kart].name}　/　{game.choice.mode === "trial" ? "计时赛" : LEVELS[game.choice.level]}</p>
        <DrivingSettings settings={game.settings} touch={game.touch} />
        <Primary label="继续比赛" action={() => game.pause(false)} />
        {!game.room.open && <button type="button" className={ui.secondary} onClick={() => game.start()}><Icon name="reset" />重新开始本站</button>}
        <button type="button" className={ui.secondary} onClick={game.quitRace}><Icon name="back" />{game.room.open ? "退出房间" : "返回车库"}</button>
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
          <small>{cup ? `大奖赛　${game.round + 1} / ${CIRCUITS.length}` : trial ? "TIME TRIAL" : "FINISH"}　/　{game.track.circuit.name}</small>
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
        {!result.saved && <p>本机存储不可用，本场新增纪录可能未保存。</p>}
        <div className={ui.buttons}>
          {(!cup || game.more) && <button className={ui.secondary} type="button" onClick={game.garage}>返回车库</button>}
          <Primary label={cup ? game.more ? "下一站" : "返回车库" : "再来一场"} action={game.advance} />
        </div>
      </div>
    </Dialog>
  );
}
