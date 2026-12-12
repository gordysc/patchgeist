# Patchgeist

[Patchgeist](https://patchgeist.com/) is a daily changelog for open source projects. Browse [projects](https://patchgeist.com/projects/), [organizations](https://patchgeist.com/orgs/) or [subscribe via RSS](https://patchgeist.com/rss.xml). Each highlight links to its source commit.

## Run locally

Use Node 24 and npm. The site builds offline from the committed archive after installation.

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

At 01:23 UTC the [Pages workflow](.github/workflows/pages.yml) fetches the previous completed UTC day from each repository’s default branch. It catches up on up to seven missed days per run. To fill an earlier gap, run **Publish Patchgeist** from Actions with a date in YYYY-MM-DD format. Existing files are never overwritten.

The generator counts unique commits across all pages and skips routine maintenance when selecting highlights. It favors visible changes, balances topics, and chooses more examples on busy days. It sends small batches of public commit subjects to Qwen2.5 3B Instruct running locally in a pinned llama.cpp container on the GitHub runner. No hosted AI key is needed. The script associates each summary with its original commit hash. These are selected, automated summaries of changes on the default branch. They may contain mistakes and do not establish release availability.

To generate an unpublished day locally with Docker running, allow about 2 GB for the model download. A GitHub token is optional for public repositories and helps avoid request limits.

```sh
bash scripts/model.sh
GITHUB_TOKEN="$(gh auth token)" npm run digest
docker stop patchgeist-model
```

## Publishing

Every push to main runs tests, Astro checks and a static build for GitHub Pages. The custom domain is configured in GitHub Pages, with DNS in Route 53. The required **Verify site** check runs on pull requests. The daily workflow also runs this check on a temporary branch before fast-forwarding main and publishing the verified archive in the same run. A concurrent update to main prevents a stale fast-forward. Rerun the workflow to catch up.

The first nine days include manually edited highlights. Project icons come from [Rune](https://github.com/anomalyco/rune/blob/dev/www/public/favicon.svg) and [T3 Code](https://github.com/pingdotgg/t3code/blob/main/assets/prod/logo.svg) and belong to their respective owners.
