import projects from './data/projects.json';
import { ownerOf } from './model';
import type { Project, Watchlist } from './model';

export { projects };
export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const organizations = Object.groupBy(projects, (p) => ownerOf(p.repo));
export const repoPath = (repo: string) => base + repo.toLowerCase() + '/';
export const orgPath = (owner: string) => base + 'orgs/' + owner.toLowerCase() + '/';
export const dayPath = (repo: string, date: string) => repoPath(repo) + date + '/';
export const watchPath = (list: Watchlist, route = base) =>
  route + '?' + new URLSearchParams({ projects: list.projects.join(','), list: list.name });
export const routeParams = (slug: string) => {
  const [owner, repo] = slug.toLowerCase().split('/');
  return { owner, repo };
};
export const byId = new Map(projects.map((project) => [project.id, project]));
const files = Object.keys(import.meta.glob('/public/*.{svg,png,webp}', { query: '?url' }));
export function logoPath(project: Pick<Project, 'id'>) {
  const file = files.find((key) => key.startsWith('/public/' + project.id + '.'));
  return file ? base + file.slice(8) : undefined;
}
