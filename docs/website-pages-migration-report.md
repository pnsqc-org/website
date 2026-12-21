# Website Pages migration report

Work was completed locally on `pages-cms-pilot` from a clean checkout at `5739ff2`. All three pages are published records in the existing Website Pages collection. No new collection, dependency, framework or deployment change was needed.

## Route and content verification

| Page | Original and resulting URL | Record in content/pages |
| --- | --- | --- |
| Proceedings | `/archive/proceedings/` | [ecc6fc6e](../content/pages/ecc6fc6e-8e29-4f0a-ba89-7b32b0c5fdcc.json) |
| Board & Organization | `/about/board_organization/` | [63e6b073](../content/pages/63e6b073-54db-44da-b7f5-ea405a03b218.json) |
| Conference Sponsors | `/conference/2026/sponsors/` | [a9bb30e4](../content/pages/a9bb30e4-02f0-4427-9665-f64182875664.json) |

A one-time comparison checked the original and new built pages. The main content matched after removing whitespace and decorative or screen-reader-only markup. Link destinations and target behavior matched in order, as did image paths and alternative text. Eleven title, canonical and social metadata values matched per route. This comparison is excluded from routine regression testing.

- Proceedings retained the combined 1983–84 entry, all 42 R2 PDFs, filenames, YouTube promotion and home link. The count follows visible entries. The date range in the title, introduction and SEO copy remains editorial.
- Board & Organization retained the overview, seven roster entries, seven inline biographies, roles, seven portraits and three links. Five portrait slugs matched author records. Their biography wording differed, so the profiles preserve the original board text. The short roster and profiles retain independent display names and ordering.
- Conference Sponsors retained the original introduction, promotional text, contact links, five level headings, fallback sizes and empty-state links. MeetingHand remains the source of individual sponsors. The existing modal controller supplies the accessible dialog and title ID at runtime.

## Editing and validation

The shared Page Header and Call to Action support the introductory content and promotions. Document List adds a visible count and managed file or public URL per entry. People Cards adds roster and profile layouts, optional media, local biography overrides and protected references. Both new blocks can repeat on Website Pages and the homepage. Sponsors uses its existing shared controller with featured and directory presentations. The directory can have any number of ordered levels. Only one visible sponsor controller may run per page.

The [volunteer guide](pages-cms-volunteer-guide.md) covers publishing, reordering, visibility, links, media and memberships. The [developer guide](pages-cms-pilot.md) covers the shared architecture and future snapshots. [Migration inventory](website-migration-inventory.md) and [validation inventory](../cms-validation-inventory.csv) now include the migration. Audit entries P113 through P120 record identity, safe destinations, media, relationship and integration checks. Both audit CSVs retain the original 263 rows and have 271 unique IDs. No production check freezes the migration counts, order or wording.

## Local verification

| Check | Result |
| --- | --- |
| Baseline | Build passed and 371 tests passed in 25 files |
| Final build | 36 HTML pages, 34 sitemap URLs and 22 managed page records. No duplicate route errors |
| Regression suite | 383 tests passed in 26 files, including nine new synthetic cases and three records covered by existing discovery tests |
| CMS configuration | Parsed locally. Both selectors reference the same 12 reusable components. All three records matched the declared fields |
| Quality | ESLint, Prettier and Git whitespace checks passed |
| Accessibility | Full axe audit passed all 72 page/theme combinations |
| Responsive | 36 combinations passed at 320, 375, 390, 768, 1024 and 1440 pixels in both themes. Checked overflow, focus, touch targets, duplicate IDs, headings and accessibility |
| Integration | Mocked populated, empty and failed MeetingHand responses. Browser checks confirmed sponsor details, links, Escape and focus restoration on the homepage and directory |
| Editorial trial | An isolated production build passed after editing titles and introductions, adding and reordering content, changing memberships and documents, hiding entries and adding a sponsor level |

The first responsive pass identified insufficient contrast on the YouTube link in the light theme. Adjusting the tinted outline-button colors resolved it. Local comparison screenshots and results are under the ignored `.cache/three-pages/` directory. No trial records were added to the live collection.

## Files

New files include the three records above, this report, `scripts/page-documents.mjs`, `scripts/page-people.mjs`, `src/_partials/homepage/sponsor-featured.html`, `src/_partials/homepage/sponsor-tier.html` and `tests/build/resource-blocks.test.mjs`.

Modified files include `.pages.yml`, `scripts/homepage-fields.json`, `scripts/page-blocks.mjs`, `scripts/page-header.mjs`, `scripts/template-components.mjs`, `src/_partials/homepage/sponsors.html`, `src/css/input.css`, `tests/build/pages.test.mjs`, `docs/pages-cms-pilot.md`, `docs/pages-cms-volunteer-guide.md`, `docs/website-migration-inventory.md`, `cms-validation-inventory.csv` and `cms-validation-implementation.csv`.

Retired static sources were `src/archive/proceedings/index.html`, `src/about/board_organization/index.html` and `src/conference/2026/sponsors/index.html`. Navigation, footer and the published paths remain unchanged.

## Manual acceptance and follow-up

1. In a hosted Pages CMS preview, verify discovery, media selection, reference selection, editing, save and restore. Check any proposed unpublishing against incoming links.
2. In a Cloudflare preview, inspect the three paths and homepage. Check actual R2 PDF availability and live sponsor content. The local tests compared URLs and mocked external responses. They did not upload files, call live sponsor services or verify every remote PDF.
3. Before rollover, review and preserve a year-specific sponsor snapshot including required logos. The 2026 source is pinned independently of the active conference, but the live provider can still change its data. No snapshot or 2027 rollover was performed.

No changes were committed, pushed or deployed. No R2 objects, MeetingHand records, production settings or permissions were changed.
