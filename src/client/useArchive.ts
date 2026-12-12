import { useEffect, useMemo, useState } from 'preact/hooks';
import { base, byId } from '../catalog';
import { matching, type Day } from '../model';
import { inWindow, type Filters } from './reader';

export type DateIndex = { date: string; ids: string[] }[];
export interface ArchiveProps {
  initial: Day[];
  index: DateIndex;
  latest: string;
  earliest: string;
}

// Hydrate the newest entries immediately. Use the same monthly JSON that
// developers can download for older entries and full-text search.
export function useArchive(
  { initial, index, latest }: ArchiveProps,
  filters: Filters,
  ids: string[],
  checkpoint: string,
  limit: number,
) {
  const [chunks, setChunks] = useState<Record<string, Day[]>>({});
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const dates = index.filter((day) => day.ids.some((id) => ids.includes(id))).map((day) => day.date);
  const eligible = inWindow(dates, latest, checkpoint, filters);
  const selective = !!(
    filters.query.trim() ||
    filters.kinds.length ||
    filters.tags.length ||
    filters.source !== 'all'
  );
  const initialDates = initial.map((day) => day.date);
  // A filtered result count covers every matching day, including later pages.
  const requested = selective || filters.days || filters.unread ? eligible : eligible.slice(0, limit);
  const months = [
    ...new Set(requested.filter((date) => !initialDates.includes(date)).map((date) => date.slice(0, 7))),
  ];
  const missing = months.filter((month) => !(month in chunks)).join(',');
  useEffect(() => {
    setError(false);
    if (!missing) return;
    const abort = new AbortController();
    const signal = abort.signal;
    const load = async () => {
      const cache: Record<string, Day[]> = {};
      for (const month of missing.split(',')) {
        const res = await fetch(base + 'api/v1/months/' + month + '.json', { signal });
        if (!res.ok) throw new Error('Archive request failed');
        cache[month] = await res.json();
      }
      if (!signal.aborted) setChunks((current) => ({ ...current, ...cache }));
    };
    load().catch(() => {
      if (!signal.aborted) setError(true);
    });
    return () => abort.abort();
  }, [missing, attempt]);
  const data = useMemo(
    () => new Map([...Object.values(chunks).flat(), ...initial].map((d) => [d.date, d])),
    [initial, chunks],
  );
  const visible = requested.flatMap((date) => {
    const day = data.get(date);
    if (!day) return [];
    const entries = day.entries.flatMap((entry) => {
      if (!ids.includes(entry.project)) return [];
      const project = byId.get(entry.project);
      if (!project) return [];
      const items = selective ? matching(entry.highlights, project, filters) : entry.highlights;
      return items.length ? [{ project, entry, items }] : [];
    });
    return entries.length ? [{ date, entries }] : [];
  });
  const total = visible.reduce((n, d) => n + d.entries.reduce((sum, e) => sum + e.items.length, 0), 0);
  return {
    dates,
    selective,
    total,
    days: visible.slice(0, limit),
    hasMore: (selective ? visible.length : eligible.length) > limit,
    loading: !!missing && !error,
    error: !!missing && error,
    retry: () => setAttempt((n) => n + 1),
  };
}
