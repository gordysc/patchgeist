# Patchgeist

[Patchgeist](https://patchgeist.com/) is a daily changelog for developer tools and open source projects. Each highlight links to its source commit or stable GitHub release. Astro builds the site from the committed archive. Preact handles filtering, search, follows and watchlists in the browser.

## Read and share

- [Voice over the past week](https://patchgeist.com/?tag=voice&days=7) searches full changelogs, including changes outside the front-page previews. Pick **Topics** to combine tags. Each selected tag must match the same highlight. A week covers the latest archived UTC date and the six preceding dates.
- Open [projects](https://patchgeist.com/projects/) or [organizations](https://patchgeist.com/orgs/) to follow a team or tool. A project's activity chart counts published highlights. Select a day to read its changelog.
- The [Daily Brief](https://patchgeist.com/digests/) picks up to five highlights across projects and topics. The [weekly digest](https://patchgeist.com/digests/weekly/) rolls forward daily. Dated weekly editions and their RSS feed cover Saturday through Friday.
- [Patchgeist Wrapped](https://patchgeist.com/wrapped/) recaps the latest archive year across all projects and for each project. Choose a month to revisit a highlight, copy the year’s link or download a share card. Each daily build updates the totals through the latest archived UTC date. Earlier years keep their own URLs, such as `/wrapped/2026/t3code/`.
- [Watchlists](https://patchgeist.com/watchlists/) group projects behind a shareable URL. Shared links include the list name and project IDs. Readers decide whether to save a copy. Following, saved lists, reading progress and theme preferences stay in browser storage.
- [Build an RSS feed](https://patchgeist.com/feeds/) for projects, organizations, topics, releases or [breaking changes](https://patchgeist.com/feeds/breaking.xml). All combinations of the original nine projects have static feeds. New projects get individual, pair and community list feeds. OPML supports every selection.
- [Developer tools](https://patchgeist.com/developers/) includes README badges and the [public JSON index](https://patchgeist.com/api/v1/index.json). Monthly JSON files double as the search archive, fetched as needed.

Use **Copy view** to share a search or a filter. Press `/` to search. Combine `?tag=voice,mobile` with `days=7`, `days=30` or `date=YYYY-MM-DD`, add `q=mic` for text, `kind=new,fixed` for either change type, and `source=releases` or `source=commits` for one stage. The same filters work on project and organization pages. The personal views `?view=following` and `?since=last` use the reader’s own browser state.

## Run locally

Use Node.js 26 and npm. If you use nvm, run `nvm install` from the project directory to select the same major version as GitHub Actions. The site builds offline from the committed archive after installation.

```sh
npm ci
npm run dev
npm run verify
npm run preview
```

`npm run verify` runs the Node tests, Astro type checks, the production build and output checks for the generated feeds, API, links, badges and share images. Use `npm run preview` to inspect the build.

To propose a project, a topic correction or a community watchlist, see [CONTRIBUTING.md](CONTRIBUTING.md). The directory, organization pages and filters come from [projects.json](src/data/projects.json). A project URL such as `/anomalyco/rune/?date=2026-12-11` works as a bookmark. A full daily recap lives at a URL like `/anomalyco/rune/2026-12-11/`.

## Daily updates

At 01:23 UTC the [Pages workflow](.github/workflows/pages.yml) fetches changes for the previous completed UTC day. It catches up on up to seven missed days per run. To fill an earlier gap, run **Publish Patchgeist** from Actions with a date in YYYY-MM-DD format. Existing files are never overwritten.

By default, the generator reads both the default branch and stable GitHub releases. It counts unique commits across all pages, skips routine maintenance when choosing highlights and gives busy days more coverage. A same-day release can contain different changes. Every highlight carries its own commit hash or release tag.

The generator groups stable releases by UTC publication date and excludes drafts and prereleases. It samples release notes and includes a link even when a version has no usable notes. When a release post only points to the changelog, as with OpenClaw and Vue, the generator reads that version’s notes from the changelog at the release tag. Projects with `"source": "releases"`, including Claude Code and Antigravity CLI, skip commits entirely.

Breaking change alerts use explicit compatibility signals in upstream titles, headings and release notes. Check the original source before upgrading. The build assigns [topic tags](src/tags.ts) from the text of each summary. Editors can override tags on individual highlights.

The generator sends small batches of public commit subjects or release notes to Qwen2.5 3B Instruct running locally in a pinned llama.cpp container on the GitHub runner. No hosted AI key is needed. The script attaches the original hash or version to each selected summary. Automated summaries may contain mistakes.

To generate an unpublished day locally with Docker running, allow about 2 GB for the model download. A GitHub token is optional for public repositories and helps avoid request limits.

```sh
bash scripts/model.sh
GITHUB_TOKEN="$(gh auth token)" npm run digest
docker stop patchgeist-model
```

## Publishing

Every push to main runs tests, Astro checks and a static build for GitHub Pages. The custom domain is configured in GitHub Pages, with DNS in Route 53. The required **Verify site** check runs on pull requests. The daily workflow also runs this check on a temporary branch before fast-forwarding main and publishing the verified archive in the same run. A concurrent update to main prevents a stale fast-forward. Rerun the workflow to catch up.

The shared Astro layout renders Open Graph and X card metadata with each page’s own title, description and canonical URL. The homepage uses the [shared preview image](public/patchgeist-card.png). Each project gets its own 1200 × 630 PNG at build time, rendered with local artwork, DM Sans and `@napi-rs/canvas`. Dated changelog pages reuse their project’s card, so the build renders one card per project instead of one per day.

## License

Patchgeist is available under the [MIT License](LICENSE). The GitHub mark is from [Octicons](https://github.com/primer/octicons) and includes its own license notice.

The January 1 through December 2, 2026 archive was backfilled from default-branch Git history and stable GitHub releases using automated summaries. The December 3–11, 2026 entries include manually edited highlights. Node.js joined on December 12, 2026. Its January 1 through December 11, 2026 archive was backfilled the same way, from default-branch history and stable releases, with automated summaries. SvelteKit joined on December 12, 2026. Its January 1 through December 11, 2026 archive was backfilled from default-branch history and stable releases of every package in the repository, with summaries edited for readers. React joined on December 12, 2026. Its January 1 through December 11, 2026 archive was backfilled from default-branch history and stable releases, with automated summaries. Rust joined on December 12, 2026. Its January 1 through December 11, 2026 archive was backfilled from pull requests merged to its main branch and its stable releases, with automated summaries. Vue joined on December 12, 2026. Its January 1 through December 11, 2026 archive was backfilled from default-branch history and stable releases, whose notes come from the repository changelog, with automated summaries. Next.js joined on December 12, 2026. Its January 1 through December 11, 2026 archive was backfilled from its canary default branch and stable releases, with summaries edited for readers. Hex joined on December 12, 2026. Its archive, which starts July 14, 2026, was backfilled through December 11 from its dev default branch and stable releases, with summaries edited for readers. nurb joined on December 13, 2026. Its archive, which starts July 25, 2026, was backfilled through December 12 from its main default branch and stable releases, with summaries edited for readers. Project icons belong to their respective owners and come from [Rune](https://github.com/anomalyco/rune/blob/dev/www/public/favicon.svg), [T3 Code](https://github.com/pingdotgg/t3code/blob/main/assets/prod/logo.svg), [OpenCode](https://github.com/anomalyco/opencode/blob/HEAD/packages/ui/src/assets/favicon/apple-touch-icon.png), [OpenAI](https://openai.com/apple-icon.png), [Claude](https://claude.com/icon.png), [Antigravity](https://antigravity.google/apple-touch-icon.png), [Pi](https://github.com/earendil-works/pi/blob/HEAD/apps/p4/src/web/public/icons/icon-192.png), [Zed](https://github.com/zed-industries/zed/blob/HEAD/crates/zed/resources/app-icon.png), [OpenClaw](https://github.com/openclaw/openclaw/blob/HEAD/ui/public/apple-touch-icon.png), [Node.js](https://github.com/nodejs/nodejs.org/blob/HEAD/apps/site/public/static/logos/jsIconGreen.svg), [SvelteKit](https://github.com/sveltejs/branding/blob/master/svelte-logo.svg), [React](https://github.com/reactjs/react.dev/blob/main/src/components/Logo.tsx), [Rust](https://github.com/rust-lang/rust/blob/main/src/librustdoc/html/static/images/rust-logo.svg), [Vue](https://github.com/vuejs/docs/blob/main/src/public/logo.svg), [Next.js](https://github.com/vercel/next-app-router-playground/blob/main/ui/logo-next.tsx), [Hex](https://github.com/anomalyco/hex/blob/dev/.github/assets/hex-icon.png) and [nurb](https://github.com/Shpigford/nurb/blob/main/ios/nurb/Assets.xcassets/AppIcon.appiconset/icon.png).
