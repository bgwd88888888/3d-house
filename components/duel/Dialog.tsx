import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";
import styles from "./game.module.css";

export function Dialog({title, onClose, children, illustrated}: {title: string; illustrated?: boolean; onClose?: () => void; children: ReactNode}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog className={styles.dialog} aria-label={title} ref={ref}
      onCancel={e => { e.preventDefault(); onClose?.(); }}
      onClick={e => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div data-illustrated={illustrated}>
        {onClose && <button aria-label="关闭" className={styles.close} onClick={onClose}><Icon name="close" /></button>}
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
