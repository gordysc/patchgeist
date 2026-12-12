import projects from './data/projects.json';

type Entry = {
  project: string;
  commitCount: number;
  highlights: { kind: 'New' | 'Improved' | 'Fixed'; text: string; sha: string; topic?: string }[];
};
type Day = { date: string; entries: Entry[] };

const days = import.meta.glob<Day>('./data/days/*.json', { eager: true, import: 'default' });
export const feed = Object.values(days)
  .filter(day => day.entries.length)
  .sort((a, b) => b.date.localeCompare(a.date))
  .map(day => ({
    date: day.date,
    entries: day.entries.map(entry => {
      const project = projects.find(p => p.id === entry.project);
      if (!project) throw new Error('Unknown project ' + entry.project);
      return { ...entry, ...project, anchor: entry.project + '-' + day.date };
    })
  }));

export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const displayDate = (date: string, style: 'full' | 'medium' = 'full') =>
  new Date(date).toLocaleDateString('en-US', { dateStyle: style, timeZone: 'UTC' });

export const ownerOf = (repo: string) => repo.split('/')[0].toLowerCase();
export const organizations = Object.groupBy(projects, p => ownerOf(p.repo));
