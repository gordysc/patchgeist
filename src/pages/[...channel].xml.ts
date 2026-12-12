import type { APIContext } from 'astro';
import lists from '../data/watchlists.json';
import { base, byId, orgPath, repoPath, organizations, projects, watchPath } from '../catalog';
import { topics } from '../tags';
import { mixes } from '../mixes';
import { daily, weekly } from '../digests';
import {
  dailyRSS,
  weeklyRSS,
  warningRSS,
  releaseRSS,
  topicRSS,
  mixRSS,
  orgRSS,
  projectRSS,
} from '../subscriptions';
import { subscription, type Subscription } from '../rss';

export function getStaticPaths() {
  const paths: { params: { channel: string }; props: Subscription }[] = [];
  function add(path: string, options: Subscription) {
    paths.push({ params: { channel: path.slice(base.length, -4) }, props: options });
  }
  for (const p of projects)
    add(projectRSS(p.repo), { title: p.name + ' on Patchgeist', ids: [p.id], home: repoPath(p.repo) });
  for (const [owner, members] of Object.entries(organizations)) {
    add(orgRSS(owner), {
      title: '@' + owner + ' on Patchgeist',
      ids: members!.map((p) => p.id),
      home: orgPath(owner),
    });
  }
  for (const key of mixes(projects, lists)) {
    const ids = key.split('~');
    const name = ids.map((id) => byId.get(id)!.name).join(', ');
    add(mixRSS(ids), {
      title: 'Patchgeist · ' + name,
      home: watchPath({ name: 'RSS watchlist', projects: ids }),
      ids,
      compact: true,
    });
  }
  for (const [id, label] of topics)
    add(topicRSS(id), { title: 'Patchgeist · ' + label, home: base + '?tag=' + id, topic: id });
  add(releaseRSS, { title: 'Patchgeist releases', home: base + '?source=releases', filter: 'releases' });
  add(warningRSS, {
    title: 'Patchgeist breaking changes',
    home: base + '?kind=breaking',
    filter: 'breaking',
  });
  add(dailyRSS, { title: 'Patchgeist Daily Brief', home: base + 'digests/', editions: daily });
  add(weeklyRSS, { title: 'Patchgeist weekly digest', home: base + 'digests/weekly/', editions: weekly });
  return paths;
}
export function GET({ site, props }: APIContext) {
  return subscription(props as Subscription, site!);
}
