import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { connectRoom } from "@/lib/kart/online/connection";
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
    function returnFromRace() {
      if (racing) end();
      racing = false;
    }
    const session = connectRoom(invite, driver, {
      load(lineup, live) {
        racing = true;
        load(lineup, live);
      },
      lobby(update) {
        returnFromRace();
        setLobby(update);
      },
      failure(message) {
        returnFromRace();
        setDriver(undefined);
        setLobby(undefined);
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
  }

  function join(kart: number, racer: number, scheme: number, pet: number) {
    if (!name.trim() || driver) return;
    setError("");
    setDriver({ name: name.trim(), kart, racer, scheme, pet });
  }

  async function copy() {
    if (!invite) return;
    try {
      await navigator.clipboard.writeText(invite.href);
      setCopied(true);
    } catch {
      setError("复制失败，请直接复制浏览器地址栏中的完整链接。");
    }
  }

  return {
    invite, open, lobby, name, setName, error, copied, copy, restore, join, leave, connecting: !!driver && !lobby,
    show: () => setOpen(true),
    send: (command: Command) => connection.current?.send(command),
  };
}
