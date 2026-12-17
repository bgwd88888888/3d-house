"use client";

import Link from "next/link";
import { useAbyssViewer } from "@/hooks/abyss/useAbyssViewer";
import { AbyssScene } from "./AbyssScene";
import styles from "./abyss.module.css";

const views = [
  { view: "overview", label: "全景", icon: "M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M6 12h12m-6-3v6" },
  { view: "dome", label: "观察舱", icon: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-4 0a5 5 0 1 1-10 0 5 5 0 1 1 10 0Zm-5-1.8q-1.8 0-1.8 1.8" },
  { view: "rotor", label: "推进器", icon: "M12 10c-5-3-3-8 0-8s4 5 1 8m1 2c5-3 8 1 7 4s-6 2-8-2m-2 0c0 6-5 7-7 4s2-6 6-6m4 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z" },
] as const;

function Icon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

export function AbyssViewer() {
  const { selectView, zoom, toggleLights, toggleRotation, ...scene } = useAbyssViewer();

  return (
    <main className={styles.viewer}>
      <AbyssScene {...scene} />
      <header className={styles.header}>
        <Link href="/" aria-label="返回首页">
          <Icon path="M20 12H4m7-7-7 7 7 7" />
          GEO CITY <span>/ 3D</span>
        </Link>
        <div className={styles.tools}>
          <button aria-pressed={scene.lights} onClick={toggleLights}>
            <Icon path="M12 4a8 8 0 1 0 0 16V4ZM16 7l5-2m-5 7h6m-6 5 5 2" />
            探照灯
          </button>
          <button aria-pressed={scene.rotating} onClick={toggleRotation}>
            <Icon path="M4 14c-5-5 3-8 9-8 5 0 9 2 9 5s-4 6-12 6m3-3-3 3 3 3M12 10v2" />
            自动旋转
          </button>
        </div>
      </header>

      <div className={styles.title}>
        <p>ABYSS SERIES</p>
        <h1>深潜者 <em>07</em></h1>
        <span>深海科考潜艇</span>
      </div>

      <div className={styles.zoom}>
        <button aria-label="放大" onClick={() => zoom(0.2)}><Icon path="M5 12h14M12 5v14" /></button>
        <button aria-label="缩小" onClick={() => zoom(-0.25)}><Icon path="M5 12h14" /></button>
        <button aria-label="重置视角" onClick={() => selectView("overview")}><Icon path="M4 10a8 8 0 1 1 1 7M4 5v5h5" /></button>
      </div>

      <footer className={styles.footer}>
        <nav aria-label="模型视角">
          {views.map(({ view, label, icon }) => (
            <button key={view} aria-pressed={view === scene.focus.view} onClick={() => selectView(view)}>
              <Icon path={icon} />
              {label}
            </button>
          ))}
        </nav>
        <p>拖动旋转 <span>·</span> 滚轮或双指缩放</p>
      </footer>
    </main>
  );
}
