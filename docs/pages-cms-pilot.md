# PNSQC Pages CMS pilot

The pilot exposes existing website copy defaults, author biographies, 2025 paper
titles and abstracts, and media. It changes only `.pages.yml` and documentation.
HTML, JavaScript, CSS, content schemas, dependencies, build configuration and
deployment settings remain unchanged. The working branch is `pages-cms-pilot`.

The configuration is ready for hosted validation, not a declaration that production
access is protected. Complete the hosted acceptance checks below before onboarding
volunteers. See the [volunteer guide](pages-cms-volunteer-guide.md).

## Repository inventory

Inventory reviewed on December 2, 2026. Paths below are relative to the repository.
Category 1 means existing structured content or media; category 2 requires a small
content extraction and renderer change; category 3 requires integration or broader
architecture work. Category 1 does not mean every field is suitable for editors.

| Content                                                        | Existing source and relationships                                                                                                                              | Category and pilot treatment                                                                                                     |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Website settings                                               | `site.config.json`: siteName, defaultDescription, defaultOgImage, defaultOgImageAlt, twitterSite; also baseUrl, locale, defaultRobots, themeColor, googleTagId | 1. Expose only the five copy/social fields; preserve technical fields through merging.                                           |
| Author biographies                                             | 113 `content/bios/<slug>/about.json` files: slug, name, profession, organization, linkedin, homepage, email, bio, presentationRefs, source; avatar is optional | 1. Edit name and Markdown biography. Show slug read-only. Preserve all other properties, including empty strings and provenance. |
| Historical technical papers                                    | 41 `content/2025/<slug>/about.json` files: slug, title, abstract, presentationType, categorySlug, speakerSlugs, source                                         | 1. Edit title and Markdown abstract. Show identifier, type and author references read-only.                                      |
| Historical proceedings                                         | `src/archive/proceedings/index.html` links to proceedings; `src/archive/2025/` supplies archive shells                                                         | 2 for extracting the link list; 3 for ingesting other years. PDFs are not editable prose records.                                |
| Images                                                         | `src/images/{brand,events,flags,governance,innovation-day,people,poster-papers,sponsors}`                                                                      | 1. Image library maps to `/images`. Pilot uploads accept JPG, JPEG, PNG, WEBP and GIF; SVG editing is excluded.                  |
| Documents                                                      | `src/docs/`: policies and author guides in PDF, paper/agreement templates in DOCX, poster templates in PPTX                                                    | 1. Document library maps to `/docs`. Uploading does not automatically add a page link.                                           |
| Conference settings                                            | Dates, registration links, pricing and countdown details in HTML and `src/js/{pricing-period,countdown}.js`                                                    | 2 for extracting static settings; dynamic pricing behavior remains code. No existing conference settings JSON.                   |
| Keynotes, invited speakers, technical presentations, workshops | `src/conference/2026/{keynotes-invited-speakers,paper-presenters,workshops,at-a-glance}/index.html` and shared program scripts                                 | 3 for managing live data here: MeetingHand is authoritative. Page headings and introductory copy are category 2.                 |
| Sponsors                                                       | `src/conference/2026/sponsors/index.html` and `src/js/sponsor-directory.js` fetch MeetingHand; other sponsor/promotional markup appears in HTML                | 3 for live records; 2 for static promotional copy and Innovation Day sponsor cards.                                              |
| Announcements and meetups                                      | Homepage/recent-events scripts and `functions/`; Innovation Day news is HTML                                                                                   | 3 for Meetup/Luma data; 2 for static news extraction.                                                                            |
| Board and governance                                           | `src/about/board_organization/index.html`, `src/about/governance/*/index.html`, documents and images                                                           | 2. No board or policy content collection exists. Document uploads alone do not update policy text.                               |
| Other pages                                                    | `src/index.html`, `src/innovation-day/`, `src/cfp/`, `src/register/`, `src/volunteer/`, contact/donation pages                                                 | 2 for extracting copy/cards; 3 for arbitrary visual page editing.                                                                |

Repository Markdown is documentation and agent guidance, not a rendered page
collection. YAML includes `.pages.yml`; there is no editorial YAML collection.
Other JSON includes package manifests/locks and skill metadata, which are tooling,
not editorial content. JSONC Wrangler configuration is also excluded. Do not expose
repository-root media browsing, application source, `.env`, credentials, or tooling.

### Rendering and relationships

`build.mjs` copies `src/` into `dist/`, injects shared
`src/_partials/{header,footer}.html`, reads source `<!-- meta ... -->` comments,
and generates SEO tags, sitemap, robots and archive payloads. Tailwind compiles
`src/css/input.css` into `dist/css/site.css`. `src/_program-detail/index.html`
provides the program detail template. Source HTML uses empty shared placeholders.
Do not expose whole HTML pages as rich text: a prose editor cannot safely preserve
the page structure, scripts, Tailwind classes and metadata conventions.

The archive build renders `bio` and `abstract` Markdown with `marked` and emits
`dist/data/archive/2025/program.json`. Presentation `speakerSlugs` refer to biography
slugs. Biography `presentationRefs` contains objects with string `year` and `slug`;
tests verify reciprocal references and exactly 41 presentations. Slugs must match
directory names. `source` carries extraction provenance such as proceedings/page.
The extractor in `scripts/extract-proceedings.py` can regenerate content; coordinate
its use so it does not overwrite editorial corrections. Generated `pdf-report/`
and `dist/` files are never CMS sources.

The build can download missing remote avatars into `src/images/people/`; existing
local matches are reused. A future CI job must account for this side effect and
network dependence. Avatar and relationship editing are deferred in this pilot.

MeetingHand supplies conference program and sponsor data through
`https://api.meetinghand.com/api/events/pnsqc-2026`. Pages Functions integrate
Meetup and Luma overrides; newsletter forms use Substack. Editing archive bios
does not edit MeetingHand records. Registration, payments, analytics and external
service configuration remain with their existing owners.

There is also a local enrichment path: the build emits 89 eligible shared profiles
to `dist/data/conference/2026/paper-presenter-profiles.json`. It includes names,
profession, organization, avatar and social links, but not biography prose.
The program code matches profiles by normalized name to fill missing presenter
details. Name corrections therefore need a current paper-presenter preview check;
profiles without archive references may have no visible biography destination.

## Configuration decisions

The root [configuration](../.pages.yml) uses documented file/collection fields and
recursive JSON collections. Flat search results use human names/titles despite
every record being named `about.json`. Hosted loading must confirm recursion and
the expected counts. [Configuration reference](https://pagescms.org/docs/configuration/)
and [collection views](https://pagescms.org/docs/configuration/content/view/).

`settings.content.merge: true` preserves keys outside the configured form.
Without it, saving can remove those keys. Clearing an exposed field still removes
its value, so required biography/abstract fields prevent accidental removal.
An existing blank biography must be filled before saving; optional empty-string
profile properties are deliberately unexposed. This is a narrower editor policy,
not a content schema migration. Nested provenance and relationships are left
untouched. [Documented merge behavior](https://pagescms.org/docs/configuration/settings/).

`operations: false` disables record creation, renaming and deletion while allowing
edits. New archive entries are inappropriate while the current tests require a
fixed historical collection and reciprocal references. New media uploads are
supported. Defaults are limited to the actual `paper` presentation type; no
fictional conference settings or placeholder records are added.
[Operations](https://pagescms.org/docs/configuration/content/).

Author references store `{fields.slug}`, not the default file path; they display
names and remain read-only. The type dropdown has the existing `paper` value.
Required fields and non-whitespace name/title patterns provide form validation.
Markdown rich text matches the existing renderer; inline image insertion is
disabled. [Reference fields](https://pagescms.org/docs/configuration/fields/reference/),
[validation](https://pagescms.org/docs/configuration/fields/),
[select fields](https://pagescms.org/docs/configuration/fields/select/) and
[rich text](https://pagescms.org/docs/configuration/fields/rich-text/).

The website image selector uses the image library. There is no existing editable
document-path field to attach a file selector to, so documents use the media
library directly. Do not invent such a property. Filename preservation retains
existing public paths. Roles must prohibit replacing, renaming or deleting media
for ordinary editors. Uploads can otherwise break shared assets or inflate the
repository. [Media configuration](https://pagescms.org/docs/configuration/media/).

`settings.config: false` hides the CMS configuration editor. This and read-only
fields are interface safeguards, not a replacement for access controls.

## Editing and approval workflow

Every save commits to the currently selected branch; Pages CMS itself does not
deploy or guarantee a pull request. Email collaborators can work without GitHub
accounts, with saves made through the GitHub App. The repository link supplied in
the request currently redirects to [hunvreus/pagescms](https://github.com/hunvreus/pagescms).
[Pages CMS save and branch behavior](https://pagescms.org/docs/how-it-works/).

1. A maintainer validates this configuration on `pages-cms-pilot` and confirms the
   GitHub App can write that branch without any bypass of production protection.
2. Before inviting volunteers, configure a collaborator role limited to
   `pages-cms-pilot`, with content View/Edit and media View/Upload only. Remove
   Full access. Hosted roles currently require Pro and are stored in Pages CMS,
   not YAML. Managers retain broader access. If the required role capability is
   unavailable, defer volunteer access until an equivalent enforced restriction
   has been demonstrated. [Roles](https://pagescms.org/docs/guides/roles/).
3. Volunteers save small edits and give the coordinator the entry name and a short
   explanation using the team's usual communication channel.
4. The existing Cloudflare integration should build a preview for the commit.
   The maintainer confirms preview branch inclusion and provides the preview URL;
   actual dashboard configuration and successful deployment remain hosted checks.
5. The maintainer opens or updates a PR from the content branch to `main`, runs
   checks against the exact latest commit and arranges review. Volunteers do not
   need to operate GitHub. A shared pilot branch batches all saved changes into
   the same PR; coordinate edits and avoid merging another editor's unfinished work.
6. A reviewer checks the diff, preview, media and automated results. A maintainer
   merges only after required approval/checks. Confirm `main` is the production
   branch; its merge then uses the existing production deployment integration.
7. Synchronize the pilot branch after merge and repeat checks for every later save.

An administrator must verify current GitHub rules require PR review and successful
checks, dismiss stale approvals or require approval of the latest changes, and
exclude the Pages CMS App/editors from bypass permissions. A protected branch may
reject a direct CMS save; that is expected, not a reason to weaken protection.
The local checkout cannot prove live rules or organization-level checks.
[GitHub branch protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).

### Quality assurance gap and proposed Actions

No `.github/workflows/` exists in this checkout. `.husky/pre-commit` runs lint and
format (or their fixing variants), build, `npm test`, and a staged-route axe audit.
`.husky/commit-msg` requires a subject of at least three words. These hooks execute
locally and are not invoked by CMS/API commits. The actual test command is Vitest,
despite older AGENTS wording referring to Node's runner. Cloudflare's documented
build is not evidence that lint, tests or axe run remotely.

Pending approval, add a GitHub Actions workflow on pushes to `pages-cms-pilot` and
PRs to `main`, with read-only repository permissions, lockfile-based `npm ci`, a
supported pinned Node version, lint, formatting, tests, build and axe. Install the
Playwright Chromium dependencies required by the audit. Use a full audit for JSON,
media, settings or shared component changes; a staged-HTML-only audit misses their
effects. Upload check reports and give jobs stable names to make them required.
Explicitly validate YAML and CMS path/schema invariants because existing lint and
format commands only cover `src` HTML/JS/CSS. Never auto-fix and push content from CI.

No workflow is implemented in this pilot. Until approved automation exists, a
maintainer must run the checks on each final PR commit and record results; that
manual process is not equivalent to required remote status checks. Production
rollout remains gated on verified enforcement. Optional later automation could
open a draft PR and return its preview link, but is a separate approval item.

## Pilot acceptance plan

Record date, tester, branch, commit SHA, outcome and evidence for each check. Use
temporary pilot edits and reviewed reverts; never test by changing production.

| Check                     | Location                    | Procedure and expected result                                                                                                                                                                                                                                                                                                 |
| ------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| YAML and paths            | Local                       | Parse YAML; verify every configured key exists, media paths exist, and collection counts are 113/41. This does not prove hosted schema compatibility.                                                                                                                                                                         |
| Regression checks         | Local                       | Run lint, format, tests and build; no source/content changes or failures introduced.                                                                                                                                                                                                                                          |
| Accessibility             | Local and preview           | Audit `/archive/2025/paper-presenters/` in both themes, then run full audit before rollout. Keyboard-check modals and details.                                                                                                                                                                                                |
| CMS recognition           | Hosted, manager             | Open pilot configuration; confirm no errors or unknown-key warnings, including operations and recursive collections. Confirm hidden configuration for ordinary editors.                                                                                                                                                       |
| Collection usability      | Hosted                      | Search a name/title, sort ascending/descending, open records in nested folders. Confirm expected counts and read-only slug/type/author controls.                                                                                                                                                                              |
| Text round trip           | Hosted and local            | Edit a biography and abstract with emphasis, Unicode, paragraphs and links. Inspect saved JSON strings and rendered detail pages. No unwanted HTML or loss of meaning.                                                                                                                                                        |
| Unknown data preservation | Hosted and local            | Compare parsed before/after JSON: site baseUrl/locale/defaultRobots/themeColor/googleTagId, biography optional strings/presentationRefs/source, presentation categorySlug/source must be deeply equal. Verify read-only values also survive. Test both empty and populated profile fields.                                    |
| Validation                | Hosted                      | Blank name/title/abstract/biography and invalid social handle must block saving with useful errors. A blank existing biography requires entry before save. Verify whitespace-only names/titles fail.                                                                                                                          |
| New content policy        | Hosted                      | Create/rename/delete unavailable for records. New media upload is available. Maintainer creates any future archive records only through a separately reviewed change.                                                                                                                                                         |
| Uploads                   | Hosted and preview          | Upload uniquely named small PNG and PDF, verify repository paths and public preview URLs. Choose the PNG as the default social image and supply alt text. Check type restrictions and deny replace/rename/delete for editor role.                                                                                             |
| Branch and commits        | Hosted/GitHub               | Save as an actual collaborator; verify commit is on pilot branch and preview matches its SHA. Test a concurrent edit conflict and recovery.                                                                                                                                                                                   |
| Production protection     | Hosted/GitHub administrator | Inspect effective role/rules and bypass lists; collaborator cannot select/write main and production cannot merge without review/checks. Confirm denied operations safely, without making a production content edit.                                                                                                           |
| Preview regression        | Browser                     | Compare homepage, `/archive/2025/at-a-glance/`, `/archive/2025/paper-presenters/`, an author/paper detail link, `/conference/2026/paper-presenters/`, `/conference/2026/keynotes-invited-speakers/`, `/conference/2026/sponsors/` and registration. Check navigation, responsive layouts, SEO tags, images and external data. |
| Devices                   | Manual                      | Complete edit, validation, upload and save on desktop and mobile browsers; inspect focus, keyboard and touch behavior.                                                                                                                                                                                                        |
| Recovery                  | Hosted/GitHub maintainer    | Revert the test commit through a reviewed PR, rebuild and confirm restored content and asset links. Do not rewrite shared history.                                                                                                                                                                                            |

Static configuration cannot certify CMS round trips, role enforcement, mobile
usability or production protection. These hosted checks are release gates.

### Local validation results

Completed for this configuration/documentation change on December 2, 2026:

- `npm run lint` and `npm run format`: passed.
- `npm.cmd test`: 15 test files and 101 tests passed. The sandbox could not write
  Vitest's temporary config; the successful run used approved elevated execution.
- `npm run build`: passed, including archive/profile generation and Tailwind CSS.
- `npm.cmd run audit:a11y -- --skip-build --route /archive/2025/paper-presenters/`:
  both light and dark themes passed with zero violations. Elevated execution was
  needed to write the existing report. A full-site audit was not run for this
  configuration-only change.
- Existing Prettier parsed the YAML; direct JSON inspection confirmed all configured
  collection fields exist across 113 biographies and 41 presentations, and their
  slugs match their folders. Media directories and the settings file exist.
- Git status shows only `.pages.yml` and the two new documentation files changed;
  existing site/content source is unchanged.

Hosted acceptance cases have not been executed. No commits, pushes, role changes,
GitHub Actions, branch-rule changes or deployments were performed by this task.

## Priorities and future visual editing

1. Verify roles, merge preservation, branch protection and previews; approve remote
   QA before broad editor access.
2. Allow profile/avatar fields only after testing empty-value preservation and
   image replacement behavior. Keep historical creation disabled until tests and
   reciprocal-reference maintenance support it.
3. Extract board cards, Innovation Day news and static promotional copy into
   reviewed structured files with small build templates. Preserve routes and HTML
   output. Decide content ownership for each field before migration.
4. Keep MeetingHand and Meetup authoritative. If CMS overrides are needed, define
   an explicit precedence, identifier mapping, refresh and conflict policy rather
   than copying live records into disconnected collections.
5. Pilot structured page sections on one low-risk page before a visual canvas.

| Option                  | Fit and tradeoffs                                                                                                                                                                                                                                                                             | Planning estimate                                                                            |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Native Pages CMS blocks | Best first step: ordered typed sections stored in JSON and rendered at build time. Provides structured forms, not a live drag-and-drop canvas. [Block documentation](https://pagescms.org/docs/configuration/fields/block/)                                                                   | 3–5 engineer-weeks for schema, a limited component set, one page, tests and volunteer trial. |
| GrapesJS                | HTML-oriented canvas can wrap existing design components, but needs restricted blocks/styles, persistence, preview, authentication and an adapter to the chosen JSON format. Free-form HTML/CSS export risks drifting from Tailwind and accessibility. [GrapesJS](https://grapesjs.com/docs/) | 6–10 additional engineer-weeks for a constrained editor and integration.                     |
| Puck                    | Component-based React editor; this repository has no React stack. Requires an isolated React editor and rendering adapter or a deliberate renderer migration. [Puck](https://puckeditor.com/docs/editor/overview)                                                                             | 6–10 additional engineer-weeks, potentially more if migrating rendering.                     |
| Custom Pages CMS plugin | Can add tailored fields/UI on a self-hosted deployment; YAML cannot install a plugin in the hosted service. Adds authentication, updates and operations ownership. [Plugins](https://pagescms.org/docs/extending/plugins/)                                                                    | 4–8 additional engineer-weeks plus ongoing hosting/security maintenance.                     |

Estimates assume one engineer familiar with this repository, timely design review
and a limited initial page set; they are not vendor commitments or additive fixed
quotes. A full site migration needs a separate inventory-based estimate.

Recommended architecture: versioned page-composition JSON, an allowlisted section
type registry, reusable build-time HTML templates, and the current shared header,
footer, metadata injection and static deployment. Start with hero, rich text and
CTA sections, then speaker/sponsor grids, two-column sections, galleries, workshop
lists, FAQs, announcement banners, approved video embeds and countdowns. Dynamic
grids should reference existing integration identifiers, not duplicate records.

Templates should own heading hierarchy, landmarks, responsive breakpoints, contrast,
focus behavior, image sizes/lazy loading and reduced-motion behavior. Require image
alt text and meaningful link labels. Map fixed design variants to literal Tailwind
classes so the compiler discovers them. Keep JavaScript enhancements small and
outside editorial data. No editor runtime should ship to public pages.

Validate the JSON schema and references before rendering; escape text, sanitize
rich text and allowlist URL protocols/embed providers. Do not accept arbitrary
scripts, inline styles or iframe markup. The current Markdown renderer is not a
security boundary for arbitrary untrusted HTML, so retain human review in the pilot.
Test schema failures, component output, unchanged SEO/routes, both-theme axe,
keyboard interaction and responsive screenshots. Migrate one page at a time with
reviewed rollback commits. No visual editor or new schema is installed here.
