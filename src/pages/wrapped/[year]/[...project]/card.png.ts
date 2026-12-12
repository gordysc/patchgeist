import type { APIContext } from 'astro';
import { recapPaths } from '../../../../recaps';
import { wrappedImage } from '../../../../social';

export const getStaticPaths = recapPaths;
export function GET({ props }: APIContext) {
  return wrappedImage(props.year, props.range, props.stats, props.project);
}
