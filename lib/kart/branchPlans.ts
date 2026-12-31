import type { CircuitId } from "./circuits";

export interface BranchPlan {
  name: string;
  entry: number;
  exit: number;
  side: -1 | 1;
  width: number;
  handles: [number, number];
  speed?: number;
  secondLap?: boolean;
}

// Entry and exit are lap fractions. The two tangent handles are fractions of
// the chord between the gates. They control how late the branch turns in.
export const branchPlans: Record<CircuitId, BranchPlan> = {
  bay: { name: "海堤栈桥", entry: .27901, exit: .38253, side: 1, width: 5.6, handles: [.46, .46] },
  mesa: { name: "赤岩夹缝", entry: .49846, exit: .54529, side: 1, width: 5.3, handles: [.46, .46] },
  metro: { name: "霓虹天桥", entry: .86613, exit: .90342, side: 1, width: 5.15, handles: [.4, .26], speed: 185 },
  maple: { name: "枫林旧道", entry: .76140, exit: .80501, side: 1, width: 5.3, handles: [.26, .4] },
  frost: { name: "冰脊暗道", entry: .89510, exit: .97671, side: -1, width: 4.95, handles: [.6, .45], secondLap: true },
  lantern: { name: "灯市飞廊", entry: .94434, exit: .98102, side: -1, width: 5.15, handles: [.24, .24], speed: 205 },
  bayan: { name: "牧场便道", entry: .68964, exit: .74736, side: 1, width: 5.4, handles: [.33, .33] },
  abyss: { name: "暗流隧道", entry: .80344, exit: .83699, side: 1, width: 5.2, handles: [.46, .46], secondLap: true },
  celestial: { name: "穿云飞桥", entry: .93985, exit: .98500, side: -1, width: 5.1, handles: [.24, .24], speed: 210 },
  caldera: { name: "熔脉裂口", entry: .89610, exit: .94424, side: 1, width: 5.15, handles: [.24, .24], speed: 200 },
  ruins: { name: "藤蔓密径", entry: .91484, exit: .94861, side: 1, width: 5.05, handles: [.33, .33], secondLap: true },
  orbit: { name: "跃迁星门", entry: .60395, exit: .64101, side: -1, width: 5.2, handles: [.4, .26], speed: 215 },
};
