import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import type { RequestListener } from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { gzipSync } from "node:zlib";

const bundle = "out/qqcar-online.zip";
const sources = [
  "app/kart", "app/layout.tsx", "app/globals.css", "components/kart", "hooks/kart", "lib/kart",
  "public/games/kart", "package.json", "tsconfig.json", "postcss.config.mjs", "scripts/pack-kart.mjs",
];
const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".woff2": "font/woff2", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".png": "image/png", ".ico": "image/x-icon", ".avif": "image/avif", ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
};

function changed(path: string, stamp: number): boolean {
  const stats = statSync(path);
  if (stats.mtimeMs > stamp) return true;
  return stats.isDirectory() && readdirSync(path).some(name => changed(join(path, name), stamp));
}

export function prepareSite(): RequestListener {
  const stamp = existsSync(bundle) ? statSync(bundle).mtimeMs : 0;
  if (!stamp || sources.some(path => changed(path, stamp))) {
    console.log("正在准备联机版游戏，后续启动会复用这个版本…");
    execFileSync(process.execPath, ["scripts/pack-kart.mjs", "--online"], { stdio: "inherit" });
  }
  const folder = mkdtempSync(join(tmpdir(), "kart-site-"));
  const files = new Map<string, { body: Buffer; contentType: string; gzip?: Buffer }>();
  try {
    execFileSync("unzip", ["-q", bundle, "-d", folder]);
    // Resolve requests against the packed game only. Never serve the repo or a development server.
    for (const file of readdirSync(folder, { recursive: true, encoding: "utf8" })) {
      if (!/^(index\.html$|icon\.svg$|_next\/static\/|games\/kart\/)/.test(file)) continue;
      const ext = extname(file);
      const contentType = mime[ext];
      if (!contentType) continue;
      const body = readFileSync(join(folder, file));
      files.set("/" + file, { body, contentType, gzip: contentType.startsWith("text/") ? gzipSync(body) : undefined });
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  if (!files.has("/index.html")) throw new Error("联机页面缺失，请重新打包。");
  return (req, res) => {
    const path = req.url?.split("?")[0];
    const file = files.get(path === "/" ? "/index.html" : path || "");
    if (!file || (req.method !== "GET" && req.method !== "HEAD")) {
      res.writeHead(404).end();
      return;
    }
    const zipped = file.gzip && /\bgzip\b/.test(req.headers["accept-encoding"] || "");
    if (zipped) res.setHeader("Content-Encoding", "gzip");
    res.setHeader("Vary", "Accept-Encoding");
    res.setHeader("Content-Type", file.contentType);
    res.setHeader("Cache-Control", path?.startsWith("/_next/") ? "public,max-age=31536000,immutable" : "no-cache");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    const body = zipped ? file.gzip! : file.body;
    if (file.contentType.startsWith("audio/")) {
      res.setHeader("Accept-Ranges", "bytes");
      const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      if (range) {
        const start = Number(range[1]);
        const end = Math.min(Number(range[2] || body.length - 1), body.length - 1);
        if (start > end) {
          res.writeHead(416, { "Content-Range": "bytes */" + body.length }).end();
          return;
        }
        res.writeHead(206, {
          "Content-Range": "bytes " + start + "-" + end + "/" + body.length,
          "Content-Length": end - start + 1,
        }).end(body.subarray(start, end + 1));
        return;
      }
    }
    res.setHeader("Content-Length", body.length);
    res.end(body);
  };
}
