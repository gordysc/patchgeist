import type { APIContext } from 'astro';
import { timeline, routeParams } from '../../../../feed';
import { socialImage } from '../../../../social';
export function getStaticPaths() {
  return timeline.map(({ entry, date }) => ({
    params: { ...routeParams(entry.repo), date },
    props: { entry },
  }));
}
export function GET({ props, params }: APIContext) {
  return socialImage(props.entry, params.date, props.entry);
}
