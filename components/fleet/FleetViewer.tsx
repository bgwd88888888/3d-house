"use client";

import Link from "next/link";
import { useFleetViewer } from "@/hooks/useFleetViewer";
import { aircraftModels, vehicles } from "@/lib/fleet";
import { FleetScene } from "./FleetScene";
import { Icon, Selector } from "./Selector";
import styles from "./fleet.module.css";

export function FleetViewer() {
  const { model, selectVehicle, selectAircraft, selectView, zoom, toggleLights, toggleRotation, ...scene } = useFleetViewer();
  const { vehicle } = scene;

  return (
    <main className={styles.viewer} data-scene={vehicle.id}>
      <FleetScene {...scene} />
      <header className={styles.header}>
        <Link href="/" aria-label="返回首页">
          <Icon path="M20 12H4m7-7-7 7 7 7" />
          GEO CITY <span>/ 3D</span>
        </Link>
        <Selector label="切换场景" items={vehicles} selected={vehicle} onSelect={selectVehicle} />
        <div className={styles.tools}>
          {vehicle.id === "submarine" && (
            <button aria-pressed={scene.lights} onClick={toggleLights}>
              <Icon path="M12 4a8 8 0 1 0 0 16V4ZM16 7l5-2m-5 7h6m-6 5 5 2" />
              探照灯
            </button>
          )}
          <button aria-pressed={scene.rotating} onClick={toggleRotation}>
            <Icon path="M4 14c-5-5 3-8 9-8 5 0 9 2 9 5s-4 6-12 6m3-3-3 3 3 3M12 10v2" />
            自动旋转
          </button>
        </div>
      </header>

      <div className={styles.title}>
        <div aria-live="polite" aria-atomic="true">
          <p>{vehicle.series} SERIES</p>
          <h1>{model.name} <em>{model.number}</em></h1>
          <span>{model.description}</span>
        </div>
        {vehicle.id === "aircraft" && (
          <Selector label="切换机型" items={aircraftModels} selected={scene.aircraft} onSelect={selectAircraft} />
        )}
      </div>

      <div className={styles.zoom}>
        <button aria-label="放大" onClick={() => zoom(0.2)}><Icon path="M5 12h14M12 5v14" /></button>
        <button aria-label="缩小" onClick={() => zoom(-0.25)}><Icon path="M5 12h14" /></button>
        <button aria-label="重置视角" onClick={() => selectView(model.views[0])}><Icon path="M4 10a8 8 0 1 1 1 7M4 5v5h5" /></button>
      </div>

      <footer className={styles.footer}>
        <Selector label="模型视角" items={model.views} selected={scene.focus.view} onSelect={selectView} />
        <p>拖动旋转 <span>·</span> 滚轮或双指缩放</p>
      </footer>
    </main>
  );
}
