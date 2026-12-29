import assert from "node:assert/strict";
import { test } from "node:test";
import { invitation, readInvitation } from "../../lib/kart/online/invite";
import { isLanAddress } from "../../lib/kart/online/lan";
import { roomCode } from "../../lib/kart/online/roomCode";
import { lanAddress } from "../../scripts/kart-server/lan";

const key = "w1_-".repeat(8);
const address = (ip: string) => [{ family: "IPv4", address: ip, internal: false }] as const;

test("LAN addresses are private IPv4 only and the host must actually own the selected address", () => {
  for (const ip of ["10.0.0.1", "172.16.1.1", "172.31.255.254", "192.168.0.1"]) assert.ok(isLanAddress(ip));
  for (const ip of ["0.0.0.0", "127.0.0.1", "10.5", "10.2.3.256", "10.0.0.3.example", "172.15.1.1",
    "172.32.1.1", "192.169.1.1", "169.254.1.1", "10.00.01.02", "192.168.2.-1"]) assert.ok(!isLanAddress(ip));
  const interfaces = {
    utun0: [...address("10.9.0.7")],
    en3: [...address("172.28.1.4")],
    en0: [...address("192.168.0.6")],
  };
  assert.equal(lanAddress(interfaces), "192.168.0.6");
  assert.equal(lanAddress(interfaces, "172.28.1.4"), "172.28.1.4");
  assert.throws(() => lanAddress(interfaces, "192.168.0.7"));
  assert.throws(() => lanAddress({ en0: [...address("203.0.113.4")], utun0: interfaces.utun0 }));
});

test("direct LAN invitations keep the port and fragment and never switch to another host", () => {
  const origin = "http://192.168.1.40:8787";
  const href = invitation(origin, key);
  assert.equal(href, origin + "/#room=" + key);
  assert.deepEqual(readInvitation(href), { href, lan: true, socket: "ws://192.168.1.40:8787/room", protocol: "kart." + key });
  assert.equal(readInvitation(origin), undefined);
  for (const url of [
    "https://qqcar.pages.dev/?server=192.168.1.40:8787", "http://192.168.1.40/?server=x.trycloudflare.com",
    "http://192.168.1.40/?server=10.0.0.2", "http://192.168.1.40.example", "http://user@10.1.1.1",
    "http://203.0.113.2", "https://10.0.0.5", "file:///room",
  ]) assert.equal(readInvitation(url + "#room=" + key), undefined);
});

test("room QR is generated offline and fits a standard terminal with a quiet zone", () => {
  const code = roomCode(invitation("http://192.168.255.254:65535", key));
  const lines = code.createASCII(1, 4).split("\n");
  assert.equal(lines[0].length, code.getModuleCount() + 8);
  assert.ok(lines.length <= 24 && lines[0].length < 80);
  assert.match(code.createDataURL(8, 32), /^data:image\/gif;base64,/);
});
