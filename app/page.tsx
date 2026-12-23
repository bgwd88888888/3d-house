import type { Metadata } from "next";
import Image from "next/image";
import { SCENE_LABELS, SCENE_ROUTES } from "@/lib/sceneKinds";
import { ExperienceCard, type Experience } from "./_home/ExperienceCard";
import styles from "./_home/home.module.css";

export const metadata: Metadata = {
  description: "探索西式小院、四进合院与更多 3D 场景，体验互动小游戏。",
};

const ENTRY_GROUPS: {
  id: string;
  label: string;
  caption: string;
  entries: Experience[];
}[] = [
  {
    id: "worlds",
    label: "场景探索",
    caption: "WORLDS",
    entries: [
      { href: SCENE_ROUTES.cottage, label: SCENE_LABELS.cottage, description: "花园小径、池塘和一座西式小屋。", artwork: "cottage" },
      { href: SCENE_ROUTES.courtyard, label: SCENE_LABELS.courtyard, description: "俯瞰层层院落，近看锦鲤池。", artwork: "courtyard" },
      { href: "/room", label: "室内灯火", description: "走进小屋，在暖光下切换视角。", artwork: "room" },
      { href: "/sword-flight", label: "御剑云游", description: "穿行云海，收剑后漫步浮岛。", artwork: "sword-flight" },
      { href: "/fleet", label: "海陆空展厅", description: "切换概念超跑、飞行器与科考潜艇。", artwork: "fleet" },
    ],
  },
  {
    id: "arcade",
    label: "互动挑战",
    caption: "ARCADE",
    entries: [
      { href: "/kungfu", label: "功夫达人", description: "选择角色，单人演武或双人对练。", artwork: "kungfu" },
      { href: "/ten-second-challenge", label: "刚好十秒", description: "试着把计时停在 10.000 秒。", artwork: "ten-second-challenge" },
      { href: "/stick-catch", label: "接棍子", description: "看准时机，在棍子落地前接住它。", artwork: "stick-catch" },
      { href: "/kart", label: "弧光飞驰", description: "驾驶卡丁车漂移集气，挑战三站大奖赛。", artwork: "kart" },
      { href: "/animals", label: "动物认知卡", description: "翻卡认识海陆空动物，听听它们的叫声。", artwork: "animals" },
    ],
  },
];

export default function Home() {
  return (
    <main className={styles.home}>
      <div className={styles.shell}>
        <header className={styles.masthead}>
          <div className={styles.brand}>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m12 2.5 8.5 4.8v9.4L12 21.5l-8.5-4.8V7.3L12 2.5Z" stroke="currentColor" strokeWidth="1.4" />
              <path d="M3.5 7.3 12 12l8.5-4.7M12 12v9.5M7.75 5l8.5 4.7" stroke="currentColor" strokeWidth="1.4" />
            </svg>
            <span>GEO CITY<span className={styles.brandAccent}> / 3D</span></span>
          </div>
          <nav className={styles.sectionLinks} aria-label="首页分区">
            {ENTRY_GROUPS.map((group) => (
              <a key={group.id} href={`#${group.id}`}>{group.label}</a>
            ))}
          </nav>
        </header>

        <section className={styles.hero} aria-labelledby="home-title">
          <div className={styles.intro}>
            <p className={styles.kicker}><span aria-hidden="true" />世界选择 · WORLD SELECT</p>
            <h1 id="home-title" className={styles.title}>Geo City <span>3D</span></h1>
            <p className={styles.tagline}>逛庭院、御剑云游，或玩一局小游戏。</p>
            <a className={styles.start} href="#worlds">开始探索 <span aria-hidden="true">↓</span></a>
          </div>
          <div className={styles.atlas} aria-hidden="true">
            <span className={styles.atlasOrbit} />
            <Image className={styles.atlasImage} src="/home/atlas.svg" alt="" width={700} height={410} loading="eager" />
            <span className={styles.atlasLabel}>GEO ATLAS <b>✦</b></span>
          </div>
        </section>

        <nav className={styles.directory} aria-label="功能入口">
          {ENTRY_GROUPS.map((group) => (
            <section className={styles.group} key={group.id} id={group.id} aria-labelledby={`${group.id}-title`}>
              <div className={styles.groupHeading}>
                <h2 id={`${group.id}-title`}>{group.label}</h2>
                <span aria-hidden="true">{group.caption} / {String(group.entries.length).padStart(2, "0")}</span>
              </div>
              <ul className={styles.entryGrid} data-section={group.id}>
                {group.entries.map((entry, index) => (
                  <li key={entry.href}>
                    <ExperienceCard entry={entry} index={index + 1} />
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
