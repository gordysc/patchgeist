import {
  isDate,
  shift,
  kinds,
  normalizedList,
  type Criteria,
  type Project,
  type Watchlist,
} from '../model.ts';
import { knownTag } from '../tags.ts';

export interface Filters extends Criteria {
  date: string;
  days: number;
  following: boolean;
  unread: boolean;
  watch: Watchlist | null;
}
export const defaults: Filters = {
  date: '',
  days: 0,
  query: '',
  source: 'all',
  kinds: [],
  tags: [],
  following: false,
  unread: false,
  watch: null,
};

export function readFilters(params: URLSearchParams, projects: Project[], home = true): Filters {
  const day = params.get('date') ?? '';
  const date = isDate(day) ? day : '';
  const selected = params.get('kind')?.toLowerCase().split(',') ?? [];
  const source = params.get('source');
  const watch = home
    ? normalizedList(
        { name: params.get('list') || 'Shared watchlist', projects: params.get('projects')?.split(',') },
        projects,
      )
    : null;
  return {
    date,
    days: !date && ['7', '30'].includes(params.get('days') ?? '') ? Number(params.get('days')) : 0,
    query: (params.get('q') ?? '').slice(0, 150),
    kinds: kinds.filter((kind) => selected.includes(kind.toLowerCase())),
    tags: [...new Set(params.get('tag')?.toLowerCase().split(',').filter(knownTag) ?? [])],
    source: source === 'releases' || source === 'commits' ? source : 'all',
    following: home && !watch && params.get('view') === 'following',
    unread: home && params.get('since') === 'last',
    watch,
  };
}
// Anchor rolling windows to the latest completed UTC day, including quiet days.
export function inWindow(dates: string[], latest: string, checkpoint: string, filters: Filters) {
  const first = latest && filters.days ? shift(latest, 1 - filters.days) : '';
  return dates.filter(
    (day) =>
      (!filters.date || filters.date === day) &&
      day >= first &&
      day <= latest &&
      (!filters.unread || day > checkpoint),
  );
}

export function queryString(state: Filters, withPersonal = true) {
  const params = new URLSearchParams();
  if (state.watch) {
    params.set('projects', state.watch.projects.join(','));
    params.set('list', state.watch.name);
  }
  if (state.following && withPersonal) params.set('view', 'following');
  if (state.unread && withPersonal) params.set('since', 'last');
  if (state.tags.length) params.set('tag', state.tags.join(','));
  if (state.kinds.length) params.set('kind', state.kinds.join(',').toLowerCase());
  if (state.source !== 'all') params.set('source', state.source);
  if (state.date) params.set('date', state.date);
  else if (state.days) params.set('days', String(state.days));
  if (state.query.trim()) params.set('q', state.query.trim());
  return params.size ? '?' + params.toString() : '';
}
