import {
  STICK_CATCH_LANES,
  type StickCatchDrop,
  type StickCatchLane,
} from "./stickCatchSchedule";

export const STICK_CATCH_WINDOW_MS = 650;
const COUNTDOWN_MS = 3000;

export type StickCatchStick =
  | { status: "hanging" }
  | { status: "falling"; releasedAt: number }
  | { status: "caught"; reactionMs: number }
  | { status: "missed" };

export const STICK_CATCH_INITIAL_STICKS: readonly StickCatchStick[] =
  STICK_CATCH_LANES.map(() => ({ status: "hanging" }));

export type StickCatchRound = {
  schedule: readonly StickCatchDrop[];
  readyAt: number;
  nextDropIndex: number;
  nextDropAt: number;
  sticks: readonly StickCatchStick[];
  emptyGrabs: number;
};

export function createStickCatchRound(
  schedule: readonly StickCatchDrop[],
  now: number,
): StickCatchRound {
  const readyAt = now + COUNTDOWN_MS;
  return {
    schedule,
    readyAt,
    nextDropIndex: 0,
    nextDropAt: readyAt + schedule[0].delayMs,
    sticks: STICK_CATCH_INITIAL_STICKS,
    emptyGrabs: 0,
  };
}

export function getStickCatchCountdown(round: StickCatchRound, now: number) {
  return Math.max(0, Math.ceil((round.readyAt - now) / 1000));
}

function isSettled(stick: StickCatchStick) {
  return stick.status === "caught" || stick.status === "missed";
}

export function isStickCatchFinished(round: StickCatchRound) {
  return round.sticks.every(isSettled);
}

function expireSticks(round: StickCatchRound, now: number): StickCatchRound {
  let sticks: StickCatchStick[] | undefined;

  for (const lane of STICK_CATCH_LANES) {
    const stick = round.sticks[lane];
    if (stick.status !== "falling" || now - stick.releasedAt < STICK_CATCH_WINDOW_MS) continue;
    sticks ??= [...round.sticks];
    sticks[lane] = { status: "missed" };
  }

  return sticks ? { ...round, sticks } : round;
}

export function advanceStickCatchRound(round: StickCatchRound, now: number): StickCatchRound {
  const current = expireSticks(round, now);
  const drop = current.schedule[current.nextDropIndex];
  if (!drop || now < current.nextDropAt) return current;

  const sticks = [...current.sticks];
  sticks[drop.lane] = { status: "falling", releasedAt: now };
  const nextDropIndex = current.nextDropIndex + 1;

  return {
    ...current,
    sticks,
    nextDropIndex,
    nextDropAt: now + (current.schedule[nextDropIndex]?.delayMs ?? Infinity),
  };
}

export function grabStick(round: StickCatchRound, lane: StickCatchLane, now: number): StickCatchRound {
  if (now < round.readyAt) return round;

  const current = expireSticks(round, now);
  if (isStickCatchFinished(current)) return current;

  const stick = current.sticks[lane];
  if (stick.status !== "falling") return { ...current, emptyGrabs: current.emptyGrabs + 1 };

  const sticks = [...current.sticks];
  sticks[lane] = { status: "caught", reactionMs: now - stick.releasedAt };
  return { ...current, sticks };
}

export function getStickCatchStats(sticks: readonly StickCatchStick[]) {
  let caught = 0;
  let settled = 0;
  let totalReactionMs = 0;

  for (const stick of sticks) {
    if (isSettled(stick)) settled++;
    if (stick.status === "caught") {
      caught++;
      totalReactionMs += stick.reactionMs;
    }
  }

  return {
    caught,
    settled,
    averageReactionMs: caught > 0 ? Math.round(totalReactionMs / caught) : null,
  };
}
