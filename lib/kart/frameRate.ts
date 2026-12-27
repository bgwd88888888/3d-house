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
    if (elapsed < 600) return;
    const fps = Math.round(this.frames * 1000 / elapsed);
    this.since = now;
    this.frames = 0;
    return fps;
  }
}
