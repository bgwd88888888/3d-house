const paths = {
  sound: "M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8M18 5q7 7 0 14",
  muted: "M11 4 5 9H2v6h3l6 5z M16 9l6 6m0-6-6 6",
  music: "M9 17V5l12-2v12M9 9l12-2M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  quiet: "M9 17v-6m0-6 12-2v11M14 8l7-1M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M3 3l18 18",
  settings: "M10 2h4l.6 2.4 2 .9 2.2-1.1 2.1 3.6-1.7 1.8v4.8l1.7 1.8-2.1 3.6-2.2-1.1-2 .9L14 22h-4l-.6-2.4-2-.9-2.2 1.1-2.1-3.6 1.7-1.8V9.6L3.1 7.8l2.1-3.6 2.2 1.1 2-.9z M15.6 12a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 0 1 7.2 0",
  expand: "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
  shrink: "M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6",
  left: "m15 5-7 7 7 7", right: "m9 5 7 7-7 7", back: "M20 12H4m7-7-7 7 7 7",
  go: "m4 5 7 7-7 7M13 5l7 7-7 7",
  clock: "M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 6V2M9 2h6M12 14l4-4M18 8l2-2",
  cup: "M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 8 5 7m11-7h4q0 8-5 7m-5 3v5m-4 1h8",
  flag: "M4 21V4q4-3 8 0t8 0v10q-4 3-8 0t-8 0M4 9q4-3 8 0t8 0M12 4v10",
  play: "M6 4v16l13-8z",
  pause: "M8 5v14M16 5v14", close: "m5 5 14 14M5 19 19 5",
  camera: "M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  reset: "M3 12a9 9 0 1 0 3-6M3 3v6h6",
  bolt: "M14 2 4 14h7l-1 8 10-12h-7z",
  brake: "M5 4a11 11 0 0 0 0 16M19 4a11 11 0 0 1 0 16M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 9v3M12 15h.01",
  rotate: "M6 8C0 9 0 15 7 16h10q5 0 5-4 0-3-4-4M6 13l-3 3 3 3M9 5h6v7H9z",
  check: "m5 12 4 4L20 5", enter: "M20 5v10H4m5-5-5 5 5 5",
  box: "M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10",
  shield: "M12 2 4 5v6q0 7 8 11 8-4 8-11V5z",
  seeker: "M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 2v5m0 10v5M2 12h5m10 0h5M12 12h.01",
  pulse: "M2 12h5l3-9 4 18 3-9h5",
  paint: "M4 3h15v7H4zM19 6h3v7H12v3m-1 0h2v6h-2z",
};

export type Glyph = keyof typeof paths;
export function Icon({ name, size = 20 }: { name: Glyph; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === "pause" ? 4 : 2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={paths[name]} />
    </svg>
  );
}
