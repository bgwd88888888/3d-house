import type { NetworkInterfaceInfo } from "node:os";
import { isLanAddress } from "../../lib/kart/online/lan";
import { roomCode } from "../../lib/kart/online/roomCode";
import { checkInvite } from "./probe";

type Interfaces = Record<string, Pick<NetworkInterfaceInfo, "address" | "family" | "internal">[] | undefined>;

export function lanAddress(interfaces: Interfaces, preferred?: string) {
  const candidates = Object.entries(interfaces).flatMap(([name, entries]) =>
    (entries ?? []).filter(entry => entry.family === "IPv4" && !entry.internal && isLanAddress(entry.address))
      .map(entry => ({ name, address: entry.address })));
  if (preferred) {
    if (!candidates.some(entry => entry.address === preferred)) throw new Error("KART_LAN_IP 必须是本机已连接的内网 IPv4 地址。");
    return preferred;
  }
  const physical = candidates.filter(entry => /^(en|eth|wlan|wlp|wlx|wi-fi|ethernet)/i.test(entry.name));
  const host = physical.find(entry => entry.name === "en0") ?? physical[0];
  if (!host) throw new Error("未找到局域网地址。请连接 Wi-Fi 或网线，或用 KART_LAN_IP 指定本机内网地址。");
  return host.address;
}

export async function showLanInvite(link: string, signal: AbortSignal) {
  await checkInvite(link, AbortSignal.any([signal, AbortSignal.timeout(8000)]));
  if (signal.aborted) return;
  console.log("\n局域网房间已就绪 · 保持 Mac 唤醒，按 Ctrl+C 关闭房间。");
  console.log("同一 Wi-Fi 下扫码或打开邀请链接，第一位加入的车手是房主。");
  if (process.stdout.isTTY) {
    const code = roomCode(link).createASCII(1, 4);
    console.log("\x1b[97;40m" + code + "\x1b[0m");
  }
  console.log("局域网邀请链接\n" + link);
}
