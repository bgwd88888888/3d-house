const paths = {
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9a2.8 2.8 0 1 1 4.4 2.3Q12 12 12 14m0 2.5v.2"/>',
  volume: '<path d="M3 9h4l5-4v14l-5-4H3zm12 0q3 3 0 6m3-9q6 6 0 12"/>',
  muted: '<path d="M3 9h4l5-4v14l-5-4H3zm13 1 5 5m0-5-5 5"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',
  settings: '<path d="m10 2-.7 2.4-2 .9-2.3-.9-2.4 4 1.9 1.7v3.8l-1.9 1.7 2.4 4 2.3-.9 2 .9L10 22h4l.7-2.4 2-.9 2.3.9 2.4-4-1.9-1.7v-3.8l1.9-1.7-2.4-4-2.3.9-2-.9L14 2z"/><circle cx="12" cy="12" r="3"/>',
  team: '<circle cx="10" cy="8" r="3.3"/><path d="M3 20v-2c0-6 14-6 14 0v2M16 5q5 3 0 6m2 3q4 1 3 5"/>',
  target: '<circle cx="12" cy="12" r="8"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5M12 12v.2" />',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
  weapon: '<path fill="currentColor" stroke="none" d="m0 9 5-1h3V6h5v2h6v1h5v1.6h-6l-1.6 1.7h-3l1.8 4.5-3 .9-1.6-5.2h-2l-1.4 4.7-2.7-.7 1-4.1H4L0 15z"/>',
  rank: '<path fill="currentColor" stroke="none" d="m2 5 10 5 10-5v4l-10 5L2 9zm0 7 10 5 10-5v4l-10 5-10-5z"/>',
  down: '<path d="m6 9 6 6 6-6"/>', chevron: '<path d="m9 5 7 7-7 7"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zm6-3v15m6-12v15"/>',
  shuffle: '<path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-4-4 4 4-4 4"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  go: '<path fill="currentColor" stroke="none" d="M2 5h5l5 7-5 7H2l5-7zm9 0h5l5 7-5 7h-5l5-7z"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>', check: '<path stroke-width="3" d="m4 12 5 5L20 6"/>',
  pause: '<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  cross: '<circle cx="12" cy="12" r="6"/><path d="M12 1v8m0 6v8M1 12h8m6 0h8"/>',
  jump: '<path d="m5 10 7-7 7 7m-7-7v14m-9 4h18"/>',
  reload: '<path d="M4 8a9 9 0 1 1 0 8M4 3v6h6"/>',
  frag: '<path d="M9 6h6l2 3c6 15-16 15-10 0zM10 6V3h6l5 6M6 13h12M12 7v13"/>',
  crouch: '<circle cx="15" cy="5" r="2"/><path d="M18 10h-6l-5 5 8 1-3 5M7 15l2-6 3-1"/>'
}
export function icon(key: keyof typeof paths) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[key]+'</svg>'
}
export function icons() {
  document.querySelectorAll<HTMLElement>("[data-icon]").forEach(node => {
    node.innerHTML = icon(node.dataset.icon as keyof typeof paths)
  })
}
