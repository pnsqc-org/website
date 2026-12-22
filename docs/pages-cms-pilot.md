# PNSQC Pages CMS pilot

## Website Pages extension

The native **Website Pages** collection adds one JSON file per general page under
`content/pages/`. Volunteer, Donate and the 17 informational pages use the same
seven-block registry and renderer, including the reusable Table block. See the
[migration inventory](website-migration-inventory.md) for scope and deferred pages.
Creation is enabled; deletion and filename renaming are disabled; new records
default to unpublished. Existing specialized editors remain intact.

See [Website Pages architecture](website-page-architecture.md) for schemas,
validation, protected payments, publication/preview rules, developer extension and
hosted acceptance limitations. The [migration inventory](website-migration-inventory.md)
covers remaining source routes. The [volunteer guide](pages-cms-volunteer-guide.md)
includes the editing workflow.

Work began on `pages-cms-pilot` with a clean tree, two commits behind the remote:
a CMS test-track creation followed by deletion, with no net file diff. Those remote
commits were not rewritten or merged. Synchronize history before a future authorized
release. This implementation does not commit, push or deploy.

The pilot exposes website copy defaults, author biographies, 2025 paper titles and
abstracts, media, website navigation, conference settings, homepage sections and the
shared footer, plus a native collection of 2026 conference track descriptions.
Navigation is generated at build time
from the root `navigation.json`; desktop and mobile share the same content.
The working branch is `pages-cms-pilot`. The approved navigation extension changes
the header, build and interaction code; deployment settings and dependencies remain
unchanged. Archive data and its schema remain unchanged.

The configuration is ready for hosted validation, not a declaration that production
access is protected. Complete the hosted acceptance checks below before onboarding
volunteers. See the [volunteer guide](pages-cms-volunteer-guide.md).

## Repository inventory

Inventory reviewed on December 2, 2026; navigation added December 3, 2026. Paths below are relative to the repository.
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

### Initial pilot validation results

Completed for the initial configuration/documentation change on December 2, 2026
(before the navigation extension):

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

## Structured website navigation

### Data and rendering

`navigation.json` is the single source for header links and menu hierarchy. It is
at the repository root beside `site.config.json`, outside the archive-only
`content/` directory. `scripts/navigation.mjs` validates it and renders desktop
and mobile HTML into placeholders in `src/_partials/header.html`. `build.mjs`
does this before assembling output, so invalid data stops the build before it
changes `dist/`. Browsers do not fetch navigation JSON.

The original header remains in the migration archive. Current menus follow the
visible CMS tree. Each linked parent keeps its destination and a separate mobile
toggle. Both layouts use the accessible CTA color tokens. Existing IDs retain
their presentation mappings independently of link labels.

| Property   | Type and rules                                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `items`    | Root array; ordering is display order; at least one item must be visible.                                                             |
| `id`       | Unique stable string. Initial IDs are UUIDs; the CMS generates IDs for new items. No manual ID changes are offered.                   |
| `label`    | Required nonblank plain text; markup and control characters are rejected.                                                             |
| `type`     | `link`, `dropdown` or `cta`.                                                                                                          |
| `href`     | Required for links and CTAs; optional for dropdowns. Root-relative site path or absolute HTTP(S) URL.                                 |
| `visible`  | Boolean; omitted means true. False hides the entire branch.                                                                           |
| `external` | Boolean; true for absolute HTTP(S) URLs, false/omitted for site paths.                                                                |
| `newTab`   | Boolean; false by default. True generates `_blank` and `noopener noreferrer`.                                                         |
| `style`    | Only `gold` is supported. Required for CTAs; ignored for other types so changing an item's type does not discard its style selection. |
| `children` | Optional array. Only dropdowns may have nonempty children. Maximum depth is three.                                                    |

Example items using real site destinations (IDs below are illustrative; editors
use the automatic ID field):

```json
{
  "items": [
    {
      "id": "example-home",
      "label": "Home",
      "type": "link",
      "href": "/",
      "visible": true
    },
    {
      "id": "example-about",
      "label": "About",
      "type": "dropdown",
      "href": "/about/",
      "children": [
        {
          "id": "example-governance",
          "label": "Governance",
          "type": "dropdown",
          "children": [
            {
              "id": "example-conduct",
              "label": "Code of Conduct",
              "type": "link",
              "href": "/about/governance/code-of-conduct/"
            }
          ]
        }
      ]
    },
    {
      "id": "example-register",
      "label": "Register Now",
      "type": "cta",
      "href": "/register/",
      "style": "gold"
    }
  ]
}
```

Internal URLs must resolve to a source page, asset, or supported `_redirects`
mapping. Static HTML fragments must exist in the destination file. Existing
`/cfp` spelling is preserved. Dynamic fragments created only by JavaScript are
not supported by this validator; add a static destination or involve a maintainer.
External URLs are syntax-checked but are not fetched or checked for availability.
Protocol-relative URLs, credentials in URLs, private template paths, traversal,
ambiguous encodings, unsafe schemes and HTML injection are rejected. Text and
attributes are escaped during rendering as a second layer of protection.

The visibility rule does not exempt hidden content from structural/security
validation. A visible dropdown needs a visible child; a hidden dropdown still
needs a structurally valid child. Unsupported properties and invalid booleans
also fail validation. Errors include a list position, label and correction, such
as `navigation.json: items[1] (2026 Conference): dropdowns need at least one child.`
Fix the record and save again; do not bypass the failed build.

### CMS editor and limitations

Website Navigation is a single-file editor with three finite object/list
components. Level three has no child list or dropdown type. Components share
field conventions but do not recursively refer to themselves; recursive
self-reference is not established by the current documentation.
[Components](https://pagescms.org/docs/configuration/components/) and
[object fields](https://pagescms.org/docs/configuration/fields/object/).

Lists support additions, removal and reordering. Cross-parent dragging is not
claimed: recreate an item under the desired parent, then remove the original,
or ask a maintainer to move the JSON object while retaining its ID. Do not copy a
UUID into a new item. ID generation in nested lists, duplicate-item behavior,
deletion and reordering round trips must be verified in the hosted editor.
The UUID field disables manual typing and regeneration; no custom plugin is used.
[List fields](https://pagescms.org/docs/configuration/fields/) and
[UUID behavior](https://pagescms.org/docs/configuration/fields/uuid/).

CMS fields offer basic required/pattern validation. Cross-field rules, URL
existence, depth and ID uniqueness are enforced by the build, not promised as
immediate CMS field errors. `operations: false` protects the navigation file
itself from deletion; it does not disable editing its item lists. Global merging
remains enabled for the existing partial-schema editors. All navigation fields
are exposed, and array removal/reordering must be checked against the saved JSON
to ensure no removed entries reappear or IDs attach to a different item.

Grant View/Edit for `website-navigation` only to authorized navigation editors on
the designated branch. Existing custom roles may need an administrator to add
this resource; this implementation does not alter roles, permissions or rules.
The normal review and preview workflow above still applies. A CMS save creates a
branch commit; actual Cloudflare preview branch inclusion remains a hosted check.

### Interaction and accessibility

`src/js/navigation.js` discovers rendered controls rather than binding a fixed
menu list. Pointer hover, mobile expansion and viewport-aware flyout placement
are retained. Toggle buttons support Enter; Space and ArrowDown open a menu and
focus its first child, ArrowUp focuses its last child, and Home/End select the
first/last item. ArrowRight opens submenus; ArrowLeft closes desktop submenus.
Escape closes the nearest open menu and returns focus to its trigger. Tab retains
normal document navigation. A linked desktop dropdown still navigates on Enter;
Space/ArrowDown opens its children instead. Every toggle exposes expansion state
and its controlled panel. Active highlighting remains unchanged: the existing
`.is-active` CSS remains, but no new active-page policy is introduced.

Menu visibility changes immediately so focus can enter synchronously; opacity
retains the fade. No `role="menu"` is imposed on ordinary website navigation.
Tailwind explicitly scans the build renderer so added items do not require CSS
or JavaScript edits. Desktop hover/focus CSS remains available when JavaScript
is unavailable; mobile expansion still requires JavaScript, as before.

### Navigation acceptance and recovery

Run `npm test`, `npm run lint`, `npm run format`, `npm run build`, and
`npm run audit:a11y -- --skip-build` for a navigation change. The existing staged
HTML-only hook does not select a full audit for JSON-only changes; maintainers
must run the full audit explicitly. CMS commits still do not run local hooks,
and no GitHub Actions workflow has been added.

Independent menu fixtures exercise edits, keyboard interaction, URL safety,
theme switching and flyout placement. Run `node scripts/check-navigation.mjs`
to check the built menu at desktop, tablet and mobile widths. Screenshots under
`.cache/navigation/` are for review. Axe checks open menus in both themes.

Hosted acceptance must additionally verify a new UUID at all three levels,
add/remove/reorder/hide operations, an external new-tab link, a linked dropdown,
and a gold CTA. Compare saved JSON before and after each operation, including
unchanged sibling IDs. Verify failed builds do not replace a working preview.
Check `/`, `/conference/2026/keynotes-invited-speakers/`, `/about/contact/` and
`/innovation-day/` in the preview; exercise desktop and mobile menus in both
themes, keyboard-only access, theme switching and the route-specific logo.

To recover an accidental change, a maintainer reverts the affected content commit
through a reviewed PR and reruns validation/build/audit. Do not reset shared history
or manually edit generated output. No commit, push, merge, deployment or production
infrastructure change is part of this implementation.

### Navigation validation results

Local validation on December 3, 2026 confirms the original 43 items and their
hierarchy, labels, ordering and link behavior. All 18 screenshots match the
pre-refactor baseline exactly (three viewport sizes, two themes, closed menus and
open Program/Governance submenus). The production build includes navigation and
its behavior script on all 36 HTML pages. Lint, formatting and regression tests
pass (17 test files, 144 tests). The full-site axe audit reports zero violations across 72 page/theme
combinations.

The additional open-menu audit identifies a pre-existing contrast failure in the
mobile/tablet light-theme Register Now CTA: 2.74:1 instead of 4.5:1. Its text color
is unchanged from the baseline. A separate approval question is pending for using
the existing desktop CTA text color on mobile; no such visual change is applied
without that decision. This is the only remaining local accessibility finding.
Hosted CMS saves, role enforcement and Cloudflare previews remain unverified.

The working branch was one commit behind its tracked remote at implementation
time; that pending commit changes only a biography. It was not merged or altered.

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
reviewed rollback commits. The homepage extension below implements structured sections;
no visual editor is installed.

## Conference settings and homepage extension

`conference.config.json` and `homepage.json` use schema version 1. The build reads
them locally, validates them before replacing `dist/`, renders HTML templates in
`src/_partials/homepage/`, and then performs the existing partial/SEO injection.
Neither JSON file is published or fetched by the browser. Homepage metadata stays
in `src/index.html`; site-wide defaults remain in `site.config.json`.

### Conference schema and ownership

| Field group                        | Meaning and consumers                                                                                                                                                                    |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `year`, `annualNumber`             | Active conference identity; homepage labels and ordinal, shared footer heading. Year changes require a coordinated route migration.                                                      |
| `theme`, `status`                  | Optional theme (initially blank) and explicit editorial state (initially unspecified). Informational in this phase; no new theme/status banner is introduced.                            |
| `startDate`, `endDate`, `timezone` | ISO dates and IANA timezone. Homepage, registration date range and at-a-glance heading share the dates.                                                                                  |
| `venue`                            | Name, street address, city, region, postal code and map URL. Homepage and registration use shared values. Venue contact details, lodging offers and transport copy remain page-specific. |
| `registration`                     | Editorial status, local page URL, MeetingHand registration URL, super/early-bird timestamps and sales-end date. Homepage countdown and registration pricing consume the same deadlines.  |
| `cfp`                              | Editorial status, optional deadline, local page URL and submission URL. Current status is closed; the unverified original deadline stays blank.                                          |
| `poster`                           | Editorial status, deadline, rolling-until-full policy and local/external URLs. Homepage, poster page, CFP notice and track notice share the deadline.                                    |
| `countdown`                        | Visibility, conference-start timestamp, initial/expired labels and ordered stages referencing registration deadlines or `countdown.target`. No duplicate timestamps in stage records.    |

Status and rolling-policy fields record editorial intent; they do not change an
external service or automatically rewrite promotional prose. Editors must review
the notices and visibility together when changing them. Dates are not advanced,
offers hidden or registration closed merely because the build runs after a deadline.
The pricing script compares configured deadline instants, including prior-year
discounts. It retains month/day compatibility for older payloads.
Timezone identifies the conference; timestamp offsets must be entered explicitly.

The complete matching-reference inventory is in
[Conference content inventory](conference-content-inventory.md). Intentional boundaries:

- `/conference/2026/` page identity, titles, route paths, document names, image paths,
  sponsor campaign identifiers and navigation records stay attached to that year.
  The navigation editor remains the owner of link labels, order and visibility.
- The existing Author Resources table says **October 13–15**, while the homepage,
  registration and at-a-glance say **October 12–14**. The former remains a documented
  exception pending approval to correct content.
- Workshop dates in `program-data.js` classify MeetingHand records; they are not
  interchangeable with the conference end date. Program mapping, logos and the
  generated 2026 presenter profiles remain integration configuration.
- Innovation Day, archives, policy years, board history, event images and copyright
  years are independent facts, not references to the current conference year.
- MeetingHand owns program/speaker/sponsor records and registration transactions.
  Meetup owns events. Both Pages Functions apply the same Luma overrides.
  Substack owns subscription processing and newsletter content. No records, tokens
  or API authentication are copied into CMS content.

### Homepage components

`homepage.json` contains `schemaVersion` and an ordered `sections` array. Every
section has a stable `id`, an allowlisted `type`, a boolean `visible` and the fields
of its component. Hero, Explore and Poster are exclusive to the homepage.
Both selectors reference the same twelve reusable definitions in `.pages.yml`.
Register shared renderers and validators once in `scripts/page-blocks.mjs`.
Template-backed components use `scripts/template-components.mjs` and
`scripts/homepage-fields.json`. Button lists use `page-button` and
`scripts/page-buttons.mjs`. The former numbered Hero actions and single Poster
and Sponsors actions have been migrated to ordered lists with permanent IDs.

Only Recent Events and Sponsors have one visible instance per page because their
carousel and directory controllers use fixed targets. Newsletter forms have
distinct input IDs. The homepage receives event cards at the edge. Other pages
request the same cached server-rendered cards from `/api/recent-events`.
The shared footer initializes Substack. Run `npm run build` before `npm test`
and check the homepage with `node scripts/check-homepage.mjs`.

| Type            | Content fields                                                                                                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hero` | Optional image with alt text and zero or more actions. The first visible Hero supplies the H1 and countdown. Later Heroes use H2. Without a Hero the site title supplies a screen-reader heading. |
| `explore`       | Eyebrow, heading, description; ordered cards with stable ID, visibility, approved style, eyebrow, heading, description, label and URL.                                                      |
| `poster`        | Image/alt, eyebrow, heading/highlight, introductory paragraphs, deadline sentence, callout, benefits heading, ordered benefit records and CTA.                                              |
| `recent-events` | Heading, fallback image/alt and contact text/link. The section and its modal are added/removed together.                                                                                    |
| `sponsors`      | Eyebrow, heading, description, help text, directory link and empty-state text. CMS visibility and MeetingHand's available-data visibility both apply.                                       |
| `newsletter`    | Heading, description, disclosure, archive-link label, email label/placeholder, button and attribution. Substack endpoint and archive destination remain developer-owned.                    |

Text is plain text, escaped for HTML. Highlighted phrases and paragraphs are separate
fields; layout, SVGs, classes, forms, accessible labels and interaction hooks stay in
templates. Cards and benefits allow empty and long lists. The hero's countdown stays nested
to preserve its position. Section IDs are stable content identifiers; existing DOM
anchors remain fixed for integrations and incoming links.

Shared values in editorial text use an allowlist such as `{conference.year}`,
`{conference.posterDeadline}`, `{conference.posterUrl}` and
`{conference.registrationUrl}`. Developer HTML templates use double braces.
These are substitutions, not executable expressions. Unsupported references fail.
Dates and URLs should be changed at their source rather than replaced with literals
in each heading or button.

### CMS operations and validation

The Homepage editor uses native `type: block`, `list`, and `blockKey: type`.
Editors can add a missing supported section, remove/hide optional sections and
reorder them anywhere. Retain stable IDs and public link targets. Native list controls also support card and benefit ordering.
[Block syntax](https://pagescms.org/docs/configuration/fields/block/) and
[list syntax](https://pagescms.org/docs/configuration/fields/) are documented upstream.

Existing CMS editors, merge behavior and media libraries remain intact. Stable IDs
use the UUID field with editing disabled. File operations remain disabled, while
list operations remain available. The editor provides required/plain-text rules,
image selectors, approved choices and ISO-format hints. Build validation additionally
checks real dates, ordering, IDs, unknown fields, local destinations and anchors,
image existence, alternative text, URL schemes and HTML injection.

Navigation fragment validation receives rendered homepage content. Hiding Recent
Events while navigation still links to `/#recent-events` fails with a fragment error.
Coordinate the navigation edit first. Hidden links still undergo URL safety checks.

Hosted acceptance remains pending: confirm UUID creation, block add/remove/reorder,
image selection, blank optional fields and merge behavior in the actual hosted CMS.
Changing a block's type may retain old keys under merge mode; remove and recreate
the section instead if validation reports unsupported fields. If native block
round-tripping proves unsuitable, use fixed typed objects plus an ordered ID list;
no custom plugin is required. Local tests do not establish hosted behavior.

### Rollover and recovery

Conference rollover is a coordinated maintainer task: create the new year's routes
and assets, confirm external event identifiers, update shared settings, navigation,
page titles, program mappings and promotional notices, and run all checks. Preserve
the previous year's historical routes/data. Updating `year` alone is intentionally
insufficient and may fail destination/date validation.

CMS saves are commits on the selected branch. Review the Cloudflare preview associated
with that exact commit, including `/`, `/register/`, `/cfp/`, `/conference/2026/poster/`,
`/conference/2026/tracks/` and `/conference/2026/at-a-glance/`. Check both themes and
phone/desktop sizes, countdown transitions, card links, recent-event modal, sponsors
and newsletter. A failed build may leave the previous preview visible.

For recovery, restore the affected JSON record/file from the last known-good commit,
preserving IDs. Keep schema, templates and build changes together if reverting the
whole feature. Do not edit `dist/` or discard another editor's changes. On initial
fetch the local branch was clean and one commit behind origin: `5e0256e`, a CMS
navigation update hiding a registration submenu link. It was not merged or overwritten;
integration with that commit remains a maintainer step under the no-merge constraint.

### Verification

Homepage tests check the current section order and independently exercise
edits with generated data. Run `node scripts/check-homepage.mjs` after a build
to check the heading, order and viewport overflow in both themes. The historical
HTML stays available for migration review. It is excluded from normal assertions.
Mock integrations in tests and check the hosted editor separately.
are not performed by this implementation.

Local verification on this implementation:

- `npm run lint` and `npm run format`: passed.
- Explicit Prettier checks for the configuration, build modules, tests and docs: passed.
- `npm test`: 173 tests passed across 18 files. Vitest required elevated execution
  because the sandbox blocked its temporary configuration under `node_modules`.
- `npm run build`: passed.
- Homepage DOM comparison and four desktop/mobile dark/light screenshots: matched.
- `npm run audit:a11y -- --skip-build`: 72 page/theme combinations, zero violations.
  The report write required elevated execution after a sandbox permission failure.
- `git diff --check`: passed. No commits, pushes, merges or deployments performed.

The existing separately documented open-mobile-navigation contrast finding is
outside these closed-menu page scans and has not been changed or suppressed.

## Shared footer extraction

The Footer editor reads root `footer.json`, alongside `navigation.json`,
`conference.config.json` and `homepage.json`. `scripts/footer.mjs` reuses conference
validation/reference resolution, the HTML escaper and public-URL validation. It
validates and renders once before `build.mjs` changes `dist/`, and the existing
partial injector inserts that result into every shared footer placeholder. Source
pages remain unchanged. Developer templates and the five SVG icons live under
`src/_partials/footer/`; that directory is removed from deploy output with other
partials. The JSON is not copied to `dist/` or fetched at runtime.

The original footer had a one-column mobile/four-column desktop grid with social
icons inside the identity column. The approved change makes the mobile grid two
columns, moves social links into their own full-width section, and retains the
full-width newsletter and copyright sections. The previously unlinked logo now
links to `/` by default. Mission copy, all original destinations, social icons,
newsletter copy, form action and copyright wording are preserved.

### Footer schema

The root has `schemaVersion: 1` and seven fixed component objects, each with a
stable `id` and `visible` flag. Columns have fixed positions, while their link
collections can be reordered independently. Native object/list fields fit this
fixed structure; no plugin or visual editor is introduced.

| Component           | Editable content                                                                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `identity`          | `logo`, `logoAlt`, `logoUrl`, multiline `mission`                                                                                                |
| `conference`        | `headingSuffix`, ordered `links`; heading prefixes the centralized conference year                                                               |
| `involved`, `about` | `heading`, ordered `links`                                                                                                                       |
| `social`            | Accessible section `label`, ordered social `links`                                                                                               |
| `newsletter`        | Heading, multiline description, email label, placeholder, button label, attribution, success/failure messages; readonly provider/publication URL |
| `copyright`         | Independent copyright `year`, organization, rights text                                                                                          |

Column links contain `id`, `label`, `destination`, `url`, `visible`, `newTab`, and
`condition`. A destination is either `custom` or a stable navigation ID. Shared
destinations resolve the navigation URL at build time, independently of its label
or visibility; their `url` field stays empty. Custom destinations require a URL.
The editor offers the existing shared destinations; new destinations can use
Custom URL. A deleted referenced navigation ID fails validation with a recovery
instruction. Adding a new shared dropdown choice requires a configuration update.
Conditions are `always`, `poster-open`, `cfp-open` and `registration-open`. For the
last three, only the corresponding Conference Settings status `open` or `promoted`
counts as available. Manual visibility must also be true. No dates or status values
are copied into footer data, and clock time never silently hides a link. The initial
poster link uses `poster-open` and `{conference.posterUrl}`; its rendered destination
and visibility match the original. Other links default to `always`.

Social links contain `id`, `platform`, `label`, `accessibleLabel`, `url`,
`visible` and `newTab`. The display label is the icon tooltip; the accessible label
names the link for assistive technology. The five supported platforms and original destinations are:

- LinkedIn: `https://www.linkedin.com/company/pacific-northwest-software-quality-conference`
- YouTube: `https://www.youtube.com/@PNSQC`
- Meetup: `https://www.meetup.com/pnw-software-quality-professionals-pnsqc/`
- Slack: the existing public invitation URL, preserved exactly in `footer.json`.
- Substack: `https://newsletter.pnsqc.org`

The SVGs remain developer-owned and are selected by allowlisted platform names;
editorial content cannot supply arbitrary markup or icon paths. SVGs are decorative,
while each icon link has an accessible label. New-tab links receive
`rel="noopener noreferrer"`. Existing social links keep their same-tab behavior.

### Newsletter integration and validation

Newsletter content, visibility and integration identity are one logical CMS object.
The provider (`substack`) and publication URL (`https://newsletter.pnsqc.org`) are
readonly and validated against the existing integration. Its form keeps the native
POST fallback `/api/v1/free?nojs=true`, `email` input, existing DOM IDs, accessible
labels and live message region. `src/js/substack-subscribe.js` accepts optional per-form success/failure text via
escaped data attributes, retaining its existing defaults for the homepage. It sends
the existing no-CORS POST to `/api/v1/free`, handles validation/network failures and
removes the fallback target when JavaScript is active. The script remains included
once even when footer newsletter visibility is off, because the homepage form also
depends on it. The success message acknowledges that the request was sent, not
that Substack confirmed a subscription: no-CORS responses remain opaque. Endpoint,
request fields, loading and invalid-email handling remain developer-controlled.
No test sends real subscriptions.

Validation rejects missing/unknown fields, invalid versions, duplicate IDs, unsafe
URLs/HTML, missing local images, blank alternatives, unsupported icons/conditions,
invalid booleans and invalid copyright years. Hidden content is also validated.
Link collections have no fixed length limit. The conference heading suffix cannot include
an independently maintained four-digit year. Multiline text is escaped and converted
to line breaks; neither HTML nor arbitrary CSS is accepted.

CMS `operations: false` prevents file creation/deletion while list editing remains
available. Existing media configuration, editors and merge settings are preserved.
Native UUID creation, add/remove/reorder, visibility and media round-tripping still
need hosted verification; local tests do not imply a successful hosted CMS save.

### Responsive footer

The default primary grid has two columns below 1024px and four at Tailwind `lg`
(1024px and wider). This keeps longer labels comfortable on tablets. Hidden columns
are omitted and the grid uses the visible count, capped at two below `lg`. A single
remaining column uses the available width; an empty grid is hidden. Social,
newsletter and copyright follow the grid as full-width siblings in DOM order.
Newsletter copy and form sit side by side at `lg`; input and button stack below
`sm` (640px). Text can wrap even without spaces. Footer links and controls have
44px minimum touch heights; icon artwork remains unchanged. Layout is not editable
in CMS. Copyright remains fixed at 2026 until an editor changes it, independently
of the conference year.

### Footer baseline, checks and recovery

`tests/fixtures/footer/before.html` records the original shared partial.
`node scripts/check-footer.mjs --baseline` captured screenshots before extraction
at 1440, 768, 390 and 320 pixels in dark and light themes. Running it without the
flag captures the new footer at 320, 375, 390, 768, 1024 and 1440 pixels in both
themes. It verifies identical markup across built pages, responsive column
geometry, full-width section placement, form stacking, keyboard order, 44px touch
heights and footer-scoped axe checks. Each viewport/theme also exercises long
content with zero through four visible columns and checks overflow and grid tracks.
Images and geometry are in
ignored `.cache/footer/`. Pixel equality is not expected because the requested
layout changed. The previous full-page homepage screenshot baseline also includes
the old footer and must not be treated as an unchanged-footer expectation.

`tests/build/footer.test.mjs` exercises sample groups, editable destinations,
Substack contracts, ordering, visibility, status conditions, independent years,
escaping and invalid content, and exercises the generated newsletter beside the
homepage form with mocked requests and unique DOM IDs. Existing Substack tests also
cover loading, invalid email and network errors. Final results are recorded in the
implementation handoff below.

Review `/`, `/about/contact/` and `/conference/2026/keynotes-invited-speakers/` in
the Cloudflare preview for the exact CMS save. Footer changes affect every route.
If an edit fails validation, restore the last known-good `footer.json` through a
reviewed Git change while preserving unrelated CMS saves. A feature rollback must
restore the renderer/build/templates together. Never edit generated `dist/` files.
No commits, pushes, merges, deployments or production settings changes are part of
this extraction.

Footer implementation verification:

- Build, lint, source formatting, explicit formatting of the new JSON/modules/tests,
  and `git diff --check`: passed.
- All 206 regression tests passed, including 33 footer tests. Historical navigation
  markup is now tested with a frozen input fixture; current-content assertions and
  keyboard checks respect the CMS-hidden Register submenu. Navigation content and
  runtime behavior were not changed.
- Footer browser checks: all six widths in both themes passed, including long-copy
  and hidden-column variations, with zero footer axe violations.
- Full-site accessibility audit: 72 page/theme combinations (36 routes in each
  theme), zero violations. The audit required elevated execution to write its
  report after the sandbox blocked the initial report write.
- Newsletter submission testing used mocked requests only. Hosted CMS saves and
  live subscription processing were not tested.

For future JSON-only edits, run the full accessibility audit explicitly:
`npm run audit:a11y -- --skip-build` after building. The existing staged-route hook
selects HTML paths and does not by itself identify a footer JSON-only change.

## Conference track collections

The native **Conference — 2026 Track Descriptions** collection manages one JSON
file per track under `content/tracks/2026/`. There is no array file or list of
filenames in the build. Creation and deletion are explicitly enabled; rename is
disabled. Existing editors and media libraries are unchanged.

### Identity, schema and editor behavior

New entries receive a UUID v4 from the native UUID field, with manual editing and
regeneration disabled. `filename: '{fields.id}.json'` generates the file name;
`view.primary: name` provides a readable listing. The listing includes the name,
chair override, visibility and order, with numeric ascending order by default.
Use explicit order numbers (10, 20, 30), not cross-file drag-and-drop. The renderer
breaks equal-order ties by UUID, independent of title and filesystem enumeration.

| Field                   | Meaning                                                                        |
| ----------------------- | ------------------------------------------------------------------------------ |
| `id`                    | Permanent UUID; must match the filename and be unique across years             |
| `name`                  | Editable display title, independent of identity and MeetingHand topics         |
| `anchor`                | Optional protected legacy identifier; new tracks derive one from UUID          |
| `order`, `visible`      | Nonnegative integer ordering and whole-track visibility                        |
| `summary`               | Existing card description                                                      |
| `blocks` | Optional ordered Rich Text, Information List, Image and Text, Call to Action, Table and Card Grid blocks |
| `topics`                | Optional ordered card tags; missing/empty lists are supported                  |
| `style`                 | Controlled gold/processor, cyan/people, purple/lightbulb or emerald/gear style |
| `chair`                 | Optional object with visible, bioRef, name override, photo, photoAlt and title |

The track block selector points at the same six component definitions used by
Website Pages and the homepage. The shared Information List now includes a
**bullets** presentation. Rich Text in prose mode accepts Markdown. The migration
preserved the audience and paragraph boundaries, including a hard line break.
There is no required audience, list heading, sequence or number of blocks.

`scripts/tracks.mjs` checks the allowed block types, builds a local entry map
for category references, and calls `validateBlocks` and `renderBlocks`. The
production build passes the published route map so links can target generated
pages. IDs for blocks and nested items share the year's identity set. Anchors
are checked within each track and generated HTML IDs are prefixed with the track
UUID. The embed context shifts headings below the dialog's H3, up to H6.
Modal grid layouts use the available container width. The existing scroll region
contains wide tables, and Tab and Shift+Tab cycle within the open dialog.

The editor's optional image and button groups can arrive as empty objects on a
card. These placeholders are ignored. Supplied values still pass through the
shared media and URL checks. Track blocks reject active conference substitutions
at any depth. New year collections can reuse the same component references and
validation path. A summary-only track has no Read More control or empty template.

A chair may be absent, hidden, or shown without a photo. A visible chair needs a
name override or a valid reference to `content/bios/<slug>/about.json`. The native
reference field stores the biography slug. The referenced name supplies the default;
an override preserves special display names such as Dr. Gwen Avington. Biography
text is not added to the card. Heather Wilcox and Gwendolyn Avington have existing
records; Satish Kunchakuri does not. Local chair photographs remain explicit because
biography image data is missing or different. A selected photo requires alternative
text. No placeholder chair is created for Tools & Productivity.

### Rendering and year boundaries

`scripts/tracks.mjs` discovers every UUID-named JSON file in the year directory,
validates before the build touches `dist/`, and renders cards and modal templates.
`src/_partials/tracks/` owns layout and icons; `scripts/track-styles.json` owns the
allowlisted class combinations. Tailwind scans these sources. No runtime JSON
fetching, dependency or plugin was introduced. Archive discovery now considers
numeric year directories only, so the tracks directory is not an archive year.

The page route supplies the year. `/conference/2026/tracks/` always uses 2026
records, even if `conference.config.json.year` changes. Records have no duplicated
year field, and active-conference substitutions are rejected in track prose.
All discovered year collections are validated, including ones not published yet.
Future years need a new page with the same card/details markers and one collection
declaration pointing at the new year directory, reusing these fields. Create new
UUIDs instead of moving historical files. No future-year content is seeded.

Pages CMS supports subfolder collections, but an explicit collection per year is
used to make historical editing deliberate. Do not use the filename token
`{year}` for the conference year: it means the entry's creation year.

The original one-column phone/two-column 768px+ layout is preserved. Odd counts
render natural final rows, and zero visible tracks display an announcement message.
The original modal IDs, shared script, colors, icons and photos are retained. The
scrollable modal body now has a keyboard-focusable named region; expanded-content
axe testing found that the original body was not keyboard accessible in Safari.

### Relationship safeguards and limitations

`scripts/track-references.json` is a developer-owned relationship registry, not a
track rendering manifest. It records the four existing IDs/legacy anchors used by
the paper-presenter grouping in `src/js/program-data.js`, which matches external
MeetingHand topic strings. Renaming a track title leaves those topic strings and
presenter groupings unchanged. Existing navigation, footer and CFP links target
the whole tracks page, not individual cards. Historical presentation data and
author records are not modified or deleted.

Deleting a registered track or changing its protected anchor fails build validation.
Hiding remains allowed. New unreferenced tracks can be added or deleted without
changing any code or CMS configuration. When introducing another dependency,
developers must register it using the permanent ID; before retiring a reference,
they must migrate its consumer. Tests check that registered topic strings still
exist in the program configuration. This is not a live MeetingHand relationship
audit, and the build never changes external data.

Native CMS deletion controls cannot enforce conditional relationships before a
save. A deletion can therefore create a failing preview build. Restore the exact
file and UUID from Git history, then hide the track, or coordinate migration of
the dependency with the website team. Do not create a replacement UUID to repair
a deleted reference. A failed build can leave an older successful preview visible.

Page-level introduction, SEO metadata and proposal announcement wording are
unchanged. The SEO description still names the four original tracks; revising it
after changing the track set is a separate editorial task. The announcement's
poster deadline still uses centralized conference settings. Freezing historical
announcement dates is outside this extraction and needs a separate decision.

### Verification and manual acceptance

Run `npm run build`, `npm test`, `node scripts/check-tracks.mjs`, lint, formatting
and `npm run audit:a11y -- --skip-build`. Track checks use the current records
and synthetic lists to verify responsive columns, focus return, scrolling,
long names, all six shared block types and overlap at six widths in both themes. The original fixture
is retained only for historical review.

Archive tests retain their existing assertions but are scoped to biographies and
numeric archive years; track JSON has its own filename/schema tests. No archive
validation is weakened to accept UUID files inside archive directories.

Hosted Pages CMS round-tripping still needs verification: create an unreferenced
fifth track, inspect the generated UUID filename, assign a biography/photo, reorder
topics and tracks, hide/restore it, then delete it. Check the Cloudflare preview
for that exact commit at `/conference/2026/tracks/` in both themes and open every
Read More dialog. Verify the paper-presenter page and navigation remain unchanged.
Use the automated reference-deletion test instead of deliberately breaking a
protected record in a shared preview. This implementation does not commit, push,
merge, deploy or modify production infrastructure.

Historical track extraction results follow. At that point all 236 regression tests passed, including 30 track
tests. The final targeted rerun passed all 55 track/archive checks. Production build,
lint, formatting and diff whitespace checks passed. Browser checks passed at all
five widths in both themes, with unchanged initial card geometry, zero page or
expanded-modal axe violations, and no overflow for the tested collection sizes.
The full-site audit passed all 72 page/theme combinations with zero violations.
Desktop and mobile screenshots were visually reviewed. Hosted CMS saves remain a
manual acceptance step; no commits, pushes or deployments were performed.

## Resource blocks and sponsor data

Both the Homepage and Website Pages selectors use the same Document List and People Cards definitions. The registry in `scripts/page-blocks.mjs` passes the shared heading renderer, identifier set and URL context to both. The horizontal Call to Action layout and optional text after its buttons are shared too.

- `scripts/page-documents.mjs` counts visible entries in each list. A visible item uses one URL or managed file. File references use the Documents media library. Removing a list entry changes only the page record.
- `scripts/page-people.mjs` validates biography slugs against the matching `content/bios/<slug>/about.json` record. Direct Markdown wins over referenced plain text. Only biography text is inherited. A reference must resolve even when direct text overrides it. The board biographies differ from archive biographies, so their original wording is stored locally.
- `scripts/template-components.mjs` resolves the sponsor feed from an allowlisted source year. Existing blocks without a source year retain the 2026 feed. Featured and directory layouts share the same outer template, client fetch, grouping, sanitization and dialog behavior. One visible directory controller is allowed per page. Directory names match MeetingHand after whitespace and case normalization. The display heading is independent.
- For a future rollover, capture and review a sanitized static snapshot of the outgoing year's public sponsor categories and logos. Preserve the response shape used by `src/js/sponsor-directory.js`. Map that year to its stable local source, then register a separate allowlisted source for the next edition and update only the intended new or active records. Verify archived pages with network access disabled. No snapshot or rollover has been performed. The current 2026 feed remains live and can change upstream.

Run `npm run build`, `npm test`, `npm run audit:a11y -- --skip-build` and `node scripts/check-informational-pages.mjs /archive/proceedings/ /about/board_organization/ /conference/2026/sponsors/`. The regression suite uses synthetic editorial changes and mocked MeetingHand responses. Original counts and copy are migration evidence only.
