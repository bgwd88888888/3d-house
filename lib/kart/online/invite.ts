import { isLanAddress } from "./lan";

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
  if (url.username || url.password) return;
  const protocol = "kart." + key;
  if (url.protocol === "http:") {
    // LAN invites must use the exact origin that served the game, including its port.
    const lan = isLanAddress(url.hostname);
    if (url.searchParams.has("server") || (!lan && !["127.0.0.1", "localhost"].includes(url.hostname))) return;
    return { href: invitation(url.origin, key), socket: "ws://" + url.host + "/room", protocol, lan };
  }
  const host = url.searchParams.get("server") ?? url.host;
  if (url.protocol !== "https:" || !tunnelHost.test(host)) return;
  return { href, socket: "wss://" + host + "/room", protocol, lan: false };
}
