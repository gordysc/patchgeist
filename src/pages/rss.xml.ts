import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { feed, base, dayPath, displayDate } from '../feed';

export function GET({ site }: APIContext) {
  return rss({
    title: 'Patchgeist',
    description: 'Daily open source changelogs in plain English.',
    site: new URL(base, site),
    items: feed.slice(0, 30).flatMap((day) =>
      day.entries.map((entry) => ({
        title: entry.name + ' · ' + displayDate(day.date, 'medium'),
        link: new URL(dayPath(entry.repo, day.date), site).href,
        pubDate: new Date(day.date + 'T23:59:59Z'),
        description: entry.highlights
          .slice(0, 5)
          .map((item) => item.text)
          .join(' '),
      })),
    ),
  });
}
