const prefix = "carry.arcade.";
const fallback = new Map();

export function readList(key) {
  if (fallback.has(key)) return fallback.get(key);
  try {
    const data = JSON.parse(localStorage.getItem(prefix + key));
    if (Array.isArray(data)) return [...new Set(data.filter(item => typeof item === "string"))];
  } catch { /* Storage may be disabled. */ }
  return [];
}

export function saveList(key, items) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(items));
    fallback.delete(key);
    return true;
  } catch {
    fallback.set(key, items);
    return false;
  }
}

export function toggleItem(items, slug) {
  return items.includes(slug) ? items.filter(item => item !== slug) : [slug, ...items];
}

export function orderByList(games, items) {
  return items.map(slug => games.find(game => game.slug === slug)).filter(Boolean);
}
