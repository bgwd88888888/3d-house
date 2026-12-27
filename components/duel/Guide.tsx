import { controls, keyName } from "@/lib/duel/input";
import { sides } from "@/lib/duel/roster";
import styles from "./game.module.css";

export function Guide() {
  return (
    <>
      <table className={styles.guide}>
        <thead><tr>{["玩家", "移动", "跳跃", "格挡", "攻击", "绝技", "奥义"].map(key => <th key={key}>{key}</th>)}</tr></thead>
        <tbody>{sides.map(side => (
          <tr key={side}>
            <th>{side + 1}P</th>
            <td><kbd>{keyName(controls[side].left)}</kbd><kbd>{keyName(controls[side].right)}</kbd></td>
            {(["jump", "guard", "strike", "skill", "ultimate"] as const).map(key => (
              <td key={key}><kbd>{keyName(controls[side][key])}</kbd></td>
            ))}
          </tr>
        ))}</tbody>
      </table>
      <div className={styles.tips}>
        <p><b>选角</b> 用移动键各自选人，按回车开战。也可点击立绘指定玩家，再点头像。</p>
        <p><b>身法</b> 双击移动键闪避，按住攻击打出三连击。落地后可施展绝技，每 4 秒一次。</p>
        <p><b>防守</b> 受击前一刻格挡可招架。连续格挡会消耗架势，架势耗尽时会被破防。</p>
        <p><b>奥义</b> 命中或受击都会积累怒气，攒满金色怒气槽即可释放。</p>
        <p><b>胜负</b> 击倒对手或倒计时结束时血量领先即可获胜。先赢两局者胜，平局加赛。</p>
        <p><b>暂停</b> 按 Esc 或点击暂停键。触屏设备可横屏操作。</p>
      </div>
    </>
  );
}
