import { useRef } from "react";
import type { Game } from "@/hooks/kart/useKart";
import { classics } from "@/lib/kart/playlist";
import { Tool } from "./Controls";
import { Icon } from "./Icon";
import { Dialog } from "./RaceDialogs";
import dialog from "./dialogs.module.css";
import ui from "./music.module.css";

type AudioSettings = Game["audio"];

function AudioSwitch({ label, checked, toggle }: { label: string; checked: boolean; toggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={toggle}>
      {label}<i />
    </button>
  );
}

function SongList({ audio }: { audio: AudioSettings }) {
  const { local, library } = audio;
  const input = useRef<HTMLInputElement>(null);
  const empty = local && !library.songs.length;
  const rows = empty ? classics : audio.songs;
  return (
    <section className={ui.list} aria-label="选择歌单">
      <div className={ui.tabs}>
        <button type="button" aria-pressed={!local} onClick={() => audio.switchList(false)}>原创音乐</button>
        <button type="button" aria-pressed={local} onClick={() => audio.switchList(true)}>本地音乐</button>
        {local && <>
          <input hidden type="file" multiple accept="audio/*,.mp3,.flac,.m4a,.ogg,.wav" ref={input} onChange={event => {
            audio.add(Array.from(event.target.files ?? []));
            event.target.value = "";
          }} />
          <button type="button" className={ui.import} disabled={library.busy || library.songs.length >= classics.length} onClick={() => input.current?.click()}>
            导入 {library.songs.length}/{classics.length}
          </button>
        </>}
      </div>
      {empty && <p>QQ 飞车经典曲目参考 · 导入本地文件后可播放，当前比赛使用原创音乐。</p>}
      <ol>
        {rows.map((song, i) => (
          <li key={i} data-current={!empty && i === audio.index}>
            <button type="button" disabled={empty} onClick={() => audio.select(i)} aria-current={!empty && i === audio.index}>
              {i === audio.index && audio.playing && !empty ? <Icon name="music" size={18} /> : <b>{String(i + 1).padStart(2, "0")}</b>}
              <span title={song.title}>{song.title}</span>
              <span>{song.subtitle}</span>
            </button>
            {local && !empty && <button type="button" disabled={library.busy} className={ui.remove}
              aria-label={`移除 ${song.title}`} onClick={() => audio.remove(i)}><Icon name="close" size={16} /></button>}
          </li>
        ))}
      </ol>
      {local && <p role="status">{library.notice || "音频只保存在当前浏览器。移除后可重新导入。"}</p>}
    </section>
  );
}

export function MusicDialog({ audio }: { audio: AudioSettings }) {
  const { playing, music, muted, volume } = audio;
  return (
    <Dialog label="音乐与音效">
      <div className={ui.radio}>
        <div className={dialog.row}>
          <h2>音乐与音效</h2>
          <Tool icon="close" label="关闭音乐面板" action={audio.close} />
        </div>
        <div className={ui.switches}>
          <AudioSwitch label="音乐" checked={music} toggle={audio.toggleMusic} />
          <AudioSwitch label="游戏音效" checked={audio.effects} toggle={audio.toggleEffects} />
        </div>
        <div className={ui.player}>
          <div className={ui.transport}>
            <div className={ui.disc} data-playing={playing} aria-hidden />
            <div className={ui.now} aria-live="polite">
              <small>{muted ? "全部静音" : !music ? "音乐已关" : playing ? "正在试听" : "比赛配乐"}</small>
              <strong>{audio.current.title}</strong>
            </div>
            <Tool icon="left" label="上一首" action={() => audio.step(-1)} />
            <button type="button" className={ui.play} disabled={!music || muted} aria-label={playing ? "暂停试听" : "试听"}
              onClick={audio.togglePreview}><Icon name={playing ? "pause" : "play"} /></button>
            <Tool icon="right" label="下一首" action={() => audio.step(1)} />
          </div>
          <label className={ui.volume}>
            音乐音量
            <input type="range" min="0" max="100" aria-label="音乐音量" value={volume} onChange={event => audio.setVolume(event.target.valueAsNumber)} />
            <span>{volume}%</span>
          </label>
          {muted && <button type="button" className={ui.unmute} onClick={audio.toggleMute}>取消全部静音</button>}
          {audio.error && <p role="status">{audio.error}</p>}
        </div>
        <SongList audio={audio} />
      </div>
    </Dialog>
  );
}
