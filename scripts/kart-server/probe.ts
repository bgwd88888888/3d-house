import { once } from "node:events";
import { get as httpGet, type IncomingMessage } from "node:http";
import { get as httpsGet } from "node:https";
import { setTimeout as wait } from "node:timers/promises";
import { WebSocket } from "ws";
import { readInvitation } from "../../lib/kart/online/invite";

export async function checkInvite(href: string, signal: AbortSignal) {
  const invite = readInvitation(href);
  if (!invite) throw new Error("无法识别房间地址。");
  const page = new URL(href);
  page.hash = "";
  // The first system DNS lookup for a new Quick Tunnel can outlast fetch's connection timeout.
  const get = page.protocol === "https:" ? httpsGet : httpGet;
  const response = await new Promise<IncomingMessage>((resolve, reject) => {
    get(page, { signal: AbortSignal.any([signal, AbortSignal.timeout(45000)]) }, resolve).on("error", reject);
  });
  let html = "";
  for await (const chunk of response) html += chunk;
  if (response.statusCode !== 200 || !html.includes("VOLT KART")) throw new Error("游戏页面暂不可用，HTTP " + response.statusCode);
  const socket = new WebSocket(invite.socket, invite.protocol, { origin: page.origin, handshakeTimeout: 30000 });
  socket.on("error", () => socket.terminate());
  try {
    await once(socket, "open", { signal });
  } finally {
    socket.close();
  }
}

export async function waitForInvite(href: string, signal: AbortSignal) {
  for (let i = 0; i < 4; i++) {
    try {
      await checkInvite(href, signal);
      return;
    } catch (error) {
      if (signal.aborted || i === 3) throw error;
      const reason = error instanceof Error ? error.message : "连接失败";
      console.log("正在等待临时域名生效，将自动重试（" + reason + "）");
      await wait(2500, undefined, { signal });
    }
  }
}
