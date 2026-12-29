import { randomBytes } from "node:crypto";
import { networkInterfaces } from "node:os";
import { invitation } from "../../lib/kart/online/invite";
import { lanAddress, showLanInvite } from "./lan";
import { waitForInvite } from "./probe";
import { createKartServer } from "./server";
import { prepareSite } from "./site";
import { quickTunnel } from "./tunnel";

const lan = process.argv.includes("--lan");
const localOnly = process.argv.includes("--local");
if (lan && localOnly) throw new Error("局域网模式与仅本机模式不能同时使用。");
const host = lan ? lanAddress(networkInterfaces(), process.env.KART_LAN_IP) : "127.0.0.1";
const site = !lan && !localOnly && process.env.KART_SITE ? new URL(process.env.KART_SITE) : undefined;
if (site && site.protocol !== "https:") throw new Error("KART_SITE 必须使用 HTTPS。");
const key = randomBytes(24).toString("base64url");
const origins = new Set<string>();
const server = createKartServer(prepareSite(), key, origins);
const checks = new AbortController();
let stopTunnel: (() => void) | undefined;
let stopping = false;

function stop(message?: string) {
  if (stopping) return;
  stopping = true;
  if (message) {
    console.error(message);
    process.exitCode = 1;
  }
  checks.abort();
  stopTunnel?.();
  server.close();
}

process.once("SIGINT", () => stop());
process.once("SIGTERM", () => stop());
process.once("SIGHUP", () => stop());
server.http.once("error", (error: NodeJS.ErrnoException) => {
  if (!lan || error.code !== "EADDRINUSE") return stop(error.message);
  server.http.once("error", reason => stop(reason.message));
  server.http.listen(0, host);
});
server.http.once("listening", () => {
  const address = server.http.address();
  if (!address || typeof address === "string") return stop("无法获取本机端口。");
  const local = `http://${host}:${address.port}`;
  origins.add(local);
  console.log("\nVOLT KART  /  2–8 人竞速");
  if (lan) {
    showLanInvite(invitation(local, key), checks.signal).catch(error => stop("局域网自检失败，请检查网络。\n" + String(error)));
    return;
  }
  if (localOnly) {
    console.log("仅本机测试  " + invitation(local, key));
    return;
  }
  console.log("正在连接 Cloudflare 临时隧道，首次连接可能需要一两分钟…");
  stopTunnel = quickTunnel(local, async origin => {
    origins.add(origin);
    if (site) origins.add(site.origin);
    console.log("正在检查公网游戏页面和联机连接（" + new URL(origin).hostname + "）…");
    const direct = invitation(origin, key);
    try {
      await waitForInvite(direct, checks.signal);
    } catch (error) {
      return stop("无法通过公网访问房间。请确认本机网络能访问 trycloudflare.com 后重新启动。\n" + String(error));
    }
    if (stopping) return;
    console.log("\n发给同事的邀请链接\n" + direct);
    if (site) console.log("\n已更新联机版的站点也可使用\n" + invitation(origin, key, site.href));
    console.log("\n第一位加入的车手是房主。保持本机唤醒，按 Ctrl+C 关闭房间。\n");
  }, stop);
});
// Keep the same browser storage origin on repeat visits when the port is free.
server.http.listen(lan ? 8787 : 0, host);
