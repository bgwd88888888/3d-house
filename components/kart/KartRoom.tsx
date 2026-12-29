import { lazy, Suspense, type ReactNode } from "react";
import type { Game } from "@/hooks/kart/useKart";
import { CIRCUITS } from "@/lib/kart/circuits";
import { DRIVERS, formatTime, KARTS, LAPS, LEVELS } from "@/lib/kart/grid";
import { keyHint } from "@/lib/kart/keyboard";
import { canStart, type Lobby } from "@/lib/kart/online/protocol";
import { colorsFor } from "@/lib/kart/paint";
import { NO_PET, PETS } from "@/lib/kart/pets";
import { RACERS } from "@/lib/kart/racers";
import { Primary } from "./Controls";
import { Latency } from "./Latency";
import { Dialog } from "./RaceDialogs";
import dialog from "./dialogs.module.css";
import ui from "./room.module.css";

const RoomCode = lazy(() => import("./RoomCode"));

function RoomActions({ room, children }: { room: Game["room"]; children: ReactNode }) {
  return (
    <>
      {room.error && <p role="alert">{room.error}</p>}
      <div className={ui.actions}>
        {children}
        <button type="button" className={dialog.secondary} onClick={room.leave}>{room.lobby ? "退出房间" : "返回单人车库"}</button>
      </div>
    </>
  );
}

function JoinRoom({ game }: { game: Game }) {
  const { room, choice } = game;
  const { bindings } = game.settings;
  const submit = () => room.join(choice.kart, choice.racer, game.paint.active, game.pet.active);
  return (
    <>
      <div className={ui.intro}>
        <h2>加入好友竞速</h2>
        <p>2–{DRIVERS.length} 人 · 每场 {LAPS} 圈 · 空位由 AI 补齐</p>
      </div>
      <div className={ui.driver}>
        <label className={ui.field}>昵称
          <input value={room.name} onChange={e => room.setName(e.target.value)} disabled={room.connecting}
            maxLength={10} placeholder="输入你的车手名" autoComplete="nickname"
            onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) submit(); }} />
        </label>
        <label className={ui.field}>赛车
          <select value={choice.kart} onChange={e => game.select({ kart: Number(e.target.value) })} disabled={room.connecting}>
            {KARTS.map((kart, i) => <option key={i} value={i}>{kart.name}</option>)}
          </select>
        </label>
        <label className={ui.field}>角色
          <select value={choice.racer} onChange={e => game.select({ racer: Number(e.target.value) })} disabled={room.connecting}>
            {RACERS.map((racer, i) => <option key={i} value={i}>{racer.name}</option>)}
          </select>
        </label>
        <label className={ui.field}>宠物
          <select value={game.pet.active} onChange={e => game.pet.equip(Number(e.target.value))} disabled={room.connecting}>
            {PETS.map((pet, i) => <option key={pet.id} value={i}>{pet.name}</option>)}
            <option value={NO_PET}>不携带</option>
          </select>
        </label>
      </div>
      <p>{game.touch ? "触屏自动油门，建议横屏游玩。" : <>
        {keyHint(bindings, "gas")} 加速 · {keyHint(bindings, "left")} / {keyHint(bindings, "right")} 转向 · {keyHint(bindings, "drift")} 漂移 · {keyHint(bindings, "boost")} 氮气
      </>}</p>
      <RoomActions room={room}>
        <Primary label={room.connecting ? "正在连接…" : "加入房间"} action={submit} disabled={room.connecting || !room.name.trim()} />
      </RoomActions>
    </>
  );
}

function WaitingRoom({ room, lobby }: { room: Game["room"]; lobby: Lobby }) {
  const { slot, members, results, track, level } = lobby;
  const host = slot === 0;
  const ready = members[slot].ready;
  return (
    <>
      {results && <>
        <h2>比赛排名</h2>
        <ol className={dialog.order}>
          {results.map((row, i) => (
            <li key={i} data-you={!row.ai && row.name === members[slot].name}>
              <b>{i + 1}</b><i style={{ background: row.paint }} /><strong>{row.name}{row.ai && " · AI"}</strong>
              <span>{row.finish ? formatTime(row.finish) : "剩余 " + row.remaining + " m"}</span>
            </li>
          ))}
        </ol>
      </>}
      <div className={dialog.row}>
        <h2>{results ? "下一场" : "好友竞速"}</h2>
        <b>{members.length} / {DRIVERS.length} 车手</b>
      </div>
      <div className={ui.fields}>
        <label className={ui.field}>赛道 · {LAPS} 圈
          <select value={track} disabled={!host} onChange={e => room.send({ type: "course", course: { track: Number(e.target.value), level } })}>
            {CIRCUITS.map((circuit, i) => <option key={circuit.id} value={i}>{circuit.name}</option>)}
          </select>
        </label>
        <label className={ui.field}>AI 难度
          <select value={level} disabled={!host} onChange={e => room.send({ type: "course", course: { level: Number(e.target.value), track } })}>
            {LEVELS.map((label, i) => <option key={label} value={i}>{label}</option>)}
          </select>
        </label>
      </div>
      <ul className={ui.roster}>
        {members.map((member, i) => (
          <li key={member.name}>
            <i style={{ background: colorsFor(member.kart, member.scheme).paint }} />
            <div><strong>{member.name}{i === slot && " (你)"}</strong>
              <p>{KARTS[member.kart].name} · {PETS[member.pet ?? NO_PET]?.name ?? "无宠物"}</p>
            </div>
            <aside>
              <b data-ready={!i || member.ready}>{!i ? "房主" : member.ready ? "已准备" : "等待中"}</b>
              <Latency ms={room.latency[i]} />
            </aside>
          </li>
        ))}
      </ul>
      <p role="status">{lobby.notice || (members.length === 1 ? (room.invite?.lan ? "同一 Wi-Fi 下扫码或打开邀请链接，至少两人开赛。" : "复制链接邀请同事，至少两人可以开赛。") :
        "全员准备后由房主发车。首位真人冲线后，其他人还有 45 秒。")}</p>
      <RoomActions room={room}>
        {host ? <Primary label={results ? "再来一场" : "开始比赛"} disabled={!canStart(members)} action={() => room.send({ type: "start" })} /> :
          <Primary label={ready ? "取消准备" : "准备"} action={() => room.send({ type: "ready", ready: !ready })} />}
      </RoomActions>
    </>
  );
}

export function KartRoom({ game }: { game: Game }) {
  const { room } = game;
  return (
    <Dialog label="联机房间">
      <div className={ui.room}>
        <div className={ui.header}>
          <small>{room.invite?.lan ? "LAN · 局域网" : "VOLT KART　/　ONLINE"}</small>
          {room.invite?.lan && <button type="button" className={ui.copy} onClick={room.toggleShare}>
            {room.sharing ? "返回房间" : "扫码邀请"}
          </button>}
          <button type="button" className={ui.copy} onClick={room.copy}>{room.copied ? "已复制链接" : "复制邀请链接"}</button>
        </div>
        {room.sharing && room.invite ?
          <Suspense fallback={<p>正在生成二维码…</p>}><RoomCode href={room.invite.href} /></Suspense> :
          room.lobby ? <WaitingRoom lobby={room.lobby} room={room} /> : <JoinRoom game={game} />}
      </div>
    </Dialog>
  );
}
