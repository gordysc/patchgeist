import rss from '@astrojs/rss';
import { dayPath, displayDate, preview, timeline, type Highlight } from './feed';
import { digestPath } from './digests';
import type { Edition } from './editions';

export type Subscription = {
  title: string;
  home: string;
  ids?: string[];
  editions?: Edition[];
  filter?: 'releases' | 'breaking';
  compact?: boolean;
  topic?: string;
};

function highlight(row: Highlight) {
  const label = row.kind === 'Breaking' ? 'Breaking change · ' : '';
  return label + (row.tag ? row.tag + ' · ' : 'Development · ') + row.text;
}

export function subscription(options: Subscription, site: URL) {
  const { title, home, ids, editions, filter, compact } = options;
  const link = (path: string) => new URL(path, site).href;
  const items = editions
    ? editions
        .filter((e) => e.stories.length)
        .slice(0, 30)
        .map((edition) => ({
          title: title + ' · ' + displayDate(edition.end, 'medium'),
          link: link(digestPath(edition.end, edition.weekly)),
          pubDate: new Date(edition.end + 'T23:59:59Z'),
          description: edition.stories
            .map(({ entry, item }) => entry.name + ' · ' + highlight(item))
            .join(' '),
        }))
    : timeline
        .flatMap(({ date, entry }) => {
          if (ids && !ids.includes(entry.id)) return [];
          const rows = entry.highlights.filter((row) =>
            options.topic
              ? row.tags?.includes(options.topic)
              : filter === 'releases'
                ? !!row.tag
                : filter === 'breaking'
                  ? row.kind === 'Breaking'
                  : true,
          );
          if (!rows.length) return [];
          const tags = [...new Set(rows.flatMap((row) => (row.tag ? [row.tag] : [])))];
          return [
            {
              title: [entry.name, ...tags].join(' ') + ' · ' + displayDate(date, 'medium'),
              link:
                link(dayPath(entry.repo, date)) +
                (filter === 'breaking' || options.topic
                  ? '#change-' + (entry.highlights.indexOf(rows[0]) + 1)
                  : ''),
              pubDate: new Date(date + 'T23:59:59Z'),
              description: (filter === 'breaking' || options.topic ? rows : preview(rows))
                .map(highlight)
                .join(' '),
            },
          ];
        })
        .slice(0, compact ? 30 : ids ? 60 : 250);
  return rss({
    trailingSlash: !home.includes('?'),
    title,
    description: 'Daily developer changelogs in plain English.',
    site: link(home),
    items,
  });
}
