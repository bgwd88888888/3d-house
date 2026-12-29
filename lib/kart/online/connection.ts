import type { readInvitation } from "./invite";
import { LiveDrive } from "./liveDrive";
import type { Command, Lineup, Lobby, Update } from "./protocol";
import type { Entrant } from "../race";

interface Callbacks {
  lobby: (lobby: Lobby) => void;
  load: (lineup: Lineup, live: LiveDrive) => void;
  latency: (values: (number | null)[]) => void;
  failure: (message: string) => void;
}

export function connectRoom(invite: NonNullable<ReturnType<typeof readInvitation>>, driver: Entrant, handlers: Callbacks) {
  const socket = new WebSocket(invite.socket, invite.protocol);
  let live: LiveDrive | undefined;
  let closed = false;
  let timeout: ReturnType<typeof setTimeout>;

  function close() {
    closed = true;
    clearTimeout(timeout);
    socket.close();
  }

  function failure(message: string) {
    if (closed) return;
    close();
    handlers.failure(message);
  }

  function watch(ms: number) {
    clearTimeout(timeout);
    timeout = setTimeout(() => failure("房间响应超时，请确认房主电脑在线后重试。"), ms);
  }

  function send(command: Command) {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(command));
  }

  watch(30000);
  socket.onopen = () => send({ type: "join", driver });
  socket.onerror = () => failure("暂时无法连接房间，请稍后重试或向房主索取最新链接。");
  socket.onclose = () => failure("与房间的连接已断开，请重试或向房主索取最新链接。");
  socket.onmessage = event => {
    if (closed) return;
    let update: Update;
    try {
      update = JSON.parse(event.data);
    } catch {
      return failure("无法读取房间数据，请检查邀请链接。");
    }
    switch (update.type) {
      case "lobby":
        clearTimeout(timeout);
        live = undefined;
        handlers.lobby(update);
        break;
      case "load":
        live = new LiveDrive(send);
        try {
          handlers.load(update, live);
        } catch {
          return failure("赛道加载失败，请刷新后重试。");
        }
        watch(40000);
        send({ type: "loaded" });
        break;
      case "frame":
        watch(10000);
        live?.receive(update);
        break;
      case "latency":
        // Race and track loading have their own timeouts. Only frames prove progress.
        if (!live) watch(15000);
        handlers.latency(update.values);
        break;
      case "takeover":
        live?.takeOver(update.slot);
        break;
      case "error":
        failure(update.message);
        break;
    }
  };
  return { send, close };
}
