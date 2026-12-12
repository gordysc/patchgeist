import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { tagsFor, knownTag } from '../src/tags.ts';
import { followedIds, matching, normalizedList, preview, readingCheckpoint, shift } from '../src/model.ts';
import { readFilters, queryString, defaults, inWindow } from '../src/client/reader.ts';
import { mixes, mixKey, hasMix } from '../src/mixes.ts';
import { edition } from '../src/editions.ts';
import projects from '../src/data/projects.json' with { type: 'json' };
import lists from '../src/data/watchlists.json' with { type: 'json' };

test('voice is a topic, not every mention of media or transcripts', () => {
  for (const text of [
    'Voice notes',
    'speech model',
    'Dictated text',
    'live transcription',
    'read-aloud',
    'Unplugged microphone',
  ]) {
    assert.ok(tagsFor({ text }).includes('voice'), text);
  }
  for (const text of [
    'Long transcripts',
    'PowerPoint speaker notes',
    'Video files',
    'Audio playback',
    'View commands in a transcript',
  ]) {
    assert.ok(!tagsFor({ text }).includes('voice'), text);
  }
  assert.deepEqual(tagsFor({ text: 'Mobile voice', tags: ['mobile'] }), ['mobile']);
});

test('tag, source, keyword and change type must coexist on one highlight', () => {
  const items = [
    { kind: 'New', text: 'Voice notes on mobile.', tag: 'v2' },
    { kind: 'Fixed', text: 'Dictation during mobile uploads.', sha: 'one' },
    { kind: 'Fixed', text: 'Mobile uploads are faster.', tag: 'v2' },
  ];
  const filters = readFilters(
    new URLSearchParams('tag=voice,mobile&days=7&kind=fixed&q=uploads&source=releases'),
    projects,
  );
  assert.deepEqual(matching(items, projects[0], filters), []);
  filters.source = 'commits';
  assert.deepEqual(matching(items, projects[0], filters), [items[1]]);
  assert.deepEqual(readFilters(new URLSearchParams(queryString(filters)), projects), filters);
  assert.equal(queryString({ ...defaults, tags: ['voice'], days: 7 }), '?tag=voice&days=7');
});

test('last seven days counts calendar days across a year boundary, including quiet dates', () => {
  const dates = ['2026-01-02', '2026-01-01', '2025-12-31', '2025-12-28', '2025-12-27', '2025-12-10'];
  const week = readFilters(new URLSearchParams('tag=voice&days=7'), projects);
  const filter = (state) => inWindow(dates, '2026-01-03', '2025-12-31', state);
  assert.deepEqual(filter(week), dates.slice(0, 4));
  assert.deepEqual(filter({ ...week, unread: true }), dates.slice(0, 2));
  assert.deepEqual(filter({ ...week, days: 30 }), dates);
  assert.deepEqual(filter(readFilters(new URLSearchParams('date=2025-12-10&days=7'), projects)), [
    '2025-12-10',
  ]);
  assert.deepEqual(filter({ ...defaults, date: '2026-01-03' }), []);
});

test('seven archived days of voice cover different projects and hidden highlights', () => {
  const ids = new Set();
  let deep = false;
  for (let offset = 0; offset < 7; offset++) {
    const date = shift('2026-12-11', -offset);
    const { entries } = JSON.parse(readFileSync('src/data/days/' + date + '.json'));
    for (const entry of entries) {
      for (const row of entry.highlights) {
        if (!tagsFor(row).includes('voice')) continue;
        ids.add(entry.project);
        if (!preview(entry.highlights).includes(row)) deep = true;
      }
    }
  }
  for (const id of ['codex', 'opencode', 't3code']) assert.ok(ids.has(id));
  assert.ok(deep);
});

test('read state advances by archive day and never invents a first visit', () => {
  assert.equal(readingCheckpoint(null, '2026-01-01'), '2026-01-01');
  assert.equal(readingCheckpoint('2025-12-29', '2026-01-01'), '2025-12-29');
  assert.equal(readingCheckpoint('not a date', '2026-01-01'), '2026-01-01');
  assert.equal(readingCheckpoint('2028-01-01', '2026-01-01'), '2026-01-01');
});

test('organization and individual follows are additive and deduplicate members', () => {
  assert.deepEqual(
    followedIds(projects, ['@anomalyco', 'rune']),
    projects.filter((p) => p.repo.startsWith('anomalyco/')).map((p) => p.id),
  );
  assert.deepEqual(followedIds(projects, ['rune']), ['rune']);
});

test('URLs discard malformed filters, preserve list names and never change another reader’s follows', () => {
  const invalid = readFilters(
    new URLSearchParams('tag=__proto__,unknown&days=999&date=2026-02-31&kind=none&source=unknown'),
    projects,
  );
  assert.deepEqual(invalid, defaults);
  assert.ok(!knownTag('constructor'));
  const list = normalizedList(
    { name: '  Work & play  ', projects: ['rune', 'codex', 'na', 'rune'] },
    projects,
  );
  assert.deepEqual(list, { name: 'Work & play', projects: ['rune', 'codex'] });
  assert.deepEqual(
    readFilters(new URLSearchParams(queryString({ ...defaults, watch: list })), projects).watch,
    list,
  );
  assert.equal(queryString({ ...defaults, following: true, unread: true }, false), '');
});

test('published watchlists and static RSS mixes agree with the catalog', () => {
  const keys = mixes(projects, lists);
  for (const list of lists) {
    assert.ok(list.projects.length > 1 && list.name.trim().length <= 48);
    assert.equal(new Set(list.projects).size, list.projects.length);
    for (const id of list.projects) assert.ok(projects.some((p) => p.id === id));
    assert.ok(keys.has(mixKey(list.projects)));
  }
  for (const key of keys) assert.ok(hasMix(key.split('~'), lists));
  assert.equal(mixKey(['pi', 'rune', 'codex']), mixKey(['codex', 'pi', 'rune']));
  assert.ok(hasMix(['rune', 'codex', 't3code'], lists));
  assert.ok(!hasMix(['rune', 'codex', 'future'], lists));
});

test('briefs balance projects, cover exact UTC windows and include release warnings', () => {
  const day = (date) => ({
    date,
    entries: projects.map((p) => ({
      ...p,
      project: p.id,
      releases: ['v2'],
      highlights: [
        { kind: 'New', text: p.name + ' search ' + date, tag: 'v2' },
        { kind: 'Breaking', text: p.name + ' removed its legacy command.', sha: 'x' },
      ],
    })),
  });
  const data = [day('2026-03-02'), day('2026-03-01'), day('2026-02-23'), day('2026-02-22')];
  const daily = edition(data, '2026-03-01');
  assert.equal(daily.stories.length, 5);
  assert.equal(new Set(daily.stories.map((s) => s.entry.id)).size, 5);
  assert.ok(daily.stories.every((s) => s.date === '2026-03-01' && s.entry.highlights[s.index] === s.item));
  const weekly = edition(data, '2026-03-01', true);
  assert.equal(weekly.start, '2026-02-23');
  assert.equal(weekly.warnings.length, projects.length * 2);
  assert.equal(weekly.versions, projects.length * 2);
  assert.equal(weekly.count, projects.length * 4);
  assert.equal(edition([], '2026-03-01').stories.length, 0);
});
