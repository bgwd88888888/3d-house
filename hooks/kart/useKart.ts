"use client";

import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import { CIRCUITS } from "@/lib/kart/circuits";
import type { Finish, KartEngine } from "@/lib/kart/engine";
import { DRIVERS, FINISH_SECONDS, KARTS, type Mode } from "@/lib/kart/grid";
import { driveKeys, type Action } from "@/lib/kart/input";
import { standings } from "@/lib/kart/standings";
import { rewardFor } from "@/lib/kart/paint";
import { loadRecord, type RecordTime } from "@/lib/kart/records";
import type { Telemetry } from "@/lib/kart/telemetry";
import { Track, wrap } from "@/lib/kart/track";
import { usePaint } from "./usePaint";

export const tracks = CIRCUITS.map(circuit => new Track(circuit));
type Phase = "garage" | "race" | "pause" | "flag" | "finish";
export type RaceSummary = Finish & ReturnType<typeof standings>;
export interface Selection { track: number; kart: number; level: number; mode: Mode }
const initial: Selection = { track: 0, kart: 0, level: 1, mode: "race" };

export function useKart(canvas: RefObject<HTMLCanvasElement | null>) {
  const engine = useRef<KartEngine | null>(null);
  const [phase, setPhase] = useState<Phase>("garage");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [guide, setGuide] = useState(false);
  const [choice, setChoice] = useState(initial);
  const [record, setRecord] = useState<RecordTime>();
  const [stats, setStats] = useState<Telemetry>();
  const [result, setResult] = useState<RaceSummary>();
  const [round, setRound] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [sound, setSound] = useState(true);
  const [music, setMusic] = useState(true);
  const [touch, setTouch] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const track = tracks[choice.track];
  const paint = usePaint();
  const { restore, collection, preview } = paint;
  const more = choice.mode === "cup" && round + 1 < tracks.length;
  const finishRace = useEffectEvent((finish: Finish) => {
    const table = standings(finish, choice.mode, scores, !more, track);
    setResult({ ...finish, ...table });
    setPhase("flag");
    paint.unlock(rewardFor(choice.mode, table.overall, finish.bestLap, track.circuit.medals[1], !more));
  });

  useEffect(() => {
    let alive = true;
    const surface = canvas.current!;
    const observer = new ResizeObserver(() => engine.current?.resize());
    const contextLost = () => setError("3D 渲染已中断，请刷新页面重新加载。");
    const screenChange = () => setFullscreen(!!document.fullscreenElement);
    import("@/lib/kart/engine").then(({ KartEngine }) => {
      if (!alive) return;
      const game = new KartEngine(surface, setStats, finish => finishRace(finish));
      engine.current = game;
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      game.input.auto = coarse;
      setTouch(coarse);
      game.showroom(tracks[0], 0, restore());
      setRecord(loadRecord(tracks[0].circuit.id, initial.mode));
      setReady(true);
      observer.observe(surface);
    }).catch(reason => {
      console.error(reason);
      if (alive) setError("无法加载赛道，请检查浏览器是否开启了 WebGL 2 和硬件加速。");
    });
    surface.addEventListener("webglcontextlost", contextLost);
    document.addEventListener("fullscreenchange", screenChange);
    return () => {
      alive = false;
      observer.disconnect();
      surface.removeEventListener("webglcontextlost", contextLost);
      document.removeEventListener("fullscreenchange", screenChange);
      engine.current?.dispose();
      engine.current = null;
    };
  }, [canvas, restore]);

  function previewPaint(index?: number) {
    const scheme = index ?? collection.active;
    if ((preview ?? collection.active) !== scheme) engine.current?.showroom(track, choice.kart, scheme);
    paint.setPreview(index);
  }

  function select(patch: Partial<Selection>) {
    if (phase !== "garage") return;
    const next = { ...choice, ...patch };
    if (next.track !== choice.track || next.kart !== choice.kart) engine.current?.showroom(tracks[next.track], next.kart, preview ?? collection.active);
    setChoice(next);
    setRecord(loadRecord(tracks[next.track].circuit.id, next.mode));
  }

  function garage() {
    engine.current?.showroom(track, choice.kart, collection.active);
    setRecord(loadRecord(track.circuit.id, choice.mode));
    setPhase("garage");
    setGuide(false);
  }

  function start(options = choice) {
    if (!engine.current) return;
    paint.clearReward();
    setResult(undefined);
    setChoice(options);
    setRecord(engine.current.start({ ...options, track: tracks[options.track], scheme: collection.active }));
    setPhase("race");
    setGuide(false);
  }

  function firstRace() {
    setScores(DRIVERS.map(() => 0));
    setRound(0);
    start();
  }

  function showResults() {
    if (phase !== "flag" || !result) return;
    engine.current?.showroom(track, choice.kart, collection.active, result.podium);
    setPhase("finish");
  }

  const endReplay = useEffectEvent(showResults);
  useEffect(() => {
    if (phase !== "flag") return;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : FINISH_SECONDS * 1000;
    const timer = window.setTimeout(() => endReplay(), duration);
    return () => window.clearTimeout(timer);
  }, [phase]);

  function advance() {
    if (!result) return;
    if (more) {
      setScores(result.points);
      setRound(round + 1);
      start({ ...choice, track: (choice.track + 1) % tracks.length });
    } else if (choice.mode === "cup") garage();
    else start();
  }

  function pause(paused: boolean) {
    if (phase !== "race" && phase !== "pause") return;
    engine.current?.pause(paused);
    setPhase(paused ? "pause" : "race");
    setGuide(false);
  }

  function toggleSound() {
    engine.current?.setSound(!sound);
    setSound(!sound);
  }

  function toggleMusic() {
    if (engine.current) engine.current.music = !music;
    setMusic(!music);
  }

  function toggleScreen() {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  }

  function cycleKart(step: number) {
    select({ kart: wrap(choice.kart + step, KARTS.length) });
  }

  const onKey = useEffectEvent((event: KeyboardEvent, tabbing: boolean) => {
    const game = engine.current;
    if (!game || event.metaKey || event.altKey || event.isComposing) return;
    const code = event.code;
    if (event.ctrlKey && !driveKeys.has(code)) return;
    if (phase === "race" && driveKeys.has(code)) {
      event.preventDefault();
      game.input.key(code, true);
      return;
    }
    if (event.repeat) return;
    if (phase === "flag" && (code === "Enter" || code === "Space" || code === "Escape")) {
      event.preventDefault();
      showResults();
      return;
    }
    if (code === "Escape") {
      if (guide) setGuide(false);
      else if (preview !== undefined) previewPaint();
      else pause(phase === "race");
    } else if (code === "KeyM") toggleSound();
    else if (code === "KeyF") toggleScreen();
    else if (guide) return;
    else if (code === "KeyP") pause(phase === "race");
    else if (phase === "race" && code === "KeyC") game.switchCamera();
    else if (phase === "race" && code === "KeyR") game.resetCar();
    else if (phase === "garage" && (code === "ArrowLeft" || code === "ArrowRight")) cycleKart(code === "ArrowRight" ? 1 : -1);
    else if (phase === "garage" && preview === undefined && (code === "ArrowDown" || code === "ArrowUp")) {
      event.preventDefault();
      select({ track: wrap(choice.track + (code === "ArrowDown" ? 1 : -1), tracks.length) });
    } else if (code === "Enter") {
      if (tabbing && event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (preview !== undefined) paint.equip();
      else if (phase === "garage") firstRace();
      if (phase === "pause") pause(false);
      if (phase === "finish") advance();
    }
  });
  const onBlur = useEffectEvent(() => {
    engine.current?.input.clear();
    if (phase === "race") pause(true);
  });
  useEffect(() => {
    let tabbing = false;
    const pointer = () => { tabbing = false; };
    const down = (event: KeyboardEvent) => {
      if (event.code === "Tab") tabbing = true;
      if (event.code.startsWith("Arrow")) tabbing = false;
      onKey(event, tabbing);
    };
    const up = (event: KeyboardEvent) => engine.current?.input.key(event.code, false);
    const blur = () => onBlur();
    const hidden = () => { if (document.hidden) onBlur(); };
    window.addEventListener("keydown", down);
    window.addEventListener("pointerdown", pointer);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("pointerdown", pointer);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);

  return {
    ready, error, phase, track, choice, record, stats, result, round, more, showResults, sound, music, touch, fullscreen, paint, previewPaint,
    select, cycleKart, guide, setGuide, toggleScreen, toggleSound, toggleMusic, pause, start, firstRace, advance, garage,
    changeCamera: () => engine.current?.switchCamera(),
    reset: () => engine.current?.resetCar(),
    press: (id: number, action?: Action) => engine.current?.input.press(id, action),
    spin: (dx: number) => { if (engine.current) engine.current.stage.orbit -= dx * 0.012; },
  };
}

export type Game = ReturnType<typeof useKart>;
