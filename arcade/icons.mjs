const paths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  heart: '<path d="M20.6 5.5a5.5 5.5 0 0 0-7.8 0l-.8.8-.8-.8a5.5 5.5 0 0 0-7.8 7.8L12 21.5l8.6-8.2a5.5 5.5 0 0 0 0-7.8Z"/>',
  clock: '<circle cx="12" cy="12" r="9.3"/><path d="M12 6.6V12l4 2.5"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/>',
  shuffle: '<path d="M3 6h2.5c5 0 7 12 13 12H21m-3-3 3 3-3 3M3 18h2.5q2 0 4.2-3.2M14.2 9Q16 6 18.5 6H21m-3-3 3 3-3 3"/>',
  play: '<path d="M6 4.8q0-2.6 2.2-1.3l12 7.2q2.2 1.3 0 2.6l-12 7.2Q6 21.8 6 19.2Z" fill="currentColor" stroke="none"/>',
  info: '<circle cx="12" cy="12" r="9.4"/><path d="M12 16.6V11m0-3.5v.1" stroke-width="2.4"/>',
  back: '<path d="m14.5 6-6 6 6 6"/>',
  next: '<path d="m9.5 6 6 6-6 6"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  pad: '<path d="M8 5h8q4 0 5 6l1 6q0 4-4 1l-2-2H8l-2 2q-4 3-4-1l1-6q1-6 5-6Z"/><path d="M6 10.5h4m-2-2v4m7 0h.1M17 9h.1"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  link: '<path d="M10 13.5a4.4 4.4 0 0 0 6.6.1l3.1-3.1A4.4 4.4 0 0 0 13.5 4l-2 2m2.5 4.5a4.4 4.4 0 0 0-6.6-.1l-3.1 3.1A4.4 4.4 0 0 0 10.5 20l2-2"/>',
  cup: '<path d="M7 4h10v5c0 4-2 6-5 6s-5-2-5-6ZM7 6H3q0 6 5 6m9-6h4q0 6-5 6m-4 3v5m-4 0h8"/>',
};
export function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}
