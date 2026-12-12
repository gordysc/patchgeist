import type { Project, Watchlist } from './model';
export const mixKey = (ids: string[]) => [...new Set(ids)].sort().join('~');

// Static hosts cannot serve an RSS query. Publish all combinations of the
// launch catalog, keeping existing URLs stable as the directory grows.
// Additional projects get singles, pairs, curated mixes, and OPML imports.
const launch = [
  'rune',
  't3code',
  'opencode',
  'codex',
  'claude-code',
  'antigravity-cli',
  'pi',
  'zed',
  'openclaw',
];
export function mixes(projects: Project[], lists: Watchlist[]) {
  const ids = projects.map((p) => p.id);
  const keys = new Set<string>();
  const group = launch.filter((id) => ids.includes(id));
  for (let mask = 1; mask < 2 ** group.length; mask++) {
    const chosen = group.filter((_, i) => mask & (1 << i));
    if (chosen.length > 1) keys.add(mixKey(chosen));
  }
  for (const [i, id] of ids.entries()) for (const other of ids.slice(i + 1)) keys.add(mixKey([id, other]));
  for (const list of lists) if (list.projects.length > 1) keys.add(mixKey(list.projects));
  return keys;
}
export function hasMix(ids: string[], lists: Watchlist[]) {
  return (
    ids.length <= 2 ||
    ids.every((id) => launch.includes(id)) ||
    lists.some((list) => mixKey(list.projects) === mixKey(ids))
  );
}
