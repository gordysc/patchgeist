import test from 'node:test';
import assert from 'node:assert/strict';
import { knownTag } from '../src/tags.ts';
import { readdir, readFile } from 'node:fs/promises';
import projects from '../src/data/projects.json' with { type: 'json' };
import {
  pending,
  commitsFor,
  releaseHistory,
  changelogSection,
  publishedNotes,
  releaseCandidates,
  shortlist,
  validate,
  digest,
} from './digest.mjs';

test('unique project routes, public GitHub path format and display details', () => {
  const ids = new Set(),
    repos = new Set();
  for (const p of projects) {
    assert.match(p.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(
      ![
        'index',
        'ghost',
        'courier',
        'sleeping',
        'manor-day',
        'manor-night',
        'mobile-day',
        'mobile-night',
        'patchgeist-card',
      ].includes(p.id),
    );
    assert.match(p.repo, /^[a-z\d][a-z\d-]{0,38}\/[\w.-]{1,100}$/i);
    assert.ok(!['.', '..'].includes(p.repo.split('/')[1]));
    assert.ok(!ids.has(p.id) && !repos.has(p.repo.toLowerCase()), 'Duplicate project ' + p.id);
    assert.ok(p.name.trim() && p.name.length <= 40 && p.description.trim() && p.description.length <= 220);
    assert.ok([undefined, 'releases'].includes(p.source));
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
    for (const { project, commitCount, highlights, releases } of entries) {
      const config = projects.find((p) => p.id === project);
      assert.ok(config && highlights.length);
      const commits = highlights.filter((h) => h.sha);
      const tags = highlights.filter((h) => h.tag);
      if (config.source === 'releases') assert.equal(commits.length, 0);
      if (tags.length) {
        assert.ok(releases.length && releases.every((tag) => typeof tag === 'string' && tag.trim()));
        assert.equal(releases.length, new Set(releases).size);
        assert.deepEqual(new Set(tags.map((h) => h.tag)), new Set(releases));
      } else assert.equal(releases, undefined);
      if (commits.length) {
        assert.ok(Number.isInteger(commitCount) && commitCount >= commits.length);
        assert.equal(new Set(commits.map((h) => h.sha)).size, commits.length);
      } else assert.equal(commitCount, undefined);
      for (const { sha, tag, kind, text, tags: topics } of highlights) {
        if (topics !== undefined) {
          assert.ok(
            Array.isArray(topics) && topics.every((t) => typeof t === 'string' && knownTag(t)),
            'Unknown tag in ' + file,
          );
          assert.equal(new Set(topics).size, topics.length, 'Duplicate tag in ' + file);
        }
        if (tag) assert.equal(sha, undefined);
        else assert.match(sha, /^[a-f0-9]{40}$/);
        assert.ok(['New', 'Improved', 'Fixed', 'Breaking'].includes(kind));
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
  assert.equal(shortlist(new Map([['0', 'Version Packages (#17963)']])).length, 0);
  assert.deepEqual(
    validate({ change0: 'Open https://example.org', change999: 'This should never appear.' }, selected),
    [],
  );
  assert.equal(validate({ change0: 'View file previews here.' }, selected)[0].sha, selected[0].sha);
});

test('quiet days and upstream failures are distinct', async () => {
  assert.deepEqual(
    (
      await digest(
        '2026-01-01',
        async () => new Map(),
        undefined,
        async () => new Map(),
      )
    ).entries,
    [],
  );
  await assert.rejects(
    digest(
      '2026-01-01',
      async () => {
        throw new Error('GitHub unavailable');
      },
      undefined,
      async () => new Map(),
    ),
  );
});

test('a project whose commit summaries are all rejected is skipped, not fatal', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const result = await digest(
    '2026-12-12',
    async (repo) =>
      repo === 'facebook/react'
        ? new Map([['bad', '[suspense] add an unstable_suspenseThrottle root option']])
        : repo === 'openai/codex'
          ? new Map([['good', 'feat: Add file previews for images']])
          : new Map(),
    async (_, candidates) =>
      validate(
        {
          change0:
            candidates[0].sha === 'bad'
              ? 'Adds an unstable_suspenseThrottle root option.'
              : candidates[0].text,
        },
        candidates,
      ),
    async () => new Map(),
  );
  assert.deepEqual(
    result.entries.map((entry) => entry.project),
    ['codex'],
  );
  assert.equal(warn.mock.callCount(), 1);
  assert.match(warn.mock.calls[0].arguments.join(' '), /React/);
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

test('only stable releases count, by publication day across pages', async () => {
  const item = {
    tag_name: 'v1',
    body: 'Notes',
    created_at: '2026-11-30T00:00:00Z',
    published_at: '2026-12-01T23:59:59Z',
  };
  const history = await releaseHistory(
    'example/app',
    async (url) =>
      url.searchParams.get('page') === '1'
        ? [
            item,
            { ...item, tag_name: 'rc', prerelease: true },
            ...Array(98).fill({ ...item, tag_name: 'draft', draft: true }),
          ]
        : [
            { ...item, tag_name: 'v2', body: null },
            { ...item, tag_name: 'v3', published_at: '2026-12-02T00:00:00Z' },
          ],
    false,
  );
  assert.deepEqual([...history.keys()], ['2026-12-01', '2026-12-02']);
  assert.deepEqual(
    [...history.get('2026-12-01')],
    [
      ['v1', 'Notes'],
      ['v2', ''],
    ],
  );
});

test('release notes keep their tag, strip markdown and skip examples', () => {
  const items = releaseCandidates(
    'v1',
    [
      '# Highlights',
      '- Added [remote search](https://example.com).',
      '* Fixed **keyboard** shortcuts.',
      '~~~',
      '- Ignored sample command.',
      '~~~',
    ].join('\n'),
  );
  assert.deepEqual(
    items.map(({ kind, text }) => [kind, text]),
    [
      ['New', 'Added remote search.'],
      ['Fixed', 'Fixed keyboard shortcuts.'],
    ],
  );
  assert.equal(validate({ change0: 'Search remote projects.', tag: 'fake' }, items)[0].tag, 'v1');
});

test('two releases on the same day retain both sources even with missing notes', async () => {
  const result = await digest(
    '2026-01-01',
    async (repo) => {
      assert.ok(!projects.some((p) => p.repo === repo && p.source === 'releases'));
      return new Map();
    },
    async (_, candidates) => validate({ change0: 'Search remote projects.' }, candidates),
    async (repo) =>
      repo === 'anthropics/claude-code'
        ? new Map([
            ['v1', '- Added remote search.'],
            ['v2', ''],
          ])
        : new Map(),
  );
  assert.equal(result.entries.length, 1);
  const [entry] = result.entries;
  assert.deepEqual(entry.releases, ['v1', 'v2']);
  assert.deepEqual(
    entry.highlights.map((item) => item.tag),
    entry.releases,
  );
  assert.equal(entry.commitCount, undefined);
});

test('component prefixes and long issue-linked titles retain meaningful changes', () => {
  const longTitle =
    'Allow people to choose how the editor handles ' + 'long titles and '.repeat(10) + 'links';
  const items = shortlist(
    new Map([
      ['zed', 'editor: Fix jumping text selection (#40)'],
      ['pi', longTitle + ' (ERNDL-123)'],
    ]),
  );
  assert.equal(items.find((item) => item.sha === 'zed').kind, 'Fixed');
  assert.equal(items.find((item) => item.sha === 'pi').text, longTitle);
});

test('upgrade warnings survive heading changes, invalid summaries and large release notes', () => {
  const notes = [
    '## Changes',
    ...Array(40).fill('- Improved search for project files.'),
    '## Breaking changes',
    '### Extensions',
    '- Extensions must now declare their permissions.',
    '## Fixes',
    '- Corrected the reading order.',
  ].join('\n');
  const candidates = releaseCandidates('v2', notes);
  assert.equal(candidates[0].kind, 'Breaking');
  assert.equal(candidates.filter((x) => x.kind === 'Breaking').length, 1);
  assert.equal(validate({}, candidates)[0].tag, 'v2');
  assert.equal(
    shortlist(new Map([['abc', 'feat(api)!: Change the project settings format']]))[0].kind,
    'Breaking',
  );
  assert.equal(
    shortlist(new Map([['abc', 'fix: Prevent a breaking change in tag handling']]))[0].kind,
    'Fixed',
  );
});

test('a release does not imply same-day commits shipped', async () => {
  const result = await digest(
    '2026-12-01',
    async (repo) =>
      repo === 'openai/codex' ? new Map([['sha', 'feat: Add file previews for images']]) : new Map(),
    async (_, candidates) => validate({ change0: candidates[0].text }, candidates),
    async (repo) =>
      repo === 'openai/codex' ? new Map([['v2', '- Added multiple workspace tabs.']]) : new Map(),
  );
  const [entry] = result.entries;
  assert.equal(entry.commitCount, 1);
  assert.deepEqual(entry.releases, ['v2']);
  assert.deepEqual(
    entry.highlights.map((h) => h.tag ?? h.sha),
    ['v2', 'sha'],
  );
});

test('linked changelogs use the pinned tag in the same upstream repository', async () => {
  const notes = await publishedNotes(
    'openclaw/openclaw',
    'v1.2.3',
    '<!-- openclaw-release-publication:docs-v1 --> https://example.org/',
    async (url) => {
      assert.equal(
        url.href,
        'https://api.github.com/repos/openclaw/openclaw/contents/CHANGELOG/1.2.3.md?ref=v1.2.3',
      );
      return { encoding: 'base64', content: Buffer.from('Notes').toString('base64') };
    },
  );
  assert.equal(notes, 'Notes');
});

test('authenticated release pagination requests only changelog fields and rejects incomplete responses', async () => {
  const pages = [];
  const history = await releaseHistory(
    'example/tool',
    async (url, options) => {
      assert.equal(url.pathname, '/graphql');
      const {
        variables: { cursor, owner, name },
      } = JSON.parse(options.body);
      assert.equal(owner, 'example');
      assert.equal(name, 'tool');
      pages.push(cursor);
      const nodes = [{ tag_name: cursor ? 'v1' : 'v2', body: 'Notes', published_at: '2026-10-02T01:00:00Z' }];
      return {
        data: { repository: { releases: { nodes, pageInfo: { hasNextPage: !cursor, endCursor: 'older' } } } },
      };
    },
    true,
  );
  assert.deepEqual(pages, [null, 'older']);
  assert.equal(history.get('2026-10-02').size, 2);
  await assert.rejects(
    releaseHistory('example/tool', async () => ({ errors: [{ message: 'partial' }] }), true),
    /partial/,
  );
});

test('Vue releases read their version from the changelog at the pinned tag', async () => {
  const changelog = [
    '## [3.5.28](https://github.com/vuejs/core/compare/v3.5.27...v3.5.28) (2026-02-09)',
    '### Features',
    '* **runtime-core:** support custom element slots',
    '## [3.5.27](https://github.com/vuejs/core/compare/v3.5.26...v3.5.27) (2026-01-19)',
    '### Bug Fixes',
    '* **ssr:** handle v-bind modifiers during render attrs',
    '* **deps:** update all non-major dependencies',
  ].join('\n');
  const notes = await publishedNotes(
    'vuejs/core',
    'v3.5.27',
    'For stable releases, please refer to [CHANGELOG.md](https://github.com/vuejs/core/blob/main/CHANGELOG.md) for details.',
    async (url) => {
      assert.equal(url.href, 'https://api.github.com/repos/vuejs/core/contents/CHANGELOG.md?ref=v3.5.27');
      return { encoding: 'base64', content: Buffer.from(changelog).toString('base64') };
    },
  );
  assert.equal(
    notes,
    '### Bug Fixes\n* **ssr:** handle v-bind modifiers during render attrs\n* **deps:** update all non-major dependencies',
  );
  assert.deepEqual(
    releaseCandidates('v3.5.27', notes).map((item) => item.text),
    ['ssr: handle v-bind modifiers during render attrs'],
  );
  assert.equal(changelogSection(changelog, '3.5.29'), '');
  assert.deepEqual(
    releaseCandidates('v3.5.28', changelogSection(changelog, '3.5.28')).map((item) => item.kind),
    ['New'],
  );
});
