import type { APIContext } from 'astro';
import { projects, routeParams } from '../../../catalog';
import { socialImage } from '../../../social';
export function getStaticPaths() {
  return projects.map((project) => ({ params: routeParams(project.repo), props: { project } }));
}
export function GET({ props }: APIContext) {
  return socialImage(props.project);
}
