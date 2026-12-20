# PNSQC Website

General page content for Volunteer and Donate is managed through the native
**Website Pages** collection in `content/pages/`, using one shared renderer and six
reusable block types. See the [architecture guide](docs/website-page-architecture.md),
[volunteer guide](docs/pages-cms-volunteer-guide.md), and
[migration inventory](docs/website-migration-inventory.md).

Official website for the Pacific Northwest Software Quality Conference (PNSQC).

This repository is a static site built from plain HTML + Tailwind CSS, with a small Node build step that prepares deployable output. There are also various JS modules to help make the site interactive and pull data from third-party services we utilize.

## Stack

- HTML pages in `src/`
  - Shared partials in `src/_partials/` (`header.html`, `footer.html`)
- Tailwind CSS v4 (`@tailwindcss/cli`)
- Custom build script in `build.mjs`
- Cloudflare Pages Functions at `functions` for fetching Meetup event data on page load
- Output in `dist/` (deploy this folder)
  - `src/404.html` is included as `dist/404.html` for proper not-found responses.

## Quick Start

1. Install Git if you don't already have it: see [`https://git-scm.com/install`](https://git-scm.com/install) for instructions.
2. Clone this repository (`git clone https://github.com/pnsqc-org/website.git`).
3. Open a Terminal/Command Prompt, and navigate to the downloaded folder (`cd /path/to/website`).
4. Install the dependencies: `npm install`
5. Rename the file `wrangler-local.jsonc` -> `wrangler.jsonc`
6. Start a local development server: `npm run start:local`
7. Navigate to the local URL shown by Wrangler's terminal output to see your rendered copy of the website.
8. While the Wrangler server runs, changes under `src/` will automatically rerun the local build and live-reload the page.

## Build / Deployment

### Build Process

`npm run build` runs:

1. `npm run build:dist` -> `node build.mjs`
   1. Recreates `dist/` from `src/`
   2. Generates archive program data in `dist/data/archive/<year>/program.json` from JSON files in `content/`
      and copies any fetched remote author avatars into `dist/images/people/`
   3. Injects shared header/footer partials from `src/_partials/` into each HTML page in `dist/`
   4. Reads each page's `<!-- meta ... -->` block and writes the page `<title>`, description, canonical, Open Graph, robots, and X/Twitter card tags into `<head>`
   5. Generates `dist/sitemap.xml` and `dist/robots.txt`
2. `npm run build:css` -> compiles `src/css/input.css` to `dist/css/site.css`

- These files in the `dist/` folder are what will be deployed to our production website.
- Source files in `src/` are not modified when the build is run, except that author bio
  `avatar` URLs may download missing images into `src/images/people/`.
- You should not edit files directly in `dist/`; rebuild each time from `src/` instead.

### Deployment

When ready to upload your changes:

1. Make a Git commit to a new branch:

   ```bash
   git checkout -b my-branch
   git add *
   git commit -m "Helpful commit message of my change"
   ```

2. Formatting, linting, build, test, and accessibility checks will be automatically run against your code; if any problems are encountered, it will not finish making the commit by design until the issue(s) are addressed.

3. Once the commit is made, push it: `git push`

4. Open a Pull Request (PR) to `main` for your change on GitHub, and request someone to review/approve the change.
   - While waiting, we use Cloudflare to host our website, and have integrated it with GitHub so that every commit will generate a "build" with a unique URL for you to visit to validate your changes work when deployed.

5. When the reviewer has approved your PR, you should be the one to merge your work. Once merged, Cloudflare will redeploy our production website with the new change.

### Cloudflare Integration

We deploy our built website to Cloudflare Pages, which hosts our site and manages our DNS. This is done automatically as code is pushed to our repository with an installed GitHub app.

There are certain environment variables defined in Cloudflare so that we can authenticate with Meetup's API to retrieve event data. There is also an environment variable that allows us to define Luma event URLs for particular events (`MEETUP_LUMA_MAP_JSON`), since we cannot fetch that information ourselves. It is in the form of a JSON object, keyed by Meetup event ID, with a value of the Luma URL string to use. It has to be edited manually in [Cloudflare's admin configuration page](https://dash.cloudflare.com/8299d84bde3077353c5d4c71e98131f5/pages/view/website/settings/production#variables) as events are created.

Example value:

```json
{
  "312975891": "https://luma.com/9f10qhq7"
}
```

## Authoring Rules

### 1) Include a per-page metadata block

Place a `meta` comment before `<!DOCTYPE html>`:

```html
<!-- meta
title: Page Title - Parent Section - PNSQC
description: Page description
og_image: /images/events/conference/2025/group_photo.jpg
-->
<!DOCTYPE html>
```

Defaults come from `site.config.json`.
The `meta` comment is source-only and is stripped from the generated files in `dist/`.

Page titles must follow the site title convention:

- Most pages: `<H1 text> - <nearest parent folder label> - <next parent folder label> - PNSQC`.
- Top-level pages with no parent folder use `<H1 text> - PNSQC`.
- The top-level homepage `src/index.html` is the exception and must use
  `Pacific Northwest Software Quality Conference - PNSQC`, regardless of its hero `<h1>`.

Parent folder labels are included from nearest to farthest and should be human-readable,
preserving established names and acronyms. For example,
`src/conference/2026/at-a-glance/index.html` with `<h1>Conference At-A-Glance</h1>` uses:

```yaml
title: Conference At-A-Glance - 2026 - Conference - PNSQC
```

`tests/content/page-title-metadata.test.mjs` enforces this convention for source HTML pages.

Optional per-page fields:

```html
robots: noindex,follow og_image_alt: Describe the social preview image for screen readers and rich
cards canonical: false social: false
```

### 2) Keep partial placeholders empty

Footer content is edited in `footer.json` or the Pages CMS **Footer** editor.
The build validates it and renders developer-owned templates in
`src/_partials/footer/` into the shared `src/_partials/footer.html` shell.
See [the volunteer guide](docs/pages-cms-volunteer-guide.md#footer) for editing,
visibility and newsletter integration details.

In files under `src/`, use the header/footer markers with empty tags:

```html
<!-- ============================================================
     HEADER (from src/_partials/header.html)
     ============================================================ -->
<header></header>

<!-- ============================================================
     FOOTER (from src/_partials/footer.html)
     ============================================================ -->
<footer></footer>
```

The build injects full partial content into `dist/`.

### 3) Use clean URLs

Prefer links like `/conference/2026/venue/` rather than `.html` file paths.

## Configuration

Edit `site.config.json` for site-wide defaults:

```json
{
  "baseUrl": "https://example.com",
  "siteName": "PNSQC — Pacific NW Software Quality Conference",
  "defaultDescription": "...",
  "defaultOgImage": "/images/events/conference/2025/group_photo.jpg",
  "defaultOgImageAlt": "...",
  "locale": "en_US",
  "defaultRobots": "index,follow,max-image-preview:large",
  "themeColor": "#1c1814",
  "twitterSite": "@PNSQC"
}
```

Important: update `baseUrl` to the production domain before release so canonical, Open Graph, X/Twitter tags, and sitemap URLs are correct.

## Directory Layout

```text
website/
├── build.mjs
├── package.json
├── site.config.json
├── .agents/                  # local agent skills + scripts
├── content/                  # JSON archive source material
├── src/                      # editable site source
│   ├── _partials/            # shared header/footer snippets
│   └── ...
└── dist/                     # generated deploy output (gitignored)
```

## Agent Skills (`.agents/skills`)

This repo includes local automation skills used by coding agents.

Install or update the skills bundle with:

```bash
npx skills add https://github.com/helincao/skilled/
```

- `cloudflare`: Cloudflare platform workflows (Workers, Pages, storage, networking, security, IaC).
  - Use for Cloudflare deployment/infrastructure tasks.
- `github-issues`: reads, comments on, and closes GitHub issues through a local CLI.
  - Requires `.env` values: `GITHUB_API_KEY`, `GITHUB_REPOSITORY`.
  - Example: `node ".agents/skills/github-issues/scripts/github-issues.mjs" read -n 123 --comments`
- `use-gmail`: reads/searches Gmail, drafts/sends email, and looks up Google contacts.
  - Requires `.env` values: `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`
  - Stores OAuth tokens/account metadata in `.env`: `GMAIL_SKILL_TOKENS_B64`, `GMAIL_SKILL_ACCOUNTS_META_B64`
- `image-gen`: generates image assets (PNG/JPG/WEBP/GIF) from prompts.
  - Requires `.env` value: `GEMINI_API_KEY`.
  - Example: `node ".agents/skills/image-gen/scripts/image-gen/generate.mjs" "conference crowd, warm palette" -a 4:3 -o src/images/hero/example.png`

## Accessibility Audit

Run the axe audit with:

```bash
npm run audit:a11y
```

What this does:

- Builds the site into `dist/`
- Ensures a Playwright-managed Chromium browser is installed inside this repo at `.playwright-browsers/`
- Audits each built HTML route in light and dark mode
- Writes results to `reports/axe-report.json`

You do not need Chrome, Edge, or any other browser installed globally for the audit to run.

Useful options:

```bash
# Audit only one route and one theme
npm run audit:a11y -- --route /about/contact/ --theme light

# Skip the build step if dist/ is already up to date
npm run audit:a11y -- --skip-build

# Write the report to a different path
npm run audit:a11y -- --report reports/axe-contact.json
```

## Archives Content

All "archival content" for previous conferences lives under the "content" folder at the root of this project. Author biographies are under `content/bios/<author-slug>/about.json`, while conference presentations are under `content/<year>/<presentation-slug>/about.json`. The two pieces then get linked together appropriately when showing details, depending on the detail modal's need.

Archive content can be audited or regenerated from a proceedings PDF by year. The extractor discovers
the PDF link from `src/archive/proceedings/index.html`, parses the PDF table of contents for paper
titles, author names, and start pages, then pulls abstracts, bios, emails, links, and organization text
from the paper pages when that data is present in the PDF.

```bash
python scripts/extract-proceedings.py --year 2025 --write
```

The extractor uses Python `pdfplumber` and writes a temporary review report to
`pdf-report/<year>-extraction.json`. To process another year, run the same command with that year.
Author bio `avatar` fields are optional. Omit the property to let the year-specific archive page use
its default conference logo, add an absolute site path in an individual JSON file as an override, or
use an `http`/`https` image URL. Before downloading a URL avatar, the build checks
`src/images/people/` for an existing image named from the author slug or name. Existing images are
used as-is. Missing URL avatars are downloaded into `src/images/people/` using the author slug as
the filename, then copied into `dist/images/people/` during `npm run build`.

During `npm run build`, the files under `content/` remain the source of truth. The canonical
browser-facing archive payload is `dist/data/archive/<year>/program.json`.

Conference track descriptions use the native Pages CMS **Conference — 2026 Track
Descriptions** collection, with one UUID-named JSON file per track under
`content/tracks/2026/`. The build discovers records automatically, preserving the
page's conference year. See the [volunteer guide](docs/pages-cms-volunteer-guide.md#conference-track-descriptions)
for creating, ordering, hiding and safely deleting tracks, and the
[implementation guide](docs/pages-cms-pilot.md#conference-track-collections) for schema and validation.

## CMS regression checks

Use the [editing guide](docs/pages-cms-volunteer-guide.md) and the
[implementation guide](docs/pages-cms-pilot.md). Current published records determine
copy, order, visibility and collection size. The previous migration snapshots in
`tests/fixtures/` are retained for historical review only. Independent records in
`tests/helpers/editorial.mjs` exercise changes and invalid inputs without editing live copy.

Run `npm run build` before `npm test` because integration tests inspect the built
pages. Then run `npm run lint`, `npm run format` and `npm run audit:a11y -- --skip-build`.
For responsive checks, run `node scripts/check-homepage.mjs`, `node scripts/check-navigation.mjs`,
`node scripts/check-footer.mjs`, `node scripts/check-tracks.mjs` and `node scripts/check-pages.mjs`.
Run `node scripts/check-informational-pages.mjs /volunteer/` for a specific managed route.

Publication still requires safe links, valid public targets, stable identities,
accessible names and compatible components. Review long lists at narrow widths.
Keep the existing governance approval process for policy changes and use only approved
payment groups. A successful local test cannot grant approval or confirm hosted CMS behavior.
