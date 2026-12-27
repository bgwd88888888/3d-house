"use client";

/** 抄手游廊、看面墙与院墙、月洞门、影壁，以及墙上的字画。 */
import { Suspense } from "react";
import { Assembly } from "@/components/courtyard/CourtyardMaterials";
import { CourtyardPaintings } from "@/components/courtyard/CourtyardPaintings";
import { Builder } from "@/lib/courtyard/builder";
import { buildGallery } from "@/lib/courtyard/gallery";
import { GALLERIES, SCREEN_WALL, WALLS } from "@/lib/courtyard/layout";
import { buildScreenWall, buildWall } from "@/lib/courtyard/walls";

/** 南北各一批：站在一进院子里时，后两进整批落在视锥之外。 */
const build = (part: (z: number) => boolean, screen: boolean) => () => {
  const b = new Builder();
  for (const run of GALLERIES) if (part(run.points[0][1])) buildGallery(b, run);
  for (const wall of WALLS) if (part((wall.from[1] + wall.to[1]) / 2)) buildWall(b, wall);
  if (screen) b.place(SCREEN_WALL.x, 0, SCREEN_WALL.z, 0, () => buildScreenWall(b));
  return b;
};
const SPLIT_Z = 3;
const buildSouth = build((z) => z > SPLIT_Z, true);
const buildNorth = build((z) => z <= SPLIT_Z, false);

export function CourtyardWalls() {
  return (
    <>
      <Assembly build={buildSouth} />
      <Assembly build={buildNorth} />
      <Suspense fallback={null}>
        <CourtyardPaintings />
      </Suspense>
    </>
  );
}
