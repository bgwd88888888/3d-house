"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  advanceStickCatchRound,
  createStickCatchRound,
  getStickCatchCountdown,
  getStickCatchStats,
  grabStick,
  isStickCatchFinished,
  STICK_CATCH_INITIAL_STICKS,
  type StickCatchRound,
} from "@/lib/stickCatchRound";
import {
  createStickCatchSchedule,
  STICK_CATCH_LANES,
  type StickCatchLane,
} from "@/lib/stickCatchSchedule";

type Frame = { round: StickCatchRound; now: number };
type Phase = "idle" | "countdown" | "playing" | "finished" | "interrupted";

export function useStickCatch() {
  const roundRef = useRef<StickCatchRound | null>(null);
  const frameId = useRef(0);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [interrupted, setInterrupted] = useState(false);

  function start() {
    const previous = roundRef.current;
    if (document.hidden || (previous && !isStickCatchFinished(previous))) return;

    cancelAnimationFrame(frameId.current);
    const now = performance.now();
    const round = createStickCatchRound(createStickCatchSchedule(Math.random), now);
    roundRef.current = round;
    setFrame({ round, now });
    setInterrupted(false);

    let previousCountdown = getStickCatchCountdown(round, now);

    function tick() {
      const current = roundRef.current;
      if (!current || isStickCatchFinished(current)) return;

      const now = performance.now();
      const next = advanceStickCatchRound(current, now);
      const countdown = getStickCatchCountdown(next, now);
      const falling = next.sticks.some((stick) => stick.status === "falling");

      if (next !== current || countdown !== previousCountdown || falling) {
        roundRef.current = next;
        setFrame({ round: next, now });
      }

      previousCountdown = countdown;
      if (!isStickCatchFinished(next)) frameId.current = requestAnimationFrame(tick);
    }

    frameId.current = requestAnimationFrame(tick);
  }

  const grab = useCallback((lane: StickCatchLane) => {
    const current = roundRef.current;
    if (!current) return;

    const now = performance.now();
    const next = grabStick(current, lane, now);
    if (next === current) return;

    roundRef.current = next;
    setFrame({ round: next, now });
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      const lane = STICK_CATCH_LANES[Number(event.key) - 1];
      if (lane !== undefined) grab(lane);
    }

    function handleVisibilityChange() {
      const current = roundRef.current;
      if (!document.hidden || !current || isStickCatchFinished(current)) return;

      cancelAnimationFrame(frameId.current);
      roundRef.current = null;
      setFrame(null);
      setInterrupted(true);
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      cancelAnimationFrame(frameId.current);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [grab]);

  const countdown = frame ? getStickCatchCountdown(frame.round, frame.now) : 0;
  let phase: Phase = interrupted ? "interrupted" : "idle";
  if (frame) {
    if (isStickCatchFinished(frame.round)) phase = "finished";
    else phase = countdown > 0 ? "countdown" : "playing";
  }

  const sticks = frame?.round.sticks ?? STICK_CATCH_INITIAL_STICKS;

  return {
    phase,
    countdown,
    sticks,
    now: frame?.now ?? 0,
    stats: getStickCatchStats(sticks),
    emptyGrabs: frame?.round.emptyGrabs ?? 0,
    start,
    grab,
  };
}
