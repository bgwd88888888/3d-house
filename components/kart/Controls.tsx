import type { Game } from "@/hooks/kart/useKart";
import { Icon, type Glyph } from "./Icon";
import styles from "./game.module.css";

export function Tool({ icon, label, action, off }: { icon: Glyph; label: string; action: () => void; off?: boolean }) {
  return <button type="button" className={styles.tool} title={label} aria-label={label} onClick={action} data-off={off}><Icon name={icon} /></button>;
}

export function Tools({ game }: { game: Game }) {
  return (
    <div className={styles.tools}>
      <Tool icon="help" label="操作指南" action={() => game.setGuide(true)} />
      <Tool icon={game.music ? "music" : "quiet"} label={game.music ? "关闭音乐" : "开启音乐"} action={game.toggleMusic} off={!game.music || !game.sound} />
      <Tool icon={game.sound ? "sound" : "muted"} label={game.sound ? "静音 (M)" : "开启声音 (M)"} action={game.toggleSound} off={!game.sound} />
      <Tool icon={game.fullscreen ? "shrink" : "expand"} label={game.fullscreen ? "退出全屏 (F)" : "全屏 (F)"} action={game.toggleScreen} />
    </div>
  );
}

export function Primary({ label, action }: { label: string; action: () => void }) {
  return (
    <button type="button" className={styles.primary} onClick={action} data-primary>
      <span>{label}</span><Icon name="go" size={32} />
    </button>
  );
}
