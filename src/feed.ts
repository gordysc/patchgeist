import { tagsFor } from './tags';
// Build-time archive. Client-side readers load older months only when needed.
import { byId } from './catalog';
import type { Day, Update } from './model';
export * from './catalog';
export * from './model';

const days = import.meta.glob<Day>('./data/days/*.json', { eager: true, import: 'default' });
export const archive: Day[] = Object.values(days)
  .map((day) => ({
    ...day,
    entries: day.entries.map((e) => ({
      ...e,
      highlights: e.highlights.map((item) => ({ ...item, tags: tagsFor(item) })),
    })),
  }))
  .sort((a, b) => b.date.localeCompare(a.date));
export const latest = archive[0]?.date ?? '';
export const earliest = archive.at(-1)?.date ?? '';
export const feed = archive
  .filter((day) => day.entries.length)
  .map((day) => ({
    date: day.date,
    entries: day.entries.map((entry): Update => {
      const project = byId.get(entry.project);
      if (!project) throw new Error('Unknown project ' + entry.project);
      return { ...entry, ...project, anchor: entry.project + '-' + day.date };
    }),
  }));
export const timeline = feed.flatMap(({ date, entries }) => entries.map((entry) => ({ date, entry })));
export const byProject = Object.groupBy(timeline, (row) => row.entry.id);
