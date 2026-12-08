# Website migration inventory

The approved informational migration now has 17 records in `content/pages/`, alongside
the existing Volunteer and Donate records. Their former source HTML is preserved in
`tests/fixtures/pages/informational/` for regression comparisons. Public routes remain
unchanged. The assessment and proposal below are retained as the pre-implementation
inventory; the new Table block and shared presentation extensions were approved.

Author Resources uses the explicitly approved centralized October 12–14 dates.
Other existing annual wording and document versions are preserved. Board/Organization,
Innovation Day speakers, student committee/ambassadors and news remain deferred.
No production, hosting, dependency, commit or push changes are part of this work.

Local baseline and comparison artifacts are under `.cache/informational-migration/`.
Hosted CMS operations, publication controls and Cloudflare preview approval still
require manual acceptance. These artifacts are ignored local files, not deployed assets.

### Local verification (December 8, 2026)

- 350 tests passed in 24 files. Preservation checks cover source text, heading order,
  link behavior, images/alt text, bookmarks, policy lists, SEO and canonical URLs.
- Lint, source formatting, explicit CMS/script/document/JSON formatting and production
  build passed. The build produces 36 HTML pages and 34 sitemap URLs.
- Full-site axe audit: 72 page/theme combinations, zero violations.
- Managed-page browser checks: 228 combinations across 320, 375, 390, 768, 1024 and
  1440px in light/dark themes; no horizontal overflow or focus/touch-target failures.
  The final CFP/Poster adjustments also passed 24 targeted combinations.
- Current remote `pages-cms-pilot` and local HEAD both matched
  `665e26c97c3ecdeea714fcb64886046203e5f038` when checked. Nothing was committed or pushed.

Screenshots use `*-before-*` and `*-after-*` names in the artifact directory.
`after-checks.json` contains the full browser results; `targeted-checks.json` records
the last affected-route rerun. `reports/axe-report.json` contains the full-site audit.

Before release, manually exercise the hosted editor's New Entry/defaults, optional
fields, document picker, galleries, table rows/columns, visibility, ordering and
publish/restore behavior. Review the exact branch diff and side-by-side screenshots
in the Cloudflare preview, particularly Sponsor, Poster and Innovation Day. Automated
content and accessibility checks do not prove pixel-identical appearance. Confirm
governance review permissions and preserve outgoing conference settings before rollover.

| Route or shared content                                | Classification                                         | Migration fit / additional work                                                     |
| ------------------------------------------------------ | ------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `/volunteer/`                                          | General CMS page                                       | Implemented with shared blocks                                                      |
| `/about/donate/`                                       | General CMS page                                       | Implemented with protected payment group                                            |
| `/`                                                    | Shared website component / specialized homepage editor | Retain existing homepage blocks and integrations                                    |
| `/about/`                                              | General CMS candidate                                  | Initial text, image/text, cards and information lists; verify presentation          |
| `/about/contact/`                                      | General CMS candidate                                  | Initial information lists and email links                                           |
| `/about/board_organization/`                           | Specialized people collection candidate                | Future person-grid and biography support                                            |
| `/about/governance/cancellation-policy/`               | General CMS candidate                                  | Initial text blocks; preserve policy wording                                        |
| `/about/governance/code-of-conduct/`                   | General CMS candidate                                  | Initial text blocks                                                                 |
| `/about/governance/conflict-of-interest-policy/`       | General CMS candidate                                  | Requires reusable table support                                                     |
| `/about/governance/document-retention-policy/`         | General CMS candidate                                  | Initial text/list blocks                                                            |
| `/about/governance/financial-policy/`                  | General CMS candidate                                  | Initial text/list blocks                                                            |
| `/about/governance/generative-ai-policy/`              | General CMS candidate                                  | Initial text/list blocks and heading review                                         |
| `/about/governance/privacy-compliance-policy/`         | General CMS candidate                                  | Initial text/list blocks                                                            |
| `/about/governance/whistle-blower-policy/`             | General CMS candidate                                  | Initial text/list blocks                                                            |
| `/become-a-sponsor/`                                   | General CMS candidate                                  | Requires table and hero presentations                                               |
| `/cfp/`                                                | General CMS candidate                                  | Requires table/hero support and centralized conference references                   |
| `/register/`                                           | External integration / developer application           | Preserve registration destinations and date-sensitive pricing; table adapter needed |
| `/conference/2026/tracks/`                             | Specialized CMS collection                             | Retain existing year-organized track records and modal renderer                     |
| `/conference/2026/keynotes-invited-speakers/`          | External integration                                   | Future approved program/person-directory block                                      |
| `/conference/2026/paper-presenters/`                   | External integration                                   | Retain program/profile relationships                                                |
| `/conference/2026/workshops/`                          | External integration                                   | Future approved program-directory block                                             |
| `/conference/2026/sponsors/`                           | External integration                                   | Future approved sponsor-feed block                                                  |
| `/conference/2026/at-a-glance/`                        | Developer application                                  | Schedule, filters, room map and modal behavior                                      |
| `/conference/2026/author-resources/`                   | General CMS candidate                                  | Conference reference and resource/download support needed                           |
| `/conference/2026/poster/`                             | General CMS candidate                                  | Conference reference and promotional presentation support needed                    |
| `/innovation-day/`                                     | General CMS candidate                                  | Additional hero/gallery presentations needed                                        |
| `/innovation-day/donations/`                           | General CMS candidate                                  | Initial blocks fit; separate approved payment mapping needed                        |
| `/innovation-day/2026-speakers/`                       | Specialized people collection candidate                | Future person-grid support                                                          |
| `/innovation-day/student-committee-and-ambassadors/`   | Specialized people collection candidate                | Future person-grid support                                                          |
| `/innovation-day/sponsors/`                            | General CMS candidate                                  | Requires table support                                                              |
| `/innovation-day/news/`                                | Specialized news collection candidate                  | Future news cards and dated-entry schema                                            |
| `/archive/proceedings/`                                | Historical archive                                     | Preserve proceedings; future resource-list editor possible                          |
| `/archive/2025/at-a-glance/`                           | Historical archive                                     | Retain archive data and schedule application                                        |
| `/archive/2025/paper-presenters/`                      | Historical archive                                     | Retain author/presentation collections and relationships                            |
| `/_program-detail/`                                    | Developer utility                                      | Preserve program-detail template and routing                                        |
| `/404.html`                                            | Developer utility                                      | Preserve error-page behavior                                                        |
| Navigation, footer, conference configuration, media    | Shared website components                              | Existing editors remain authoritative                                               |
| `content/bios/`, numeric year presentation directories | Specialized CMS collections / historical archive       | Do not replace with generic page records                                            |

For each future migration: capture rendered HTML/screenshots; inventory integrations
and references; map content to existing blocks; approve any new reusable block;
reserve the route; extract exact content; remove its old source shell; verify both
themes and all responsive sizes; review links, metadata, previews and recovery.

## Informational migration assessment — December 7, 2026

Status: analysis and baseline capture only. No page, schema, renderer, CMS editor,
integration or production configuration has been changed. Work is on
`pages-cms-pilot`, clean and synchronized with origin at the start of assessment.

### Scope and baseline evidence

Migrate 17 source pages: About, Contact, all eight governance policies listed above,
Become a Sponsor, Author Resources, CFP, Poster Papers, and Innovation Day overview,
sponsors and donations. Verify the already migrated Donation page without creating
another record. Preserve Volunteer as a regression route.

Every source route in this scope maps to `src/<route>/index.html`, except Donation,
whose authority is `content/pages/donate.json`. Navigation confirms the existing
paths; `/cfp` is an existing navigation spelling and must continue resolving.

Local review artifacts are in `.cache/informational-migration/`:

- `inventory.json`: per-route title, SEO tags, full normalized rendered text,
  headings, anchors, images/alternative text, links and their target/rel attributes,
  tables, lists, interactive elements, script references, layout classes and
  source conference references. Includes the four deferred routes below.
- `*-before.html`: complete built HTML for each scoped and deferred route,
  preserving exact markup as well as the normalized inventory.
- `screenshots.json` and 72 PNGs: 18 scoped pages at 390px and 1440px, both light
  and dark themes. No document-level horizontal overflow at these baseline sizes.
- Reproduction script: `.cache/inventory-informational.mjs`. Browser requests are
  served from local `dist`; external requests are blocked. No submissions or payments.

These ignored artifacts are local evidence, not committed fixtures. After approval,
promote the necessary content baselines into tests before removing source pages.
Build and all 310 tests in 21 test files pass before migration. No new accessibility
audit has been run during this assessment; screenshot capture is not an axe audit.

### Content and integration findings

| Pages                | Preservation concerns and component fit                                                                                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| About                | 20 headings, two images, organization/history/values, governance document links and CTA; existing text, cards, image/text and information blocks with presentation extensions. Preserve its own mission wording.               |
| Contact              | Mailing address and four departmental emails; no contact form, telephone field or external processing integration. Preserve semantic address and generate validated mailto links.                                              |
| Eight policies       | Exact prose, numbered clauses, lists and heading hierarchy; Conflict of Interest also has a table and image. Keep each policy separate and do not infer approval dates or revise wording.                                      |
| Become a Sponsor     | Published prices/benefits, one table, three images, role percentages (58/25/9/8), testimonials, promotional cards and alternating section backgrounds. Recruitment content is separate from the MeetingHand sponsor directory. |
| Author Resources     | One table, one image, 15 existing anchors, document and external presentation links. Existing 2025 agreement links on this 2026 page must remain unchanged. No PaperFox link found in this page.                               |
| CFP                  | One table, three images, testimonial, existing closed-CFP copy and centralized poster deadline reference. Do not invent open/closed transitions absent from the current implementation.                                        |
| Poster Papers        | One table, five images, eight existing anchors including H1/H3, submission URL and deadline references from conference settings. Preserve requirements and existing submission behavior.                                       |
| Innovation overview  | Six images including flags, cards, registration Google Form link, outreach email and linked Google Drive video. These are links, not new embedded integrations.                                                                |
| Innovation sponsors  | One sponsorship table and additional sponsor opportunities; preserve all published amounts and benefits.                                                                                                                       |
| Innovation donations | Same existing Payment Links pattern, but four different Stripe destinations. Add a protected developer-owned group using these exact existing links and amounts.                                                               |
| Donation             | Already discovered and rendered through Website Pages; existing protected payment group remains unchanged.                                                                                                                     |

The six table pages are Conflict of Interest, Become a Sponsor, Author Resources,
CFP, Poster Papers and Innovation sponsors. No scoped page contains a content form,
iframe, video element or interactive disclosure. Shared header/footer JavaScript
and newsletter behavior remain shared and unchanged.

Defer Board & Organization, Innovation speakers and Student Committee/AI Ambassadors
to people collections. The latter combines introductory information with named
people and photographs; preserve the entire page now rather than splitting its
authority. Innovation News is currently static HTML, not a dynamic feed, but has
dated announcement entries and is a news-collection candidate. Preserve it for a
separate migration. There are no separate registration, participant or educational
resource source routes in the Innovation section.

### Proposed component approval

Only six block types currently exist: Rich Text, Call to Action, Card Grid,
Information List, Image and Text, and Payment Links. FAQ, Button Group, Downloadable
Resources, Table, Contact Information and Timeline are not implemented block types.

**Request approval for one new reusable block: Table.** Six existing tables cannot
be represented by the current safe Markdown renderer or block registry. Replacing
them with cards or plain text would alter their relationships and presentation.
It will also support future pricing, schedules and comparison information.

Proposed schema (names are the proposed API, not implemented fields):

```json
{
  "id": "<permanent UUID>",
  "type": "table",
  "visible": true,
  "heading": "Existing section heading, when present",
  "anchor": "existing-anchor-if-any",
  "caption": "Existing caption, when present",
  "accessibleLabel": "Table purpose when no visible caption exists",
  "presentation": "prose",
  "columns": [{ "id": "<permanent UUID>", "label": "Existing column heading" }],
  "rows": [
    {
      "id": "<permanent UUID>",
      "visible": true,
      "cells": [{ "columnId": "<column UUID>", "body": "Safe formatted cell text" }]
    }
  ],
  "firstColumnIsRowHeader": true
}
```

Native Pages CMS configuration: register `table` in the existing `blocks` list;
reuse UUID, visibility and heading definitions. Use strings for headings, caption
and accessible label; text for cells; a controlled select for presentation;
ordered object lists for columns, rows and cells; booleans for row visibility and
row-header behavior. No raw HTML, styles, scripts or arbitrary table attributes.
Column IDs are stable and cells reference them, so column reordering cannot silently
mislabel values. Validate references, unique IDs, cell coverage and content before
rendering. Reject unknown fields and unsafe links through existing validators.

Render native table semantics with caption/accessible name, scoped column and row
headers, and the original cell text and links. Existing tables without conventional
column headings require a controlled headerless/row-header mode rather than invented
editorial headings. Preserve any structural spans found in exact extraction through
validated structural fields only; do not flatten their meaning.
Use existing table typography and borders. Wrap wide tables in a labeled,
keyboard-accessible horizontal scrolling region when needed; the page itself must
not overflow. Verify visible focus and both themes. Estimate: 4–6 engineering hours
including schema, native editor configuration, rendering and focused tests.

**Also request approval for bounded extensions of existing components:**

- Rich Text: preserve ordered-list start values, safe blockquotes and explicit
  nested heading anchors. Add validated heading-anchor metadata rather than raw
  HTML. Preserve H1 anchors through an optional page field.
- Shared presentation: controlled presets for existing heading/hero treatments,
  full-width section backgrounds, spacing and width. Extend existing block
  variants for two/three-column cards, images/galleries, testimonials and existing
  percentage displays. Keep all class names, icons and layout logic in code;
  preserve one renderer with no route-specific dispatch or page-specific templates.
- Information List: semantic postal-address and email entries; generate mailto
  from a validated address. Allow existing resource links to select a document
  through the native Documents media field, with optional description/type/size.
  Maintain visibility and array order. Reuse this instead of adding Contact or
  Downloadable Resources block types merely to duplicate current lists.
- Protected payments: add the Innovation Day group to `scripts/payment-links.json`;
  expose only the group selector, never editable Stripe destinations.
- Conference references: explicit page conference-year context and an allowlist
  of shared value references for supported text/link fields. CMS inputs select
  known values; no arbitrary expressions. Existing active configuration remains
  authoritative. A historical context must resolve a preserved year-specific
  configuration; fail rather than substitute a different active year. Before an
  annual rollover, preserve the outgoing configuration once in the historical
  store. No independently editable duplicate of the active year's deadlines.

Estimate these extensions at 10–16 hours including tests. No separate Timeline or
FAQ block is justified now: existing dates are tables/prose, and author questions
are visible anchored headings, not collapsible disclosures. If detailed extraction
reveals another genuinely missing component, document it before implementation.

### CMS organization and governance controls

Keep the single auto-discovered Website Pages collection, one permanent-ID record
per page, published/unpublished behavior and disabled delete/rename operations.
An optional controlled category field can appear in `view.fields`, `view.sort`
and `view.search`. Native [collection views](https://pagescms.org/docs/configuration/content/view/)
document sorting/search; do not promise category tabs or per-page permissions.
Use the documented [native field types](https://pagescms.org/docs/configuration/fields/)
and existing media libraries, not a custom plugin.

The public GitHub API reports `main` as protected. That flag alone does not prove
required policy review, administrator/App bypass restrictions or deployment branch
selection. Actual hosted CMS membership/roles, detailed repository rules and
Cloudflare settings have not been verified. No `.github` directory/CODEOWNERS file
is present in this checkout. Existing pilot documentation explicitly leaves hosted
access-control acceptance outstanding.

Recommend volunteers save policy proposals on the pilot/review branch. An authorized
PNSQC representative reviews the exact latest diff and preview before a maintainer
merges to the production branch. Enforce required pull requests/reviews and checks,
invalidate stale approvals, and prevent editor/App bypass. Required policy owners
can be configured through protected-branch code-owner review, including protection
of the ownership rules themselves. See [GitHub protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).
These are recommendations, not changes made or controls verified here. A CMS
approval checkbox is not enforcement. No optional approval/revision metadata should
be invented where the source supplies none.

### Implementation and verification after approval

1. Promote content baselines into regression fixtures, including all text, links,
   anchors, media, SEO and table/list semantics. Keep source HTML until equivalence
   can be demonstrated in an isolated render comparison.
2. Implement approved reusable extensions and validation with focused tests.
3. Extract 17 records into `content/pages/`, reusing shared references and payments.
   Preserve all original strings, prices and destinations; do not correct stale
   dates or document versions as part of extraction.
4. Remove each legacy source only as its equivalent record takes over the same
   output route. Verify collision detection, discovery, navigation, footer,
   canonical tags, anchors and sitemap. No new redirects should be necessary.
5. Test create/edit/reorder/hide/publish behavior; malformed data, duplicate IDs,
   unsafe content, invalid references and historical year isolation. Keep Volunteer,
   Donation and specialized pages covered by regression checks.
6. Compare screenshots and content at 320, 375, 390, 768, 1024 and 1440px in both
   themes. Run axe, keyboard/focus/touch-target checks, lint, formatting, the full
   suite and production build. Intercept external requests; no real subscriptions,
   registrations or payments. Inspect tables for header associations and overflow.
7. Update architecture/pilot/volunteer documentation with document/link editing,
   policy review, preview, rollover and recovery instructions. Hosted editor actions
   and a Cloudflare preview remain manual acceptance checks unless access is supplied.

Likely files: `.pages.yml`, `scripts/{pages,page-blocks,content-validation,conference}.mjs`,
`scripts/payment-links.json`, `build.mjs` if required for scoped reference resolution,
`src/css/input.css` for reusable presentation variants, 17 new page JSON records,
the corresponding 17 retired source HTML files, content/browser regression tests
and fixtures, and existing CMS documentation. No new dependency or framework.

Remaining extraction and verification estimate: 16–24 engineering hours; combined
estimate approximately 30–46 hours, excluding approval turnaround and hosted access.
Main risks are exact policy/list preservation, existing inconsistent annual content,
public anchor compatibility, varied page layouts, and unverified hosted publication
controls. Any discrepancy stays visible for review rather than being silently fixed.
