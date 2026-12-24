import { useRef, type ReactNode } from "react";
import { AnimalIcon } from "./AnimalIcon";
import styles from "./animals.module.css";

type Props = {
  title: string;
  trigger: ReactNode;
  children: ReactNode;
};

export function AnimalDialog({ title, trigger, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button onClick={() => dialog.current?.showModal()} aria-haspopup="dialog" aria-label={title}>
        {trigger}
      </button>
      <dialog ref={dialog} className={styles.guide} aria-label={title}>
        <form method="dialog">
          <h2>{title}</h2>
          <button aria-label="关闭"><AnimalIcon name="close" /></button>
        </form>
        {children}
      </dialog>
    </>
  );
}
