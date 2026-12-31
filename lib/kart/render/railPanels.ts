import type { CircuitId } from "../circuits";
import { canvasMap, randomSource } from "./geometry";

type Canvas = CanvasRenderingContext2D;
const badge: Record<CircuitId, string> = {
  bay: "AZURE", mesa: "EMBER", metro: "NEON", maple: "MAPLE", frost: "FROST", lantern: "LANTERN",
  bayan: "BAYAN", abyss: "TIDE", celestial: "SKY", caldera: "MAGMA", ruins: "TEMPLE", orbit: "ORBIT",
};

function motif(c: Canvas, id: CircuitId, ink: string) {
  c.strokeStyle = ink;
  c.lineWidth = 5;
  c.lineJoin = "round";
  for (let line = 0; line < 3; line++) {
    c.globalAlpha = .85 - .23 * line;
    c.beginPath();
    for (let x = 0; x <= 1024; x += 4) {
      const t = x * Math.PI / 256;
      let y;
      if (id === "bay" || id === "abyss") y = Math.sin(t) * 18 + Math.sin(3*t) * 6;
      else if (id === "metro" || id === "orbit") y = Math.round(Math.sin(t * 2)) * 15;
      else if (id === "lantern" || id === "celestial") y = 31 * Math.abs(Math.cos(t)) - 18;
      else if (id === "ruins" || id === "maple") y = Math.cos(2*t) * 17 + Math.cos(5*t) * 9;
      else y = 28 * Math.asin(Math.sin(t * 1.5)) * .55 + 10 * Math.asin(Math.sin(3*t));
      c.lineTo(x, 48 + 13 * line + y);
    }
    c.stroke();
  }
  c.globalAlpha = 1;
}

function servicePanel(c: Canvas, ink: string, trim: string, variant: number) {
  const grad = c.createLinearGradient(0, 0, 0, 128);
  for (const [y, color] of [[0, "#c4d4e0"], [.1, ink], [.65, "#182236"], [.82, ink], [1, "#111827"]] as const) {
    grad.addColorStop(y, color);
  }
  c.fillStyle = grad;
  c.fillRect(0, 0, 1024, 128);
  c.fillStyle = trim;
  c.fillRect(0, 11, 1024, 6);
  c.fillRect(0, 100, 1024, 4);
  for (const x of [0, 512]) {
    if (variant === 2) {
      c.fillStyle = "#0c1525";
      c.fillRect(x + 28, 33, 452, 48);
      c.fillStyle = "#c8d0d8";
      c.fillRect(x + 31, 80, 446, 3);
      for (let i = 0; i < 10; i++) {
        c.fillStyle = i === 0 ? "#fffde2" : i < 3 ? trim : "#49556b";
        c.fillRect(x + 54 + i * 42, 45, 27, 24);
      }
    }
    c.fillStyle = "#12192a";
    c.fillRect(x, 0, 14, 128);
    c.fillStyle = "#aebac7";
    c.fillRect(x + 4, 0, 4, 112);
    for (const y of [23, 86]) {
      c.fillStyle = "#101325";
      c.fillRect(x + 11, y, 10, 9);
      c.fillStyle = "#dce7ea";
      c.fillRect(x + 12, y, 7, 5);
    }
  }
}

// The atlas stretches along forty metres of rail in a single road strip.
export function railPanels(id: CircuitId, ink: string, trim: string, original: (c: Canvas) => void) {
  return canvasMap(4096, 128, c => {
    const rand = randomSource(514 + id.charCodeAt(0));
    c.save();
    original(c);
    c.restore();
    for (let i = 1; i < 4; i++) {
      c.save();
      c.translate(i * 1024, 0);
      servicePanel(c, ink, trim, i);
      if (i === 1) motif(c, id, trim);
      if (i === 3) {
        c.font = "italic 900 72px Arial";
        c.textAlign = "center";
        c.fillStyle = "#f1f7f8";
        c.fillText(badge[id], 264, 84, 409);
        c.fillStyle = trim;
        for (let j = 0; j < 6; j++) {
          const x = 568 + j * 73;
          c.beginPath();
          c.moveTo(x, 81); c.lineTo(x + 33, 33); c.lineTo(x + 69, 33); c.lineTo(x + 36, 81);
          c.fill();
        }
      }
      c.restore();
    }
    for (let i = 0; i < 2100; i++) {
      c.fillStyle = i % 3 ? "#07132b45" : "#fcffff57";
      c.fillRect(rand() * 4096, 123 - rand() ** 2 * 111, 1 + 21 * rand() ** 4, rand() * 2);
    }
    const shade = c.createLinearGradient(0, 83, 0, 128);
    shade.addColorStop(0, "#03081800");
    shade.addColorStop(1, "#030818af");
    c.fillStyle = shade;
    c.fillRect(0, 83, 4096, 45);
  });
}
