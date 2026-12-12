import { useEffect, useState } from 'preact/hooks';
import { Copy, Download, Rss } from 'lucide-preact';
import { base, projects, repoPath, watchPath } from '../catalog';
import { mixRSS, projectRSS } from '../subscriptions';
import { followedIds } from '../model';
import { useLibrary } from '../client/library';
import { ProjectChoices } from './ReaderUI';

function exportFeeds(ids: string[], site: string) {
  const xml = document.implementation.createDocument('', 'opml');
  const root = xml.documentElement;
  root.setAttribute('version', '2.0');
  const head = xml.createElement('head'),
    body = xml.createElement('body'),
    title = xml.createElement('title');
  title.textContent = 'Patchgeist feeds';
  head.append(title);
  root.append(head, body);
  for (const p of projects.filter((p) => ids.includes(p.id))) {
    const item = xml.createElement('outline');
    const attrs = {
      type: 'rss',
      title: p.name,
      text: p.name,
      xmlUrl: new URL(projectRSS(p.repo), site).href,
      htmlUrl: new URL(repoPath(p.repo), site).href,
    };
    for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value);
    body.append(item);
  }
  const blob = new Blob([new XMLSerializer().serializeToString(xml)], { type: 'text/x-opml' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'patchgeist.opml';
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export default function SubscriptionBuilder({ site }: { site: string }) {
  const { follows, lists } = useLibrary();
  const [ids, setIds] = useState<string[]>([]);
  const rss = mixRSS(ids);
  const url = rss ? new URL(rss, site).href : '';
  useEffect(() => {
    const supplied = new URLSearchParams(location.search).get('projects')?.split(',');
    if (supplied) setIds(projects.filter((p) => supplied.includes(p.id)).map((p) => p.id));
  }, []);
  return (
    <div class="compose">
      <h2>Build a custom feed</h2>
      <p>Choose one or more projects. Copy a single RSS link or import separate subscriptions with OPML.</p>
      <div class="presets feed-presets">
        <button onClick={() => setIds(ids.length === projects.length ? [] : projects.map((p) => p.id))}>
          {ids.length === projects.length ? 'Clear all' : 'Select all'}
        </button>
        {follows.length > 0 && (
          <button onClick={() => setIds(followedIds(projects, follows))}>Following</button>
        )}
        {lists.map((list) => (
          <button key={list.name} onClick={() => setIds(list.projects)}>
            {list.name}
          </button>
        ))}
      </div>
      <ProjectChoices ids={ids} change={setIds} />
      {ids.length > 0 && (
        <div class="export">
          {url ? (
            <>
              <a class="feed-url" href={rss}>
                <Rss size={16} />
                {url}
              </a>
              <button class="primary" data-copy={rss}>
                <Copy size={15} />
                Copy RSS link
              </button>
            </>
          ) : (
            <p>Import this selection with OPML to follow each project separately.</p>
          )}
          <button class="action" onClick={() => exportFeeds(ids, site)}>
            <Download size={15} />
            Download OPML
          </button>
          <a href={watchPath({ projects: ids, name: 'RSS watchlist' })}>Preview updates</a>
        </div>
      )}
      {!ids.length && (
        <a class="use-follows" href={base + 'watchlists/'}>
          Explore community watchlists
        </a>
      )}
    </div>
  );
}
