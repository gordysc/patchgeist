import type { APIContext } from 'astro';
import { base } from '../catalog';
import { subscription } from '../rss';

export function GET({ site }: APIContext) {
  return subscription({ title: 'Patchgeist', home: base }, site!);
}
