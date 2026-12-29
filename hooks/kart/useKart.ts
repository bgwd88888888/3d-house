"use client";

import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import { CIRCUITS } from "@/lib/kart/circuits";
import type { Finish, KartEngine } from "@/lib/kart/engine";
import { DRIVERS, FINISH_SECONDS, KARTS, type Mode } from "@/lib/kart/grid";
import type { Action } from "@/lib/kart/input";
import { findBinding } from "@/lib/kart/keyboard";
import type { LiveDrive } from "@/lib/kart/online/liveDrive";
import type { Lineup } from "@/lib/kart/online/protocol";
import { standings } from "@/lib/kart/standings";
import type { GarageFrame } from "@/lib/kart/render/garageFrame";
import type { DetailView } from "@/lib/kart/render/modelViewer";
import { loadKart, loadRacer, loadRecord, storeKart, storeRacer, type RecordTime } from "@/lib/kart/records";
import type { Telemetry } from "@/lib/kart/telemetry";
import { wrap } from "@/lib/kart/track";
import { trackAt } from "@/lib/kart/tracks";
import { useKartAudio } from "./useKartAudio";
import { useKartSettings } from "./useKartSettings";
import { useKartRoom } from "./useKartRoom";
import { usePaint } from "./usePaint";
import { usePet } from "./usePet";
import { useTrackPreview } from "./useTrackPreview";

type Phase = "garage" | "race" | "pause" | "flag" | "finish";
export type RaceSummary = Finish & ReturnType<typeof standings>;
export interface Selection { track: number; kart: number; racer: number; level: number; mode: Mode }
const initial: Selection = { track: 0, kart: 0, racer: 0, level: 1, mode: "race" };

export function useKart(canvas: RefObject<HTMLCanvasElement | null>) {
  const engine = useRef<KartEngine | null>(null);
  const settings = useKartSettings(engine);
  const previewTrack = useTrackPreview(engine);
  const { restore: restoreSettings } = settings;
  const [phase, setPhase] = useState<Phase>("garage");
  const [ready, setReady] = useState(false);
  const [fps, setFps] = useState<number>();
  const [error, setError] = useState("");
  const [guide, setGuide] = useState(false);
  const [choice, setChoice] = useState(initial);
  const [firing, setFiring] = useState(false);
  const [detail, setDetail] = useState<DetailView>();
  const [record, setRecord] = useState<RecordTime>();
  const [stats, setStats] = useState<Telemetry>();
  const [result, setResult] = useState<RaceSummary>();
  const [round, setRound] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const audio = useKartAudio(engine, ready, phase === "race" && !error);
  const [touch, setTouch] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const track = trackAt(choice.track);
  const pet = usePet(engine);
  const { restore: restorePet } = pet;
  const paint = usePaint();
  const { restore, active, preview } = paint;
  const more = choice.mode === "cup" && round + 1 < CIRCUITS.length;
  const room = useKartRoom((lineup, live) => {
    const { track, level, slot, entrants } = lineup;
    const { kart, racer } = entrants[slot];
    start({ track, level, kart, racer, mode: "race" }, live, lineup);
  }, () => {
    settings.edit(false);
    garage();
  });
  const { restore: restoreRoom } = room;
  const finishRace = useEffectEvent((finish: Finish) => {
    const table = standings(finish, choice.mode, scores, !more, track);
    setResult({ ...finish, ...table });
    setPhase("flag");
  });

  useEffect(() => {
    let alive = true;
    const surface = canvas.current!;
    const observer = new ResizeObserver(() => engine.current?.resize());
    const contextLost = () => setError("3D 渲染已中断，请刷新页面重新加载。");
    const screenChange = () => setFullscreen(!!document.fullscreenElement);
    import("@/lib/kart/engine").then(({ KartEngine }) => {
      if (!alive) return;
      const game = new KartEngine(surface, setStats, finish => finishRace(finish), setFps);
      engine.current = game;
      restoreSettings();
      restorePet();
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      game.input.auto = coarse;
      setTouch(coarse);
      const racer = loadRacer();
      const kart = loadKart();
      setChoice({ ...initial, kart, racer });
      game.showroom(trackAt(0), kart, restore(), racer);
      restoreRoom();
      setRecord(loadRecord(CIRCUITS[0].id, initial.mode));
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
  }, [canvas, restore, restorePet, restoreSettings, restoreRoom]);

  function previewPaint(index?: number) {
    const scheme = index ?? active;
    if ((preview ?? active) !== scheme) previewTrack.show(choice.track, choice.kart, scheme, choice.racer);
    paint.setPreview(index);
  }

  function select(patch: Partial<Selection>) {
    if (phase !== "garage") return;
    const next = { ...choice, ...patch };
    if (next.kart !== choice.kart) storeKart(next.kart);
    if (next.racer !== choice.racer) storeRacer(next.racer);
    if (next.track !== choice.track || next.kart !== choice.kart || next.racer !== choice.racer) {
      previewTrack.show(next.track, next.kart, preview ?? active, next.racer, next.track !== choice.track);
    }
    setChoice(next);
    setRecord(loadRecord(CIRCUITS[next.track].id, next.mode));
  }

  function garage() {
    audio.close();
    previewTrack.show(choice.track, choice.kart, active, choice.racer);
    setRecord(loadRecord(track.circuit.id, choice.mode));
    setPhase("garage");
    setGuide(false);
  }

  function quitRace() {
    if (room.open) room.leave();
    garage();
  }

  function start(options = choice, live?: LiveDrive, lineup?: Lineup) {
    if (!engine.current) return;
    previewTrack.cancel();
    pet.close();
    setFiring(false);
    setResult(undefined);
    setChoice(options);
    setRecord(engine.current.start({
      ...options, track: trackAt(options.track), scheme: active, entrants: lineup?.entrants, slot: lineup?.slot,
    }, options.racer, live));
    setPhase("race");
    setGuide(false);
  }

  function firstRace() {
    if (room.open) return;
    setScores(DRIVERS.map(() => 0));
    setRound(0);
    start();
  }

  function showResults() {
    if (phase !== "flag" || !result) return;
    engine.current?.showroom(track, choice.kart, active, choice.racer, result.podium);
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
      start({ ...choice, track: (choice.track + 1) % CIRCUITS.length });
    } else if (choice.mode === "cup") garage();
    else start();
  }

  function pause(paused: boolean) {
    if (phase !== "race" && phase !== "pause") return;
    engine.current?.pause(paused);
    setPhase(paused ? "pause" : "race");
    setGuide(false);
  }

  function toggleScreen() {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  }

  function cycleKart(step: number) {
    select({ kart: wrap(choice.kart + step, KARTS.length) });
  }

  function toggleJets() {
    engine.current?.testJets(!firing);
    setFiring(!firing);
  }

  function togglePets() {
    if (pet.preview !== undefined) return pet.close();
    if (preview !== undefined) previewPaint();
    if (firing) toggleJets();
    pet.inspect();
  }

  function inspect(view?: DetailView) {
    pet.close();
    if (firing) toggleJets();
    engine.current?.stage.viewer.select(view);
    setDetail(view);
  }

  const onKey = useEffectEvent((event: KeyboardEvent, tabbing: boolean) => {
    const game = engine.current;
    if (!game || event.metaKey || event.altKey || event.isComposing) return;
    const code = event.code;
    if (audio.open) {
      if (code === "Escape") {
        event.preventDefault();
        audio.close();
      } else if (!event.repeat && !event.ctrlKey && code === "KeyM") audio.toggleMute();
      return;
    }
    if (room.open && phase === "garage") return;
    if (settings.editing) {
      if (touch && code === "Escape") settings.edit(false);
      return;
    }
    if (phase === "race" && (!event.ctrlKey || findBinding(settings.bindings, "Control"))) {
      const action = game.input.key(code, true);
      if (action) {
        event.preventDefault();
        if (!event.repeat && action === "camera") game.switchCamera();
        if (!event.repeat && action === "reset") game.resetCar();
        return;
      }
    }
    if (event.ctrlKey || event.repeat) return;
    if (pet.preview !== undefined && !guide) {
      if (code === "Escape") pet.close();
      if (code === "ArrowLeft" || code === "ArrowRight") pet.step(code === "ArrowRight" ? 1 : -1);
      if (code === "Enter" && !(tabbing && event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        pet.equip();
      }
      return;
    }
    if (detail) {
      if (code === "Escape") inspect();
      else if (code === "ArrowLeft" || code === "ArrowRight") cycleKart(code === "ArrowRight" ? 1 : -1);
      else if (code === "KeyF") toggleScreen();
      return;
    }
    if (phase === "flag" && (code === "Enter" || code === "Space" || code === "Escape")) {
      event.preventDefault();
      showResults();
      return;
    }
    if (code === "Escape") {
      if (guide) setGuide(false);
      else if (preview !== undefined) previewPaint();
      else if (firing) toggleJets();
      else pause(phase === "race");
    } else if (code === "KeyM") audio.toggleMute();
    else if (phase === "race" && code === "KeyN") audio.step(1);
    else if (code === "KeyF") toggleScreen();
    else if (guide) return;
    else if (code === "KeyP") pause(phase === "race");
    else if (phase === "garage" && code === "KeyX") toggleJets();
    else if (phase === "garage" && code.startsWith("Digit")) {
      const kart = Number(event.key) - 1;
      if (KARTS[kart]) select({ kart });
    }
    else if (phase === "garage" && (code === "ArrowLeft" || code === "ArrowRight")) cycleKart(code === "ArrowRight" ? 1 : -1);
    else if (phase === "garage" && preview === undefined && (code === "ArrowDown" || code === "ArrowUp")) {
      event.preventDefault();
      select({ track: wrap(choice.track + (code === "ArrowDown" ? 1 : -1), CIRCUITS.length) });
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
    else if (document.hidden) engine.current?.resetFrameClock();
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
    room, quitRace, pet, togglePets, loadingTrack: previewTrack.loading,
    ready, error, fps, phase, track, choice, record, stats, result, round, more, showResults, audio, touch, fullscreen, settings, paint, previewPaint,
    select, cycleKart, firing, toggleJets, guide, setGuide, toggleScreen, pause, start, firstRace, advance, garage,
    changeCamera: () => engine.current?.switchCamera(),
    reset: () => engine.current?.resetCar(),
    press: (id: number, action?: Action, strength?: number) => engine.current?.input.press(id, action, strength),
    detail, inspect,
    frameKeys: (bounds: DOMRect[]) => {
      if (engine.current) engine.current.stage.keyBounds = bounds;
    },
    frameGarage: (frame?: GarageFrame) => {
      if (engine.current) engine.current.stage.garageFrame = frame;
    },
    orbit: (dx: number, dy: number, scale: number) => {
      const stage = engine.current?.stage;
      if (!stage) return;
      if (detail) stage.viewer.adjust(dx,dy,scale);
      else stage.orbit -= dx * 0.012;
    },
  };
}

export type Game = ReturnType<typeof useKart>;
