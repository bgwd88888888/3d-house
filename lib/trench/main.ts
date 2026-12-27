import { DefaultLoadingManager } from "three";
import { Battle } from "./battle/battle";
import { createWorld, type Quality } from "./view/renderer";
import { createHud } from "./ui/hud";
import { byId, createMenu } from "./ui/menu";
import { readPreferences } from "./ui/preferences";
import { createControls } from "./ui/controls";
import { createSound } from "./sound";

declare const TRENCH_ASSETS: Record<string, string> | undefined;
const asset = (path: string) => typeof TRENCH_ASSETS === "undefined" ? path : TRENCH_ASSETS[path] ?? path;
DefaultLoadingManager.setURLModifier(asset);
const prefs = readPreferences();
const hud = createHud(byId("hud"));
const controls = createControls(byId("game"), () => playing ? game : undefined, pause, () => prefs.sensitivity / 100);
const menu = createMenu(prefs, {start, resume, pause, home, settings});
const startButton = byId<HTMLButtonElement>("start");
const status = byId("loading");
let world: ReturnType<typeof createWorld>;
let audio: ReturnType<typeof createSound> | undefined;
let game: Battle;
let playing = false, last = 0, accumulator = 0, frames = 0, seconds = 0, fps = 0, pending = 0;

let appliedQuality: Quality | undefined;

function redraw() {
  if (!playing && game) {
    world.draw(game, 0);
    hud.draw(game, 0, prefs.fps ? fps : 0);
  }
}

function settings() {
  if (world && appliedQuality !== prefs.quality) {
    appliedQuality = prefs.quality;
    world.quality(prefs.quality);
    redraw();
  }
  audio?.volume(prefs.volume / 100);
}

function stop() {
  playing = false;
  cancelAnimationFrame(pending);
  controls.clear();
  audio?.setActive(false);
}

function pause() {
  if (!playing) return;
  stop();
  menu.pause();
}

function home() {
  stop();
  menu.show();
}

function resume() {
  menu.hide();
  controls.clear();
  controls.lock();
  playing = true;
  audio?.setActive(true);
  last = performance.now();
  accumulator = frames = seconds = 0;
  pending = requestAnimationFrame(tick);
}

function start() {
  if (!world || playing) return;
  game = new Battle({mode: prefs.mode, allies: prefs.allies, difficulty: prefs.difficulty});
  world.reset();
  appliedQuality = undefined;
  hud.reset();
  if (!audio) {
    try { audio = createSound(asset); } catch { /* AudioContext can be disabled by browser policy. */ }
  }
  settings();
  resume();
}

function tick(now: number) {
  if (!playing) return;
  const delta = (now - last) / 1000;
  const dt = Math.max(0, Math.min(delta, .1));
  last = now;
  frames++;
  seconds += delta;
  if (seconds >= .7) { fps = Math.round(frames / seconds); frames = seconds = 0; }
  world.adapt(delta);
  accumulator += dt;
  while (accumulator >= 1 / 90) {
    game.step(1 / 90, controls.keys);
    controls.keys.tap = false;
    accumulator -= 1 / 90;
  }
  for (const e of game.events) { world.event(e); hud.cue(e); audio?.event(e); }
  game.events.length = 0;
  world.draw(game, dt);
  hud.draw(game, dt, prefs.fps ? fps : 0);
  if (game.finished) {
    stop();
    menu.finish(game);
    return;
  }
  pending = requestAnimationFrame(tick);
}

startButton.disabled = true;
status.textContent = "正在准备战场…";
window.addEventListener("resize", () => {
  hud.resize();
  world?.resize();
  redraw();
});
const canvas = byId<HTMLCanvasElement>("world");
canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); pause(); });
requestAnimationFrame(() => {
  try {
    const failed: string[] = [];
    DefaultLoadingManager.onError = url => failed.push(url);
    DefaultLoadingManager.onLoad = () => {
      const warmup = new Battle({mode: "campaign", difficulty: 1, allies: 2});
      world.draw(warmup, 0);
      startButton.disabled = false;
      status.textContent = failed.length ? "部分贴图加载失败，可刷新页面重试。" : "";
    };
    world = createWorld(canvas);
    settings();
  } catch (error) {
    status.textContent = "战场初始化失败，请使用开启硬件加速、支持 WebGL 2 的浏览器。";
    console.error(error);
  }
});
