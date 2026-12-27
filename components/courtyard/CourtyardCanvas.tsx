"use client";

/** 四进合院：房屋、墙廊、门楼、园景、植物与街坊，外加各进院子的机位切换。 */
import { Suspense, useState } from "react";
import { CourtyardGarden } from "@/components/courtyard/CourtyardGarden";
import { CourtyardGates } from "@/components/courtyard/CourtyardGates";
import { CourtyardGround } from "@/components/courtyard/CourtyardGround";
import { CourtyardHalls } from "@/components/courtyard/CourtyardHalls";
import { CourtyardPlants } from "@/components/courtyard/CourtyardPlants";
import { CourtyardHens } from "@/components/courtyard/CourtyardHens";
import { CourtyardStage } from "@/components/courtyard/CourtyardStage";
import { CourtyardSurroundings } from "@/components/courtyard/CourtyardSurroundings";
import { CourtyardWalls } from "@/components/courtyard/CourtyardWalls";
import { ViewpointRig, type ViewRequest } from "@/components/courtyard/ViewpointRig";
import { VIEWPOINTS } from "@/lib/courtyard/layout";
import type { WeatherKind } from "@/lib/weatherPresets";

export function CourtyardCanvas({ className, weather }: { className?: string; weather: WeatherKind }) {
  const [view, setView] = useState<ViewRequest | null>(null);

  return (
    <>
      <CourtyardStage className={className} weather={weather}>
        {(shared) => (
          <>
            <ViewpointRig request={view} />
            <CourtyardHalls />
            <CourtyardWalls />
            <Suspense fallback={null}>
              <CourtyardGates weather={weather} />
            </Suspense>
            <Suspense fallback={null}>
              <CourtyardGround />
            </Suspense>
            <Suspense fallback={null}>
              <CourtyardSurroundings shared={shared} />
            </Suspense>
            <Suspense fallback={null}>
              <CourtyardGarden shared={shared} />
            </Suspense>
            <Suspense fallback={null}>
              <CourtyardPlants shared={shared} />
            </Suspense>
            <CourtyardHens />
          </>
        )}
      </CourtyardStage>
      <div
        className="absolute bottom-16 left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full bg-white/80 p-1 shadow ring-1 ring-black/5 backdrop-blur"
        role="group"
        aria-label="机位"
      >
        {VIEWPOINTS.map((point) => (
          <button
            key={point.id}
            type="button"
            onClick={() => setView((previous) => ({ point, serial: (previous?.serial ?? 0) + 1 }))}
            className="whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-white/90"
          >
            {point.label}
          </button>
        ))}
      </div>
    </>
  );
}
