import { base, archive, timeline, projects } from './feed';
import { annualRecaps } from './wrapped';

export const wrappedPath = (year: string, id?: string) =>
  base + 'wrapped/' + year + '/' + (id ? id + '/' : '');

export const recaps = annualRecaps(timeline, projects).map(({ year, overview, list }) => {
  const dates = archive.filter((d) => d.date.startsWith(year));
  const range = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).formatRange(
    new Date(dates.at(-1)!.date),
    new Date(dates[0].date),
  );
  return { year, overview, list, range };
});

export function recapPaths() {
  return recaps.flatMap(({ year, overview, list, range }) =>
    [{ stats: overview, project: undefined }, ...list].map(({ stats, project }) => ({
      params: { year, project: project?.id },
      props: { year, range, stats, project, list },
    })),
  );
}
