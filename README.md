# Patchgeist

[Patchgeist](https://patchgeist.com/) is a daily changelog for developer tools and open source projects. Browse [projects](https://patchgeist.com/projects/), [organizations](https://patchgeist.com/orgs/) or [subscribe via RSS](https://patchgeist.com/rss.xml). Each highlight links to its source commit or published release.

## Run locally

Use Node.js 26 and npm. If you use nvm, run `nvm install` from the project directory to select the same major version as GitHub Actions. The site builds offline from the committed archive after installation.

```sh
npm ci
npm run dev
npm test
npm run check
npm run build
npm run preview
```

To propose a project, see [CONTRIBUTING.md](CONTRIBUTING.md). The directory, organization pages and filters come from [projects.json](src/data/projects.json). A project URL such as `/anomalyco/rune/?date=2026-12-11` works as a bookmark. A full daily recap lives at a URL like `/anomalyco/rune/2026-12-11/`.

## Daily updates

At 01:23 UTC the [Pages workflow](.github/workflows/pages.yml) fetches changes for the previous completed UTC day. It catches up on up to seven missed days per run. To fill an earlier gap, run **Publish Patchgeist** from Actions with a date in YYYY-MM-DD format. Existing files are never overwritten.

By default, the generator counts unique commits on each repository’s default branch across all pages. It skips routine maintenance when selecting highlights, favors visible changes and chooses more examples on busy days. Some changes may still be waiting for a release.

For projects with `"source": "releases"`, including Claude Code and Antigravity CLI, the generator groups stable GitHub releases by UTC publication date. It samples release note bullets and links each highlight to its version. Drafts and prereleases are excluded. Versions without usable notes still get a link.

The generator sends small batches of public commit subjects or release notes to Qwen2.5 3B Instruct running locally in a pinned llama.cpp container on the GitHub runner. No hosted AI key is needed. The script attaches the original hash or version to each selected summary. Automated summaries may contain mistakes.

To generate an unpublished day locally with Docker running, allow about 2 GB for the model download. A GitHub token is optional for public repositories and helps avoid request limits.

```sh
bash scripts/model.sh
GITHUB_TOKEN="$(gh auth token)" npm run digest
docker stop patchgeist-model
```

## Publishing

Every push to main runs tests, Astro checks and a static build for GitHub Pages. The custom domain is configured in GitHub Pages, with DNS in Route 53. The required **Verify site** check runs on pull requests. The daily workflow also runs this check on a temporary branch before fast-forwarding main and publishing the verified archive in the same run. A concurrent update to main prevents a stale fast-forward. Rerun the workflow to catch up.

The shared Astro layout renders Open Graph and X card metadata with each page’s own title, description and canonical URL. The shared [preview image](public/patchgeist-card.png) is a 1200 × 630 PNG using the site’s ghost, manor and DM Sans typeface.

## License

Patchgeist is available under the [MIT License](LICENSE). The GitHub mark is from [Octicons](https://github.com/primer/octicons) and includes its own license notice.

The first nine days include manually edited highlights. Project icons belong to their respective owners and come from [Rune](https://github.com/anomalyco/rune/blob/dev/www/public/favicon.svg), [T3 Code](https://github.com/pingdotgg/t3code/blob/main/assets/prod/logo.svg), [OpenCode](https://github.com/anomalyco/opencode/blob/HEAD/packages/ui/src/assets/favicon/apple-touch-icon.png), [OpenAI](https://openai.com/apple-icon.png), [Claude](https://claude.com/icon.png), [Antigravity](https://antigravity.google/apple-touch-icon.png), [Pi](https://github.com/earendil-works/pi/blob/HEAD/apps/p4/src/web/public/icons/icon-192.png), [Zed](https://github.com/zed-industries/zed/blob/HEAD/crates/zed/resources/app-icon.png) and [OpenClaw](https://github.com/openclaw/openclaw/blob/HEAD/ui/public/apple-touch-icon.png).
