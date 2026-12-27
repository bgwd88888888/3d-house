const tunnelHost = /^[a-z0-9-]+\.trycloudflare\.com$/;

export function invitation(origin: string, key: string, site?: string) {
  const url = new URL(site || origin);
  if (site) url.searchParams.set("server", new URL(origin).hostname);
  url.hash = new URLSearchParams({ room: key }).toString();
  return url.href;
}

export function readInvitation(href: string) {
  const url = new URL(href);
  const key = new URLSearchParams(url.hash.slice(1)).get("room");
  if (!key || !/^[A-Za-z0-9_-]{32}$/.test(key)) return;
  const host = url.searchParams.get("server") ?? url.host;
  const local = host === url.host && url.protocol === "http:" && ["127.0.0.1", "localhost"].includes(url.hostname);
  if (!local && !tunnelHost.test(host)) return;
  return { href, socket: (local ? "ws://" : "wss://") + host + "/room", protocol: "kart." + key };
}
