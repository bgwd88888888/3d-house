const circuits = {
  bay: "晴湾环岛", mesa: "赤岩裂谷", metro: "极夜天际",
  maple: "枫火山峠", frost: "雪脊云关", lantern: "星灯九折",
  bayan: "巴音布鲁克", abyss: "深海回廊", celestial: "云阙天宫",
  caldera: "熔核火山", ruins: "雨林神殿", orbit: "星环跃迁",
};
const modes = ["race", "items", "trial", "cup"];
const difficulties = [
  ["简单", "easy", "best"],
  ["困难", "hard", "best-hard"],
  ["炼狱", "inferno", "best-inferno"],
];

function read(storage, key) {
  try {
    return JSON.parse(storage.getItem(key));
  } catch {
    return null;
  }
}

function count(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

function kartRecord(storage) {
  let tracks = 0;
  let fastest = Infinity;
  let track = "";
  for (const [id, name] of Object.entries(circuits)) {
    let best = Infinity;
    for (const mode of modes) {
      const { lap, time } = read(storage, `voltkart.v3.${id}.${mode}`) ?? {};
      if (Number.isFinite(lap) && lap > 0 && Number.isFinite(time) && time > lap) {
        best = Math.min(best, lap);
      }
    }
    if (best === Infinity) continue;
    tracks++;
    if (best < fastest) {
      fastest = best;
      track = name;
    }
  }
  return tracks ? `已完赛 ${tracks}/${Object.keys(circuits).length} 条赛道 · ${track} 最快单圈 ${fastest.toFixed(3)} 秒` : "";
}

function aceRecord(storage) {
  const records = [];
  for (const [label, id, key] of difficulties) {
    const score = count(read(storage, "ace-bomber-" + key));
    const ranking = read(storage, "ace-bomber-log-" + id)?.ranking;
    const best = Math.max(score, Array.isArray(ranking) ? count(ranking[0]?.score) : 0);
    if (best) records.push(`${label} ${best} 分`);
  }
  return records.join(" · ");
}

function tenRecord(entries) {
  if (!Array.isArray(entries)) return "";
  let closest = Infinity;
  for (const row of entries) {
    if (!Number.isSafeInteger(row?.elapsedMs) || row.elapsedMs < 0) continue;
    const error = Math.abs(row.elapsedMs - 10000);
    if (error < closest) closest = error;
  }
  return closest === Infinity ? "" : `最小误差 ${closest} 毫秒`;
}

export function getRecord(slug, storage) {
  if (!storage) return "";
  switch (slug) {
    case "kart": return kartRecord(storage);
    case "ace": return aceRecord(storage);
    case "ten": return tenRecord(read(storage, "perfect-ten.v1")?.entries);
    case "trench": {
      const best = count(read(storage, "last-trench-v1")?.best);
      return best ? `最高得分 ${best} 分` : "";
    }
    case "riftline": {
      const career = read(storage, "riftline.v1.career");
      const best = count(career?.best);
      const wins = count(career?.wins);
      return [best && `最佳连杀 ${best}`, wins && `累计 ${wins} 胜`].filter(Boolean).join(" · ");
    }
    case "zero-rush": {
      const saved = read(storage, "zero-rush.v1");
      const combo = count(saved?.combo);
      const wave = count(saved?.endless);
      const wins = count(saved?.victories);
      return [combo && `最高连击 ${combo}`, wave && `无尽第 ${wave} 波`, wins && `决斗 ${wins} 胜`].filter(Boolean).join(" · ");
    }
    default: return "";
  }
}
