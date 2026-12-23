import { useRef } from "react";
import { AnimalIcon } from "./AnimalIcon";
import styles from "./animals.module.css";

export function ParentGuide() {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button onClick={() => dialog.current?.showModal()} aria-haspopup="dialog" aria-label="亲子玩法">
        <AnimalIcon name="book" /><span>亲子玩法</span>
      </button>
      <dialog ref={dialog} className={styles.guide} aria-labelledby="guide-title">
        <form method="dialog">
          <h2 id="guide-title">亲子玩法</h2>
          <button aria-label="关闭"><AnimalIcon name="close" /></button>
        </form>
        <h3>找一找</h3>
        <p>点“听名字”，再请孩子从下面一排小图里找出这只动物。</p>
        <h3>学一学</h3>
        <p>轻点大图听叫声。一起学小猫叫，或是伸出手臂，甩一甩大象的长鼻子。</p>
        <h3>猜一猜</h3>
        <p>请孩子闭上眼睛，左右滑动大图换一张卡。点“听叫声”，猜猜这是谁？</p>
        <a href="/animals/credits.txt" target="_blank" rel="noreferrer">声音来源与授权</a>
      </dialog>
    </>
  );
}
