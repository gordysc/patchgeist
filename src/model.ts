import { labels, tagsFor } from './tags.ts';
export const kinds = ['New', 'Improved', 'Fixed', 'Breaking'] as const;
export type Kind = (typeof kinds)[number];
export type Highlight = {
  kind: Kind;
  text: string;
  topic?: string;
  tags?: string[];
} & ({ sha: string; tag?: never } | { tag: string; sha?: never });

export type Entry = {
  project: string;
  commitCount?: number;
  releases?: string[];
  highlights: Highlight[];
};
export type Day = { date: string; entries: Entry[] };
export type Project = { id: string; name: string; repo: string; description: string; source?: string };
export type Update = Entry & Project & { anchor: string };
export type Watchlist = { name: string; projects: string[] };

export const ownerOf = (repo: string) => repo.split('/')[0].toLowerCase();
export const displayDate = (date: string, style: 'full' | 'medium' | 'long' = 'full') =>
  new Date(date).toLocaleDateString('en-US', { dateStyle: style, timeZone: 'UTC' });
export const shift = (day: string, n: number) =>
  new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
export const isDate = (input: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(input) && Number.isFinite(Date.parse(input)) && shift(input, 0) === input;

export const releasePath = (repo: string, tag: string) =>
  'https://github.com/' + repo + '/releases/tag/' + encodeURIComponent(tag);
export const sourceUrl = (repo: string, item: Highlight) =>
  item.tag ? releasePath(repo, item.tag) : 'https://github.com/' + repo + '/commit/' + item.sha;
export const commitsPath = (repo: string, date: string) =>
  'https://github.com/' + repo + '/commits?since=' + date + 'T00:00:00Z&until=' + date + 'T23:59:59Z';

export function preview(items: Highlight[]) {
  const count = items.length >= 10 ? 5 : 3;
  // Lead with upgrade warnings. Keep both sources represented on mixed days.
  const picks = items.filter((row) => row.kind === 'Breaking');
  for (const released of [true, false]) {
    const first = items.find((row) => !!row.tag === released);
    if (first && !picks.includes(first)) picks.push(first);
  }
  return [...new Set([...picks, ...items])].slice(0, count);
}

export type Criteria = {
  query: string;
  kinds: Kind[];
  tags: string[];
  source: 'all' | 'releases' | 'commits';
};
export function matching(items: Highlight[], project: Project, criteria: Criteria) {
  const terms = criteria.query.toLowerCase().split(/\s+/).filter(Boolean);
  const projectText = (project.name + ' ' + project.repo).toLowerCase();
  return items.filter((row) => {
    if (criteria.kinds.length && !criteria.kinds.includes(row.kind)) return false;
    if (criteria.source !== 'all' && (criteria.source === 'releases') !== !!row.tag) return false;
    if (criteria.tags.length && !criteria.tags.every((tag) => tagsFor(row).includes(tag))) return false;
    if (!terms.length) return true;
    const text = [
      projectText,
      row.text,
      row.topic,
      row.tag,
      row.kind,
      ...tagsFor(row).map((id) => labels[id]),
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
}

export function normalizedList(value: unknown, projects: Project[]): Watchlist | null {
  if (
    !value ||
    typeof value !== 'object' ||
    !('name' in value) ||
    typeof value.name !== 'string' ||
    !('projects' in value) ||
    !Array.isArray(value.projects)
  )
    return null;
  const name = value.name.replace(/\s+/g, ' ').trim().slice(0, 48);
  const selected = new Set(value.projects);
  const ids = projects.map((p) => p.id).filter((id) => selected.has(id));
  return name && ids.length ? { name, projects: ids } : null;
}

export function followedIds(projects: Project[], keys: string[]) {
  return projects.filter((p) => keys.includes(p.id) || keys.includes('@' + ownerOf(p.repo))).map((p) => p.id);
}

export function readingCheckpoint(saved: string | null, latest: string) {
  // Compare archive dates, not wall-clock times. A daily build can appear late.
  return saved && isDate(saved) && saved < latest ? saved : latest;
}
