import { shift, type Project, type Update } from './model.ts';
import { weight, type Story } from './editions.ts';

type Row = { date: string; entry: Update };

// Dates are UTC archive keys. Count a day only once across projects, and a
// release only once across all its highlights, even when tags overlap across repos.
export function summarize(rows: Row[]) {
  const days = new Map<string, number>();
  const versions = new Set<string>();
  const topics = new Map<string, number>();
  const kinds = { New: 0, Improved: 0, Fixed: 0, Breaking: 0 };
  const months = Array.from({ length: 12 }, () => ({ count: 0, story: undefined as Story | undefined }));
  for (const { date, entry } of rows) {
    if (!entry.highlights.length) continue;
    days.set(date, (days.get(date) ?? 0) + entry.highlights.length);
    for (const tag of entry.releases ?? []) versions.add(entry.id + '/' + tag);
    const month = months[Number(date.slice(5, 7)) - 1];
    month.count += entry.highlights.length;
    entry.highlights.forEach((item, index) => {
      kinds[item.kind]++;
      for (const tag of new Set(item.tags)) topics.set(tag, (topics.get(tag) ?? 0) + 1);
      const story = { date, entry, item, index };
      if (!month.story || weight(story) > weight(month.story)) month.story = story;
    });
  }
  let previous = '';
  let run = 0;
  let streak = 0;
  let peak = { date: '', count: 0 };
  for (const date of [...days.keys()].sort()) {
    run = previous && shift(previous, 1) === date ? run + 1 : 1;
    streak = Math.max(streak, run);
    previous = date;
    const count = days.get(date)!;
    if (count > peak.count) peak = { date, count };
  }
  return {
    count: months.reduce((sum, m) => sum + m.count, 0),
    active: days.size,
    releases: versions.size,
    peak,
    streak,
    months,
    kinds,
    topics: [...topics].sort(([a, n], [b, m]) => m - n || a.localeCompare(b)).slice(0, 5),
  };
}

export function annualRecaps(timeline: Row[], catalog: Project[]) {
  const years = Object.groupBy(
    timeline.filter((row) => row.entry.highlights.length),
    (row) => row.date.slice(0, 4),
  );
  return Object.keys(years)
    .sort()
    .reverse()
    .map((year) => {
      const rows = years[year]!;
      const projects = Object.groupBy(rows, (row) => row.entry.id);
      return {
        year,
        overview: summarize(rows),
        list: catalog.flatMap((project) => {
          const history = projects[project.id];
          return history ? [{ project, stats: summarize(history) }] : [];
        }),
      };
    });
}
