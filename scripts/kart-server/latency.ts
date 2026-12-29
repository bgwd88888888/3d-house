import { randomBytes } from "node:crypto";

const TIMEOUT = 10000;

// One outstanding WebSocket ping per peer. Never accept a client-supplied clock.
export class LatencyProbe {
  private token?: Buffer;
  private sentAt = 0;
  millis: number | null = null;

  ping(now: number) {
    if (this.token) {
      const age = now - this.sentAt;
      if (age >= 2000) this.millis = null;
      return age >= TIMEOUT ? "timeout" : undefined;
    }
    this.sentAt = now;
    this.token = randomBytes(8);
    return this.token;
  }

  pong(payload: Buffer, now: number) {
    if (!this.token?.equals(payload)) return;
    const elapsed = now - this.sentAt;
    if (elapsed < 0 || elapsed >= TIMEOUT) return;
    this.millis = Math.max(1, Math.round(elapsed));
    this.token = undefined;
  }
}
