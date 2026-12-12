import { base, byId, repoPath } from './catalog';
import { mixKey, hasMix } from './mixes';
import lists from './data/watchlists.json';
export const siteRSS = base + 'rss.xml';
export const projectRSS = (repo: string) => repoPath(repo) + 'rss.xml';
export const orgRSS = (owner: string) => base + 'orgs/' + owner + '/rss.xml';
export const topicRSS = (id: string) => base + 'feeds/topics/' + id + '.xml';
export const dailyRSS = base + 'digests/daily/rss.xml';
export const weeklyRSS = base + 'digests/weekly/rss.xml';
export const warningRSS = base + 'feeds/breaking.xml';
export const releaseRSS = base + 'feeds/releases.xml';
export function mixRSS(ids: string[]) {
  if (!ids.length || !hasMix(ids, lists)) return '';
  return ids.length === 1 ? projectRSS(byId.get(ids[0])!.repo) : base + 'feeds/mix/' + mixKey(ids) + '.xml';
}
