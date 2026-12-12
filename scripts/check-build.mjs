// Run against the actual static files uploaded to GitHub Pages.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { XMLParser } from 'fast-xml-parser';
import { SyntaxValidator } from 'fast-xml-validator';
import { mixes } from '../src/mixes.ts';
import { knownTag, topics } from '../src/tags.ts';
import projects from '../src/data/projects.json' with { type: 'json' };
import lists from '../src/data/watchlists.json' with { type: 'json' };

const base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/');
const site = new URL(base, process.env.SITE_URL || 'https://patchgeist.com');
const files = readdirSync('dist', { recursive: true });
const read = (file) => readFileSync('dist/' + file, 'utf8');
const json = (file) => JSON.parse(read('api/v1/' + file + '.json'));
const paths = new Set(files);
function local(href) {
  const url = new URL(href, site);
  assert.ok(url.href.startsWith(site.href), 'Wrong site or base ' + href);
  const path = url.pathname.slice(site.pathname.length) + (url.pathname.endsWith('/') ? 'index.html' : '');
  assert.ok(paths.has(path), 'Missing destination ' + href);
  return { url, path };
}

// Check internal links, canonical URLs and asset paths in Astro's HTML output.
// Keep only fragment IDs in memory as the archive grows.
const fragments = new Map();
let linkCount = 0;
for (const page of files.filter((file) => file.endsWith('.html'))) {
  const html = read(page);
  const from = new URL(page, site);
  const attributes = [...html.matchAll(/\s(href|src|srcset)="([^"]+)"/g)];
  const links = attributes.flatMap(([, attr, value]) =>
    attr === 'srcset' ? value.split(/,\s+/).map((candidate) => candidate.trim().split(/\s+/)[0]) : [value],
  );
  for (const value of links) {
    const link = new URL(value.replaceAll('&amp;', '&'), from);
    if (link.origin !== site.origin) continue;
    const { path } = local(link.href);
    if (link.hash && path.endsWith('.html')) {
      if (!fragments.has(path)) {
        const ids = [...read(path).matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
        fragments.set(path, new Set(ids));
      }
      assert.ok(
        fragments.get(path).has(decodeURIComponent(link.hash.slice(1))),
        page + ' links to missing fragment ' + link.href,
      );
    }
    linkCount++;
  }
}

const index = json('index');
const catalog = json('projects');
assert.equal(catalog.length, projects.length);
assert.equal(json('latest').date, index.latest);
const months = index.months.flatMap((href) => JSON.parse(read(local(href).path)));
assert.deepEqual(
  months.map((d) => d.date),
  index.days.map((href) => new URL(href).pathname.split('/').at(-1).slice(0, -5)),
);
for (const p of catalog) {
  for (const href of [p.url, p.rss, p.history, p.logo].filter(Boolean)) local(href);
  const svg = read(local(p.url + 'badge.svg').path);
  SyntaxValidator.validate(svg);
}

const publishedChanges = new Map();
let cards = 0;
function card(page) {
  const image = page.match(/property="og:image" content="([^"]+)"/)?.[1];
  assert.ok(image && page.includes('name="twitter:image" content="' + image + '"'));
  const bytes = readFileSync('dist/' + local(image).path);
  assert.equal(bytes.toString('ascii', 1, 4), 'PNG');
  assert.equal(bytes.readUInt32BE(16), 1200);
  assert.equal(bytes.readUInt32BE(20), 630);
  cards++;
}
card(read('index.html'));
for (const p of catalog) card(read(local(p.url).path));
// Rendered cards stay bounded: one per project plus the Wrapped recaps, never one per day.
const projectCards = new Set(catalog.map((p) => local(p.url + 'card.png').path));
for (const file of files.filter((file) => file.endsWith('/card.png')))
  assert.ok(projectCards.has(file) || file.startsWith('wrapped/'), 'Unexpected share card ' + file);
for (const dateUrl of index.days) {
  const day = JSON.parse(read(local(dateUrl).path));
  for (const entry of day.entries) {
    const page = read(local(entry.url).path);
    // Dated pages share their project's card instead of rendering one per day.
    const repoCard = new URL('../card.png', entry.url).href;
    assert.ok(page.includes('property="og:image" content="' + repoCard + '"'), entry.url);
    card(page);
    for (const row of entry.highlights) {
      const { url } = local(row.url);
      publishedChanges.set(row.url, row);
      assert.ok(page.includes('id="' + url.hash.slice(1) + '"'), row.url);
      assert.ok(page.includes('href="' + row.source + '"'), row.source);
      assert.ok(row.tags.every(knownTag));
    }
  }
}
// Cross-check each yearly and project recap against the published monthly archive.
for (const [year, days] of Object.entries(Object.groupBy(months, (day) => day.date.slice(0, 4)))) {
  const entries = days.flatMap((day) => day.entries).filter((e) => e.highlights.length);
  if (!entries.length) continue;
  for (const id of new Set([null, ...entries.map((e) => e.project)])) {
    const path = 'wrapped/' + year + '/' + (id ? id + '/' : '');
    const html = read(path + 'index.html');
    const count = entries.reduce((sum, e) => sum + (!id || e.project === id ? e.highlights.length : 0), 0);
    const total = count.toLocaleString('en-US') + (count === 1 ? ' highlight,' : ' highlights,');
    assert.ok(html.includes(' · ' + total), path);
    assert.ok(
      html.includes('property="og:image" content="' + new URL(path + 'card.png', site).href + '"'),
      path,
    );
    card(html);
  }
}
const weekly = json('digests/weekly');
for (const edition of [...json('digests/daily'), weekly.latest, ...weekly.fridays].filter(Boolean)) {
  const page = read(local(edition.url).path);
  for (const story of edition.stories) {
    const { url, path } = local(story.url);
    assert.ok(page.includes(url.pathname + url.hash), story.url);
    assert.ok(read(path).includes('id="' + url.hash.slice(1) + '"'), story.url);
  }
}

const parser = new XMLParser({ isArray: (name) => name === 'item' });
const feeds = files.filter((file) => file.endsWith('.xml'));
for (const path of feeds) {
  const xml = read(path);
  SyntaxValidator.validate(xml);
  const { channel } = parser.parse(xml).rss;
  const { url } = local(channel.link);
  assert.ok(!url.search.endsWith('/'), channel.link);
  const tag = url.searchParams.get('tag');
  if (tag) assert.ok(knownTag(tag));
  for (const item of channel.item ?? []) {
    local(item.link);
    if (tag)
      assert.ok(publishedChanges.get(item.link)?.tags.includes(tag), 'Misdirected topic link ' + item.link);
    if (path === 'feeds/breaking.xml') assert.equal(publishedChanges.get(item.link)?.kind, 'Breaking');
  }
}
for (const [id] of topics) assert.ok(paths.has('feeds/topics/' + id + '.xml'), id);
for (const key of mixes(projects, lists)) assert.ok(paths.has('feeds/mix/' + key + '.xml'), key);
for (const page of [
  '404.html',
  'developers/index.html',
  'feeds/index.html',
  'watchlists/index.html',
  'digests/index.html',
])
  assert.ok(existsSync('dist/' + page), page);
console.log(
  'Checked',
  linkCount,
  'internal links and assets,',
  cards,
  'social images,',
  feeds.length,
  'RSS feeds and',
  index.days.length,
  'days of linked JSON.',
);
