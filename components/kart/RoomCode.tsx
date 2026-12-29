import { useMemo } from "react";
import { roomCode } from "@/lib/kart/online/roomCode";
import ui from "./room.module.css";

export default function RoomCode({ href }: { href: string }) {
  const src = useMemo(() => roomCode(href).createDataURL(8, 32), [href]);
  return (
    <div className={ui.invitation}>
      <div className={ui.qr} role="img" aria-label="局域网房间二维码" style={{ backgroundImage: `url(${src})` }} />
      <div>
        <h2>扫码加入房间</h2>
        <p>手机和房主电脑连同一个 Wi-Fi，用相机扫码，在浏览器中打开。</p>
        <input aria-label="局域网邀请链接" value={href} readOnly onFocus={event => event.target.select()} />
      </div>
    </div>
  );
}
