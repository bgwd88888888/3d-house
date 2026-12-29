import type { Game } from "@/hooks/kart/useKart";
import { Icon, type Glyph } from "./Icon";
import styles from "./game.module.css";

export function Tool({ icon, label, action, off }: { icon: Glyph; label: string; action: () => void; off?: boolean }) {
  return <button type="button" className={styles.tool} title={label} aria-label={label} onClick={action} data-off={off}><Icon name={icon} /></button>;
}

export function Tools({ game }: { game: Game }) {
  const { audio } = game;
  return (
    <div className={styles.tools}>
      <Tool icon="settings" label="游戏设置" action={() => game.setGuide(true)} />
      <Tool icon={audio.music ? "music" : "quiet"} label="音乐与音效" action={audio.show} off={!audio.music || audio.muted} />
      <Tool icon={audio.muted ? "muted" : "sound"} label={audio.muted ? "取消静音 (M)" : "全部静音 (M)"} action={audio.toggleMute} off={audio.muted} />
      <Tool icon={game.fullscreen ? "shrink" : "expand"} label={game.fullscreen ? "退出全屏 (F)" : "全屏 (F)"} action={game.toggleScreen} />
    </div>
  );
}

export function Primary({ label, action, disabled }: { label: string; action: () => void; disabled?: boolean }) {
  return (
    <button type="button" className={styles.primary} onClick={action} disabled={disabled} data-primary>
      <span>{label}</span><Icon name="go" size={32} />
    </button>
  );
}
