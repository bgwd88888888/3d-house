import { useFullscreen } from "@/hooks/duel/useFullscreen";
import { Icon } from "./Icon";
import styles from "./game.module.css";

interface Props {
  muted: boolean;
  onMute: () => void;
  onGuide: () => void;
  onPause?: () => void;
}

export function Toolbar({muted, onMute, onGuide, onPause}: Props) {
  const {fullscreen, supported, toggle} = useFullscreen();
  return (
    <div className={styles.toolbar} data-battle={Boolean(onPause)}>
      <button aria-label={muted ? "打开声音" : "关闭声音"} title={muted ? "打开声音" : "关闭声音"} onClick={onMute}>
        <Icon name={muted ? "muted" : "audio"} />
      </button>
      <button aria-label="操作说明" onClick={onGuide}><Icon name="keys" /><span>操作说明</span></button>
      {supported && <button aria-label={fullscreen ? "退出全屏" : "全屏"} title={fullscreen ? "退出全屏" : "全屏"} onClick={toggle}>
        <Icon name={fullscreen ? "shrink" : "expand"} />
      </button>}
      {onPause && <button aria-label="暂停" title="暂停 (Esc)" onClick={onPause}><Icon name="pause" /></button>}
    </div>
  );
}
