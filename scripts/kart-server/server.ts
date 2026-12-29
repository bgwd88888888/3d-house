import { createServer, type RequestListener } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { parseCommand } from "./commands";
import { LatencyProbe } from "./latency";
import { KartRoom, type Peer } from "./room";

export function createKartServer(site: RequestListener, key: string, origins: Set<string>) {
  const http = createServer(site);
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false });
  const room = new KartRoom();

  http.on("upgrade", (request, socket, head) => {
    if (request.url !== "/room" || !origins.has(request.headers.origin ?? "") ||
        request.headers["sec-websocket-protocol"] !== "kart." + key || sockets.clients.size >= 16) {
      socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
      return;
    }
    sockets.handleUpgrade(request, socket, head, ws => sockets.emit("connection", ws));
  });

  const probes = new Map<WebSocket, LatencyProbe>();
  sockets.on("connection", (ws: WebSocket) => {
    const probe = new LatencyProbe();
    probes.set(ws, probe);
    const peer: Peer = {
      get latency() { return probe.millis; },
      send(update) {
        if (ws.readyState !== WebSocket.OPEN || ((update.type === "frame" || update.type === "latency") && ws.bufferedAmount > 64000)) return;
        ws.send(JSON.stringify(update));
      },
      reject(message) {
        peer.send({ type: "error", message });
        ws.close(1008, "Room unavailable");
      },
    };
    const timeout = setTimeout(() => ws.terminate(), 10000);
    let windowAt = performance.now();
    let messages = 0;
    ws.on("message", (raw, binary) => {
      if (ws.readyState !== WebSocket.OPEN) return;
      const now = performance.now();
      if (now - windowAt >= 1000) {
        windowAt = now;
        messages = 0;
      }
      if (binary || ++messages > 150) return ws.close(1008, "Invalid traffic");
      const command = parseCommand(raw.toString());
      if (!command) return peer.reject("无效的车手信息或操作，请重新加入。");
      if (command.type === "join") clearTimeout(timeout);
      room.receive(peer, command, now);
    });
    ws.on("pong", payload => probe.pong(payload, performance.now()));
    ws.on("error", () => ws.terminate());
    ws.on("close", () => {
      clearTimeout(timeout);
      probes.delete(ws);
      room.leave(peer);
    });
    ws.ping(probe.ping(performance.now()));
  });

  const timer = setInterval(() => room.tick(performance.now()), 1000 / 60);
  const heartbeat = setInterval(() => {
    for (const [ws, probe] of probes) {
      if (ws.readyState !== WebSocket.OPEN) continue;
      const payload = probe.ping(performance.now());
      if (payload === "timeout") ws.terminate();
      else if (payload) ws.ping(payload);
    }
    room.broadcastLatency();
  }, 1000);

  function close() {
    clearInterval(timer);
    clearInterval(heartbeat);
    for (const ws of sockets.clients) ws.terminate();
    sockets.close();
    http.close();
    http.closeAllConnections();
  }
  return { http, close };
}
