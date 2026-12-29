import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { WebSocket } from "ws";
import type { Update } from "../../lib/kart/online/protocol";
import { parseCommand } from "../../scripts/kart-server/commands";
import { LatencyProbe } from "../../scripts/kart-server/latency";
import { KartRoom, type Peer } from "../../scripts/kart-server/room";
import { createKartServer } from "../../scripts/kart-server/server";

test("latency is measured on the server using only the outstanding ping", () => {
  const probe = new LatencyProbe();
  const first = probe.ping(10);
  assert.ok(Buffer.isBuffer(first));
  probe.pong(Buffer.from("invalid"), 11);
  assert.equal(probe.millis, null);
  probe.pong(first, 22.8);
  assert.equal(probe.millis, 13);
  const second = probe.ping(1010);
  assert.ok(Buffer.isBuffer(second));
  probe.pong(first, 1011);
  assert.equal(probe.millis, 13);
  assert.equal(probe.ping(2010), undefined);
  assert.equal(probe.ping(3010), undefined);
  assert.equal(probe.millis, null);
  probe.pong(second, 11010);
  assert.equal(probe.ping(11010), "timeout");
  assert.equal(parseCommand('{"type":"latency","values":[1]}'), undefined);
});

test("a disconnected driver's grid slot is not reassigned until the next lobby", () => {
  const room = new KartRoom();
  let last: Update | undefined;
  const players = [9, 22, 71].map((latency, i): Peer => ({
    latency, reject: assert.fail,
    send: update => { if (i === 2) last = update; },
  }));
  for (const [i, peer] of players.entries()) {
    room.receive(peer, { type: "join", driver: { name: "R" + i, kart: 0, scheme: 0, racer: 0 } }, 0);
    if (i) room.receive(peer, { type: "ready", ready: true }, 0);
  }
  room.broadcastLatency();
  assert.deepEqual(last, { type: "latency", values: [9, 22, 71] });
  room.receive(players[0], { type: "start" }, 0);
  for (const player of players) room.receive(player, { type: "loaded" }, 0);
  room.leave(players[0]);
  assert.deepEqual(last, { type: "takeover", slot: 0 });
  room.broadcastLatency();
  assert.deepEqual(last, { type: "latency", values: [null, 22, 71] });
  for (let now = 200; now <= 400000 && last?.type !== "lobby"; now += 200) room.tick(now);
  assert.equal(last?.type, "lobby");
  room.broadcastLatency();
  assert.deepEqual(last, { type: "latency", values: [22, 71] });
});

test("only a matching native pong produces latency, without another lobby update", { timeout: 5500 }, async t => {
  const origins = new Set<string>();
  const key = "k".repeat(32);
  const server = createKartServer((_, res) => res.end(), key, origins);
  t.after(server.close);
  server.http.listen(0, "127.0.0.1");
  await once(server.http, "listening");
  const address = server.http.address();
  assert.ok(address && typeof address !== "string");
  const host = "127.0.0.1:" + address.port;
  const origin = "http://" + host;
  origins.add(origin);
  const socket = new WebSocket("ws://" + host + "/room", "kart." + key, { origin, autoPong: false });
  const ping = once(socket, "ping");
  await once(socket, "open");
  const next = async (): Promise<Update> => JSON.parse((await once(socket, "message"))[0].toString());
  socket.send(JSON.stringify({ type: "join", driver: { name: "林", kart: 0, racer: 0, scheme: 0 } }));
  assert.equal((await next()).type, "lobby");
  const [token] = await ping;
  socket.pong(Buffer.from("wrong"));
  assert.deepEqual(await next(), { type: "latency", values: [null] });
  socket.pong(token);
  const reply = await next();
  assert.ok(reply.type === "latency" && reply.values[0] && reply.values[0] > 0);
});
