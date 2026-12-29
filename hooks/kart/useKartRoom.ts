import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { connectRoom } from "@/lib/kart/online/connection";
import { copyInvitation } from "@/lib/kart/online/clipboard";
import { readInvitation } from "@/lib/kart/online/invite";
import type { LiveDrive } from "@/lib/kart/online/liveDrive";
import type { Command, Lineup, Lobby } from "@/lib/kart/online/protocol";
import type { Entrant } from "@/lib/kart/race";

export function useKartRoom(start: (lineup: Lineup, live: LiveDrive) => void, garage: () => void) {
  const connection = useRef<ReturnType<typeof connectRoom> | undefined>(undefined);
  const [invite, setInvite] = useState<ReturnType<typeof readInvitation>>();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [driver, setDriver] = useState<Entrant>();
  const [lobby, setLobby] = useState<Lobby>();
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [latency, setLatency] = useState<(number | null)[]>([]);

  const restore = useCallback(() => {
    const link = readInvitation(location.href);
    if (!link) return;
    setInvite(link);
    setOpen(true);
  }, []);

  const load = useEffectEvent(start);
  const end = useEffectEvent(garage);
  useEffect(() => {
    if (!invite || !driver) return;
    let racing = false;
    let members: Lobby["members"] = [];
    function returnFromRace() {
      if (racing) end();
      racing = false;
    }
    const session = connectRoom(invite, driver, {
      load(lineup, live) {
        racing = true;
        setSharing(false);
        load(lineup, live);
      },
      latency: setLatency,
      lobby(update) {
        returnFromRace();
        if (members.length !== update.members.length || members.some((m, i) => m.name !== update.members[i].name)) {
          setLatency([]);
        }
        members = update.members;
        setLobby(update);
      },
      failure(message) {
        returnFromRace();
        setDriver(undefined);
        setLobby(undefined);
        setSharing(false);
        setLatency([]);
        setError(message);
      },
    });
    connection.current = session;
    return () => {
      session.close();
      connection.current = undefined;
    };
  }, [driver, invite]);

  function leave() {
    connection.current?.close();
    setDriver(undefined);
    setLobby(undefined);
    setOpen(false);
    setError("");
    setCopied(false);
    setSharing(false);
    setLatency([]);
  }

  function join(kart: number, racer: number, scheme: number, pet: number) {
    if (!name.trim() || driver) return;
    setError("");
    setDriver({ name: name.trim(), kart, racer, scheme, pet });
  }

  async function copy() {
    if (!invite) return;
    const success = await copyInvitation(invite.href);
    setCopied(success);
    if (!success && invite.lan) setSharing(true);
    else if (!success) setError("请复制浏览器地址栏中的完整邀请链接。");
  }

  return {
    invite, open, lobby, name, setName, error, copied, copy, restore, join, leave, connecting: !!driver && !lobby,
    latency, sharing, toggleShare: () => setSharing(value => !value),
    show: () => setOpen(true),
    send: (command: Command) => connection.current?.send(command),
  };
}
