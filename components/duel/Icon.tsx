const paths = {
  audio: "M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14",
  muted: "M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5",
  keys: "M2 5h20v14H2z M6 9h.3m3.6 0h.3m3.6 0h.3m3.6 0h.3M6 12h.3m3.6 0h.3m3.6 0h.3m3.6 0h.3M8 15h8",
  expand: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  shrink: "M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4",
  pause: "M6 4h3v16H6zM15 4h3v16h-3z",
  close: "M5 5l14 14M19 5 5 19",
  dice: "M12 1.8 22.2 12 12 22.2 1.8 12Z M12 6.5v.5M12 11.75v.5M12 17v.5M6.6 11.75v.5M17.4 11.75v.5",
  mountain: "M1.5 19 9 5l5 9 3-6 6 11z M6 11l3 2 3-2",
  versus: "M3 3l4 1 12 12-3 3L4 7z M14 21l7-7m-3.5 3.5 4 4 M21 3l-4 1-3 3 3 3 3-3z M7 14l-2 2 3 3 2-2M3 14l7 7M6.5 17.5l-4 4",
  solo: "M12 3 4 6l1 8q2 4 7 7 5-3 7-7l1-8z M8 10l4 3 4-3",
  enter: "M21 5v10H4m5-5-5 5 5 5",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 11v5 M12 8v.1",
};

export function Icon({name}: {name: keyof typeof paths}) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
