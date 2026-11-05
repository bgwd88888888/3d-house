import type { Metadata } from "next";
import Link from "next/link";
import { SCENE_LABELS, SCENE_ROUTES } from "@/lib/sceneKinds";

export const metadata: Metadata = {
  description: "探索西式小院、四进合院与更多 3D 场景，体验互动小游戏。",
};

const ENTRY_GROUPS = [
  {
    label: "场景探索",
    entries: [
      { href: SCENE_ROUTES.cottage, label: SCENE_LABELS.cottage, description: "花园小径、池塘和一座西式小屋。" },
      { href: SCENE_ROUTES.courtyard, label: SCENE_LABELS.courtyard, description: "俯瞰层层院落，近看锦鲤池。" },
      { href: "/room", label: "室内灯火", description: "走进小屋，在暖光下切换视角。" },
      { href: "/sword-flight", label: "御剑云游", description: "穿行云海，收剑后漫步浮岛。" },
    ],
  },
  {
    label: "互动挑战",
    entries: [
      { href: "/kungfu", label: "功夫达人", description: "选择角色，单人演武或双人对练。" },
      { href: "/ten-second-challenge", label: "刚好十秒", description: "试着把计时停在 10.000 秒。" },
      { href: "/stick-catch", label: "接棍子", description: "看准时机，在棍子落地前接住它。" },
    ],
  },
];

export default function Home() {
  return (
    <main className="min-h-dvh bg-[#e9ebf0] px-5 py-12 text-zinc-900 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">Geo City 3D</h1>
          <p className="mt-3 text-base text-zinc-600">逛庭院、御剑云游，或玩一局小游戏。</p>
        </header>
        <nav aria-label="功能入口" className="space-y-8">
          {ENTRY_GROUPS.map((group) => (
            <section key={group.label}>
              <h2 className="mb-3 text-sm font-semibold text-zinc-700">{group.label}</h2>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
                {group.entries.map((entry) => (
                  <li key={entry.href}>
                    <Link
                      href={entry.href}
                      prefetch={false}
                      className="group flex h-full min-h-28 items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white px-5 py-4 shadow-sm transition-colors hover:border-zinc-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-700"
                    >
                      <span>
                        <span className="block font-semibold">{entry.label}</span>
                        <span className="mt-1.5 block text-sm leading-relaxed text-zinc-600">{entry.description}</span>
                      </span>
                      <span aria-hidden="true" className="text-zinc-500 group-hover:text-zinc-900">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
      </div>
    </main>
  );
}
