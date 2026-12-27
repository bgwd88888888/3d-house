"use client";

/** 各座房屋分别合批，镜头外的整座剔除。 */
import { Assembly } from "@/components/courtyard/CourtyardMaterials";
import { Builder } from "@/lib/courtyard/builder";
import { buildHall } from "@/lib/courtyard/hall";
import { HALLS } from "@/lib/courtyard/layout";

const BUILDS = HALLS.map((hall) => ({
  id: hall.id,
  build: () => {
    const builder = new Builder();
    buildHall(builder, hall);
    return builder;
  },
}));

export function CourtyardHalls() {
  return BUILDS.map(({ id, build }) => <Assembly key={id} build={build} />);
}
