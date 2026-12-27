import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { WebSocket } from "ws";
import { invitation, readInvitation } from "../../lib/kart/online/invite";
import type { Update } from "../../lib/kart/online/protocol";
import { checkInvite } from "../../scripts/kart-server/probe";
import { createKartServer } from "../../scripts/kart-server/server";

test("the room accepts only the invited origin and key, and releases sockets at shutdown", { timeout: 5000 }, async t => {
  const origins = new Set<string>();
  const key = "a".repeat(32);
  const server = createKartServer((_, res) => res.end("<title>VOLT KART</title>"), key, origins);
  t.after(server.close);
  server.http.listen(0, "127.0.0.1");
  await once(server.http, "listening");
  const address = server.http.address();
  assert.ok(address && typeof address !== "string");
  const origin = "http://127.0.0.1:" + address.port;
  origins.add(origin);
  const invite = readInvitation(invitation(origin, key));
  assert.ok(invite);
  await checkInvite(invite.href, AbortSignal.timeout(2000));

  for (const [protocol, source] of [[invite.protocol, "https://wrong.example"], ["kart.invalid", origin]]) {
    const outsider = new WebSocket(invite.socket, protocol, { origin: source });
    await assert.rejects(once(outsider, "open"), /403/);
  }

  async function join(name: string) {
    const socket = new WebSocket(invite!.socket, invite!.protocol, { origin });
    await once(socket, "open");
    const reply = once(socket, "message");
    socket.send(JSON.stringify({ type: "join", driver: { name, kart: 0, racer: 0, scheme: 0 } }));
    const [message] = await reply;
    const lobby: Update = JSON.parse(message.toString());
    assert.ok(lobby.type === "lobby");
    return { socket, lobby };
  }

  const host = await join("小明");
  const other = await join("小林");
  assert.equal(host.lobby.slot, 0);
  assert.equal(other.lobby.slot, 1);
  assert.equal(other.lobby.members.length, 2);
  const migrated = once(other.socket, "message");
  host.socket.close();
  const [update] = await migrated;
  assert.equal(JSON.parse(update.toString()).slot, 0);
  const closed = once(other.socket, "close");
  server.close();
  await closed;
});
