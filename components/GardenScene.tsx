"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import { FpsOverlay } from "@/components/FpsOverlay";
import { SCENE_KINDS, SCENE_LABELS, SCENE_ROUTES, type SceneKind } from "@/lib/sceneKinds";
import {
  DEFAULT_WEATHER,
  WEATHER_KINDS,
  WEATHER_LABELS,
  type WeatherKind,
} from "@/lib/weatherPresets";

function SceneLoading() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#e9ebf0] text-zinc-500">
      加载中…
    </div>
  );
}

const CourtyardCanvas = dynamic(
  () =>
    import("@/components/courtyard/CourtyardCanvas").then((m) => ({ default: m.CourtyardCanvas })),
  { ssr: false, loading: () => <SceneLoading /> },
);

const CottageCanvas = dynamic(
  () =>
    import("@/components/cottage/CottageCanvas").then((m) => ({ default: m.CottageCanvas })),
  { ssr: false, loading: () => <SceneLoading /> },
);

const GardenWeatherContext = createContext<WeatherKind>(DEFAULT_WEATHER);
const SHORTCUT_CLASS_NAME = "rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-medium text-zinc-600 shadow ring-1 ring-black/5 backdrop-blur hover:bg-white/90";

export function GardenSceneCanvas({ scene }: { scene: SceneKind }) {
  const weather = useContext(GardenWeatherContext);

  return (
    <>
      <h1 className="sr-only">{SCENE_LABELS[scene]}</h1>
      {scene === "cottage" ? (
        <CottageCanvas className="absolute inset-0 h-full w-full" weather={weather} />
      ) : (
        <CourtyardCanvas className="absolute inset-0 h-full w-full" weather={weather} />
      )}
    </>
  );
}

export function GardenSceneLayout({ children }: { children: ReactNode }) {
  const scene = useSelectedLayoutSegment();
  const [weather, setWeather] = useState<WeatherKind>(DEFAULT_WEATHER);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#e9ebf0]">
      <GardenWeatherContext value={weather}>{children}</GardenWeatherContext>

      <FpsOverlay />

      <div className="absolute left-3 top-3 z-10 flex flex-col items-start gap-2">
        <Link href="/" className={SHORTCUT_CLASS_NAME}>← 返回首页</Link>
        <nav
          className="flex gap-1 rounded-full bg-white/80 p-1 shadow ring-1 ring-black/5 backdrop-blur"
          aria-label="建筑场景"
        >
          {SCENE_KINDS.map((kind) => {
            const active = scene === kind;
            return (
              <Link
                key={kind}
                href={SCENE_ROUTES[kind]}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "rounded-full bg-zinc-800 px-3.5 py-1.5 text-xs font-medium text-white"
                    : "rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-white/90"
                }
              >
                {SCENE_LABELS[kind]}
              </Link>
            );
          })}
        </nav>
        <p className="pointer-events-none rounded-full bg-white/78 px-3 py-1.5 text-xs text-zinc-700 shadow ring-1 ring-black/5 backdrop-blur">
          拖动旋转，滚轮缩放
        </p>
        {scene === "cottage" ? (
          <Link href="/room" className={SHORTCUT_CLASS_NAME}>室内灯火</Link>
        ) : null}
      </div>

      <div
        className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full bg-white/80 p-1 shadow ring-1 ring-black/5 backdrop-blur"
        role="group"
        aria-label="天气"
      >
        {WEATHER_KINDS.map((kind) => {
          const active = weather === kind;
          return (
            <button
              key={kind}
              type="button"
              onClick={() => setWeather(kind)}
              className={
                active
                  ? "rounded-full bg-zinc-800 px-3.5 py-1.5 text-xs font-medium text-white"
                  : "rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-white/90"
              }
            >
              {WEATHER_LABELS[kind]}
            </button>
          );
        })}
      </div>
    </main>
  );
}
