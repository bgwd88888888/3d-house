import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

export function quickTunnel(local: string, ready: (origin: string) => void, fail: (message: string) => void) {
  const child = spawn("cloudflared", ["tunnel", "--no-autoupdate", "--url", local], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  let origin = "";
  let connected = false;
  let announced = false;
  let detail = "";
  const timeout = setTimeout(() => fail("临时隧道连接超时，请检查网络后重试。" + detail), 120000);
  for (const input of [child.stderr, child.stdout]) {
    createInterface({ input }).on("line", line => {
      const url = line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/)?.[0];
      if (url) origin = url;
      if (line.includes("Registered tunnel connection")) connected = true;
      if (/ ERR |failed to |error creating/i.test(line)) detail = "\n" + line;
      if (announced || !connected || !origin) return;
      clearTimeout(timeout);
      announced = true;
      ready(origin);
    });
  }
  child.once("error", () => fail("请先安装 cloudflared（brew install cloudflared）。"));
  child.once("exit", () => fail("临时隧道已关闭。" + detail));
  return () => {
    clearTimeout(timeout);
    if (child.exitCode === null) child.kill("SIGTERM");
  };
}
