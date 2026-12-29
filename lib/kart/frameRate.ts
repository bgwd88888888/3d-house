const FRAME_MS = 1000 / 60;

export function frameDelta(now: number, previous?: number) {
  return previous === undefined ? 0 : Math.min((now - previous) / 1000, 0.15);
}

export class RenderClock {
  private last?: number;
  private next = 0;

  reset() {
    this.last = undefined;
  }

  advance(now: number) {
    // Allow 1 ms of timestamp rounding on 60 Hz displays.
    if (this.last !== undefined && now + 1 < this.next) return;
    const dt = frameDelta(now, this.last);
    // Keep the deadline between refreshes on 90/144 Hz screens. Drop missed frames after a stall.
    if (this.last === undefined || now - this.next >= FRAME_MS) this.next = now;
    this.next += FRAME_MS;
    this.last = now;
    return dt;
  }
}

// Measure submitted frames in wall time, independent of the 120 Hz physics clock.
export class FrameRate {
  private since = 0;
  private frames = 0;

  sample(now: number, restart: boolean) {
    if (restart) {
      this.frames = 0;
      this.since = now;
      return;
    }
    this.frames++;
    const elapsed = now - this.since;
    // A full second spans whole refresh cycles even on 90 and 144 Hz screens.
    if (elapsed < 1000) return;
    const fps = Math.round(this.frames * 1000 / elapsed);
    this.since = now;
    this.frames = 0;
    return fps;
  }
}
