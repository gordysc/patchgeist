import assert from 'node:assert/strict';
import test from 'node:test';
import { annualRecaps, summarize } from '../src/wrapped.ts';

const catalog = [{ id: 'a' }, { id: 'b', source: 'releases' }, { id: 'quiet' }];
const fix = { kind: 'Fixed', text: 'Corrected a label.', sha: 'abc', tags: ['editing', 'interface'] };
const release = { kind: 'New', text: 'Voice search.', tag: 'v1', tags: ['voice', 'search'] };
function row(date, id, highlights = [fix]) {
  const releases = highlights.some((h) => 'tag' in h) ? ['v1'] : [];
  return { date, entry: { id, highlights, releases } };
}

test('Wrapped groups by UTC year and project and counts shared days and tags correctly', () => {
  const years = annualRecaps(
    [
      row('2026-01-01', 'a', [fix, release, { ...release, kind: 'Improved' }]),
      row('2026-01-01', 'b', [release]),
      row('2025-12-31', 'a'),
      row('2025-12-31', 'quiet', []),
    ],
    catalog,
  );
  assert.deepEqual(
    years.map((r) => r.year),
    ['2026', '2025'],
  );
  const { overview, list } = years[0];
  assert.equal(overview.active, 1);
  assert.equal(overview.count, 4);
  assert.equal(overview.releases, 2);
  assert.deepEqual(overview.kinds, { New: 2, Improved: 1, Fixed: 1, Breaking: 0 });
  assert.deepEqual(overview.topics, [
    ['search', 3],
    ['voice', 3],
    ['editing', 1],
    ['interface', 1],
  ]);
  assert.deepEqual(
    list.map(({ project, stats }) => [project.id, stats.count, stats.releases]),
    [
      ['a', 3, 1],
      ['b', 1, 1],
    ],
  );
  assert.equal(years[1].overview.streak, 1);
  assert.equal(years[1].list.length, 1);
  assert.equal(years[1].overview.months[11].count, 1);
});

test('Streaks cross leap day but break on a missed date. The earliest tied peak wins.', () => {
  const stats = summarize([
    row('2024-03-03', 'a', [fix, release]),
    row('2024-03-01', 'a'),
    row('2024-02-28', 'b'),
    row('2024-02-29', 'a'),
    row('2024-02-29', 'b'),
  ]);
  assert.equal(stats.active, 4);
  assert.equal(stats.streak, 3);
  assert.deepEqual(stats.peak, { date: '2024-02-29', count: 2 });
  assert.equal(stats.months.length, 12);
  assert.equal(stats.months[0].story, undefined);
  assert.equal(stats.months[1].count, 3);
  assert.equal(stats.months[2].story.index, 1);
  assert.equal(stats.months[2].story.item, release);
});

test('A quiet archive yields no recap routes', () => {
  assert.deepEqual(annualRecaps([], catalog), []);
  assert.deepEqual(annualRecaps([row('2026-01-01', 'a', [])], catalog), []);
});
