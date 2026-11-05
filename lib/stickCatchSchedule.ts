export const STICK_CATCH_LANES = [0, 1, 2, 3, 4, 5] as const;

export type StickCatchLane = (typeof STICK_CATCH_LANES)[number];

export type StickCatchDrop = {
  lane: StickCatchLane;
  delayMs: number;
};

function randomInt(min: number, max: number, random: () => number) {
  return min + Math.floor(random() * (max - min + 1));
}

export function createStickCatchSchedule(random: () => number): StickCatchDrop[] {
  const lanes = [...STICK_CATCH_LANES];

  for (let index = lanes.length - 1; index > 0; index--) {
    const swapIndex = randomInt(0, index, random);
    [lanes[index], lanes[swapIndex]] = [lanes[swapIndex], lanes[index]];
  }

  const quickDrop = random() < 0.4 ? randomInt(2, lanes.length - 1, random) : -1;

  return lanes.map((lane, index) => {
    if (index === 0) return { lane, delayMs: randomInt(1200, 2800, random) };
    const [min, max] = index === quickDrop ? [300, 500] : [800, 2200];
    return { lane, delayMs: randomInt(min, max, random) };
  });
}
