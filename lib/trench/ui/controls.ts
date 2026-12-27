import type { Battle } from "../battle/battle";
import { blankInput, type Weapon } from "../battle/rules";

export function createControls(surface: HTMLElement, current: () => Battle | undefined, pause: () => void, sensitivity: () => number) {
  const keys = blankInput();
  const held = new Set<string>();
  let pointer = -1, lastX = 0, lastY = 0, locked = false;
  const fingers = new Map<number, string>();
  const touch = matchMedia("(pointer:coarse)").matches;
  function lock() {
    if (!touch && surface.requestPointerLock && !document.pointerLockElement) {
      try { surface.requestPointerLock()?.catch(() => {}); }
      catch { /* Mouse movement also works without capture. */ }
    }
  }
  function clear() {
    Object.assign(keys, blankInput());
    held.clear();
    fingers.clear();
    pointer = -1;
    document.querySelectorAll("#touch .on").forEach(button => button.classList.remove("on"));
    if (document.pointerLockElement === surface) document.exitPointerLock();
  }
  function move(dx: number, dy: number, isTouch = false) {
    const game = current();
    if (!game) return;
    const speed = (isTouch ? .00375 : .00185) * sensitivity() * game.fov / 58;
    game.look(dx * speed, -dy * speed);
  }
  function updateKeys() {
    const down = (...codes: string[]) => codes.some(code => held.has(code));
    keys.move = Number(down("KeyD", "ArrowRight", "moveRight")) - Number(down("KeyA", "ArrowLeft", "moveLeft"));
    keys.cover = down("Space", "KeyC", "cover");
    keys.fire = down("fire", "mouse");
    keys.aim = down("aim", "right", "KeyQ");
  }
  document.addEventListener("pointerlockchange", () => {
    const wasLocked = locked;
    locked = document.pointerLockElement === surface;
    if (wasLocked && !locked && current()) pause();
  });
  window.addEventListener("blur", () => { if (current()) pause(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && current()) pause(); });
  window.addEventListener("keydown", e => {
    const game = current();
    if (!game || e.ctrlKey || e.metaKey || e.altKey) return;
    if (["Space", "ArrowRight", "ArrowLeft", "Tab"].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    held.add(e.code);
    updateKeys();
    if (e.code === "Escape" || e.code === "KeyP") pause();
    if (/^Digit[123]$/.test(e.code)) game.select((Number(e.code.slice(-1)) - 1) as Weapon);
    if (e.code === "KeyG") game.support("grenade");
    if (e.code === "KeyF") game.support("air");
    if (e.code === "KeyR") game.refill();
  });
  window.addEventListener("keyup", e => { held.delete(e.code); updateKeys(); });
  surface.addEventListener("contextmenu", e => e.preventDefault());
  surface.addEventListener("wheel", e => {
    const game = current();
    if (!game || !e.deltaY || game.swap > .3) return;
    game.select(((game.weapon + Math.sign(e.deltaY) + 3) % 3) as Weapon);
  });
  document.addEventListener("mousemove", e => {
    if (!current() || (!locked && e.target !== surface)) return;
    // Some browsers warp the cursor on capture. Discard the synthetic jump.
    if (Math.abs(e.movementX) > 280 || Math.abs(e.movementY) > 200) return;
    move(e.movementX, e.movementY);
  });
  // A chord (aim held while firing) only dispatches pointerdown for its first button.
  surface.addEventListener("mousedown", e => {
    if (!current() || (e.target as HTMLElement).closest("button")) return;
    if (e.button === 0) { keys.tap = true; held.add("mouse"); lock(); }
    if (e.button === 2) held.add("right");
    updateKeys();
  });
  surface.addEventListener("pointerdown", e => {
    const game = current();
    const target = e.target as HTMLElement;
    if (!game || target.closest("#pause")) return;
    const action = target.dataset.act;
    if (e.pointerType === "mouse" && !action) return;
    e.preventDefault();
    keys.touch = true;
    target.setPointerCapture(e.pointerId);
    if (action) {
      if (action === "swap") game.select(((game.weapon + 1) % 3) as Weapon);
      if (action === "grenade" || action === "air") game.support(action);
      if (action === "reload") game.refill();
      if (action === "fire") keys.tap = true;
      if (action === "aim") {
        if (held.has(action)) held.delete(action); else held.add(action);
        target.classList.toggle("on", held.has(action));
      } else {
        fingers.set(e.pointerId, action);
        held.add(action);
      }
    }
    if ((!action || action === "fire") && pointer === -1) {
      pointer = e.pointerId; lastX = e.clientX; lastY = e.clientY;
    }
    updateKeys();
  });
  surface.addEventListener("pointermove", e => {
    if (pointer !== e.pointerId || !current()) return;
    move(e.clientX - lastX, e.clientY - lastY, true);
    lastX = e.clientX; lastY = e.clientY;
  });
  function release(e: PointerEvent) {
    if (e.pointerId === pointer) pointer = -1;
    const action = fingers.get(e.pointerId);
    if (action) { fingers.delete(e.pointerId); held.delete(action); }
    if (e.pointerType === "mouse") {
      if (!(e.buttons & 1)) held.delete("mouse");
      if (!(e.buttons & 2)) held.delete("right");
    }
    updateKeys();
  }
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  window.addEventListener("mouseup", e => {
    if (e.button === 0) held.delete("mouse");
    if (e.button === 2) held.delete("right");
    updateKeys();
  });
  return {lock, clear, keys};
}
