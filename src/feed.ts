import projects from './data/projects.json';

type Entry = {
  project: string;
  commitCount?: number;
  releases?: string[];
  highlights: {
    kind: 'New' | 'Improved' | 'Fixed';
    text: string;
    sha?: string;
    tag?: string;
    topic?: string;
  }[];
};
type Day = { date: string; entries: Entry[] };

const days = import.meta.glob<Day>('./data/days/*.json', { eager: true, import: 'default' });
export const feed = Object.values(days)
  .filter((day) => day.entries.length)
  .sort((a, b) => b.date.localeCompare(a.date))
  .map((day) => ({
    date: day.date,
    entries: day.entries.map((entry) => {
      const project = projects.find((p) => p.id === entry.project);
      if (!project) throw new Error('Unknown project ' + entry.project);
      return { ...entry, ...project, anchor: entry.project + '-' + day.date };
    }),
  }));

export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const displayDate = (date: string, style: 'full' | 'medium' = 'full') =>
  new Date(date).toLocaleDateString('en-US', { dateStyle: style, timeZone: 'UTC' });

export const ownerOf = (repo: string) => repo.split('/')[0].toLowerCase();
export const organizations = Object.groupBy(projects, (p) => ownerOf(p.repo));

export const repoPath = (repo: string) => base + repo.toLowerCase() + '/';
export const dayPath = (repo: string, date: string) => repoPath(repo) + date + '/';
export const commitsPath = (repo: string, date: string) =>
  'https://github.com/' + repo + '/commits?since=' + date + 'T00:00:00Z&until=' + date + 'T23:59:59Z';
export const routeParams = (slug: string) => {
  const [owner, repo] = slug.toLowerCase().split('/');
  return { owner, repo };
};
export type Update = (typeof feed)[number]['entries'][number];

export const releasePath = (repo: string, tag: string) =>
  'https://github.com/' + repo + '/releases/tag/' + encodeURIComponent(tag);
