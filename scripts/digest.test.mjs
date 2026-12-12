import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import projects from '../src/data/projects.json' with { type: 'json' };
import { pending, commitsFor, shortlist, validate, digest } from './digest.mjs';

test('unique project routes, public GitHub path format and display details', () => {
  const ids = new Set(),
    repos = new Set();
  for (const p of projects) {
    assert.match(p.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(
      !['index', 'ghost', 'courier', 'manor-day', 'manor-night', 'mobile-day', 'mobile-night'].includes(p.id),
    );
    assert.match(p.repo, /^[a-z\d][a-z\d-]{0,38}\/[\w.-]{1,100}$/i);
    assert.ok(!['.', '..'].includes(p.repo.split('/')[1]));
    assert.ok(!ids.has(p.id) && !repos.has(p.repo.toLowerCase()), 'Duplicate project ' + p.id);
    assert.ok(p.name.trim() && p.name.length <= 40 && p.description.trim() && p.description.length <= 220);
    ids.add(p.id);
    repos.add(p.repo.toLowerCase());
  }
});

test('every archived highlight has a valid source and project', async () => {
  for (const file of await readdir('src/data/days')) {
    const { date, entries } = JSON.parse(await readFile('src/data/days/' + file, 'utf8'));
    assert.equal(file, date + '.json');
    assert.equal(new Date(date).toISOString().slice(0, 10), date);
    assert.equal(entries.length, new Set(entries.map((e) => e.project)).size);
    for (const { project, commitCount, highlights } of entries) {
      assert.ok(projects.some((p) => p.id === project));
      assert.ok(Number.isInteger(commitCount) && commitCount >= highlights.length && highlights.length);
      assert.equal(new Set(highlights.map((h) => h.sha)).size, highlights.length);
      for (const { sha, kind, text } of highlights) {
        assert.match(sha, /^[a-f0-9]{40}$/);
        assert.ok(['New', 'Improved', 'Fixed'].includes(kind));
        assert.ok(text.trim().length > 0);
      }
    }
  }
});

test('catch up across month boundaries without overwriting a day', () => {
  const saved = ['2024-02-28'];
  assert.deepEqual(pending(saved, '', '2024-03-02'), ['2024-02-29', '2024-03-01']);
  assert.deepEqual(pending(saved, saved[0], '2024-03-02'), []);
  assert.throws(() => pending(saved, '2024-02-31', '2024-03-02'));
  assert.throws(() => pending(saved, '2024-03-02', '2024-03-02'));
});

test('all pages are counted exactly once within the UTC day', async () => {
  const day = '2026-12-01';
  const row = (sha) => ({ sha, commit: { committer: { date: day + 'T12:00:00Z' }, message: 'Title\nBody' } });
  const commits = await commitsFor('example/repo', day, async (url) => {
    assert.equal(url.searchParams.get('until'), day + 'T23:59:59Z');
    return url.searchParams.get('page') === '1'
      ? Array.from({ length: 100 }, (_, i) => row(i))
      : [row(99), row(100)];
  });
  assert.equal(commits.size, 101);
  assert.equal(commits.get(100), 'Title');
});

test('busy days have more coverage, and generated text cannot supply source IDs', () => {
  const rows = Array.from({ length: 90 }, (_, i) => [
    String(i),
    'feat: file preview ' + (i + 100) + ' format' + i,
  ]);
  const selected = shortlist(new Map(rows));
  assert.ok(selected.length > 3);
  assert.equal(shortlist(new Map([['0', 'chore: release notes']])).length, 0);
  assert.deepEqual(
    validate({ change0: 'Open https://example.org', change999: 'This should never appear.' }, selected),
    [],
  );
  assert.equal(validate({ change0: 'View file previews here.' }, selected)[0].sha, selected[0].sha);
});

test('quiet days and upstream failures are distinct', async () => {
  assert.deepEqual((await digest('2026-01-01', async () => new Map())).entries, []);
  await assert.rejects(
    digest('2026-01-01', async () => {
      throw new Error('GitHub unavailable');
    }),
  );
});

test('a clear fix keeps the original meaning and strips chained PR numbers', () => {
  const selected = shortlist(
    new Map([
      [
        'source',
        'fix(server): Claude turns that keep retrying are no longer failed after 10 minutes (#123) (#124)',
      ],
    ]),
  );
  const [highlight] = validate({ change0: 'Stopped failed retries after ten minutes.' }, selected);
  assert.equal(highlight.text, 'Claude turns that keep retrying are no longer failed after 10 minutes.');
});
