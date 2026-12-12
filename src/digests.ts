import { base, feed, archive, latest, earliest, shift, dayPath } from './feed';
import { edition, type Story } from './editions';

export const storyPath = (row: Story) => dayPath(row.entry.repo, row.date) + '#change-' + (row.index + 1);
export const digestPath = (date: string, weekly = false) =>
  base + 'digests/' + (weekly ? 'weekly/' : 'daily/') + date + '/';
export const daily = archive.map((day) => edition(feed, day.date));
export const rolling = latest ? edition(feed, latest, true) : undefined;
// A dated weekly edition closes on Friday. The live page always covers seven days.
export const weekly = archive
  .filter((day) => new Date(day.date).getUTCDay() === 5 && shift(day.date, -6) >= earliest)
  .map((day) => edition(feed, day.date, true));
