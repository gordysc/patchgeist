import type { APIContext } from 'astro';
import {
  archive,
  base,
  dayPath,
  latest,
  earliest,
  logoPath,
  projects,
  repoPath,
  sourceUrl,
  byId,
  type Day,
} from '../../../feed';
import { projectRSS } from '../../../subscriptions';
import { daily, weekly, rolling, storyPath, digestPath } from '../../../digests';
import type { Edition } from '../../../editions';

export function getStaticPaths() {
  return [
    'index',
    'projects',
    'latest',
    'breaking',
    'digests/daily',
    'digests/weekly',
    ...archive.map((d) => 'days/' + d.date),
    ...new Set(archive.map((d) => 'months/' + d.date.slice(0, 7))),
    ...projects.map((p) => 'projects/' + p.repo.toLowerCase()),
  ].map((resource) => ({ params: { resource } }));
}
export function GET({ site, params }: APIContext) {
  const resource = params.resource!;
  const url = (path: string) => new URL(path, site).href;
  const api = (key: string) => url(base + 'api/v1/' + key + '.json');
  const rows = (day: Day, id?: string, breaking = false) => ({
    date: day.date,
    entries: day.entries
      .filter((e) => !id || id === e.project)
      .flatMap((entry) => {
        const { repo } = byId.get(entry.project)!;
        const path = dayPath(repo, day.date);
        const highlights = entry.highlights.flatMap((item, index) =>
          breaking && item.kind !== 'Breaking'
            ? []
            : [
                {
                  ...item,
                  stage: item.tag ? 'release' : 'development',
                  source: url(sourceUrl(repo, item)),
                  url: url(path + '#change-' + (index + 1)),
                },
              ],
        );
        return highlights.length ? [{ ...entry, repo, url: url(path), highlights }] : [];
      }),
  });
  const digest = (edition: Edition) => ({
    start: edition.start,
    end: edition.end,
    url: url(edition === rolling ? base + 'digests/weekly/' : digestPath(edition.end, edition.weekly)),
    stories: edition.stories.map((story) => ({
      project: story.entry.id,
      date: story.date,
      ...story.item,
      url: url(storyPath(story)),
      source: sourceUrl(story.entry.repo, story.item),
    })),
  });
  function data() {
    if (resource === 'index')
      return {
        version: 1,
        latest,
        earliest,
        projects: api('projects'),
        updates: api('latest'),
        breaking: api('breaking'),
        daily: api('digests/daily'),
        weekly: api('digests/weekly'),
        days: archive.map((d) => api('days/' + d.date)),
        months: [...new Set(archive.map((d) => api('months/' + d.date.slice(0, 7))))],
      };
    if (resource === 'projects')
      return projects.map((p) => ({
        ...p,
        source: p.source ?? 'commits-and-releases',
        logo: logoPath(p) ? url(logoPath(p)!) : null,
        url: url(repoPath(p.repo)),
        rss: url(projectRSS(p.repo)),
        history: api('projects/' + p.repo.toLowerCase()),
      }));
    if (resource === 'latest') return archive.length ? rows(archive[0]) : null;
    if (resource === 'breaking')
      return archive.map((day) => rows(day, undefined, true)).filter((d) => d.entries.length);
    if (resource === 'digests/daily') return daily.map(digest);
    if (resource === 'digests/weekly')
      return { latest: rolling ? digest(rolling) : null, fridays: weekly.map(digest) };
    if (resource.startsWith('days/')) return rows(archive.find((d) => d.date === resource.slice(5))!);
    // Compact monthly archives are also the reader's on-demand search index.
    if (resource.startsWith('months/')) return archive.filter((d) => d.date.startsWith(resource.slice(7)));
    const p = projects.find((p) => p.repo.toLowerCase() === resource.slice(9))!;
    return archive.map((day) => rows(day, p.id)).filter((d) => d.entries.length);
  }
  return Response.json(data());
}
