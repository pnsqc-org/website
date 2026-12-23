# 2026 archive acceptance report

December 22, 2026 · pages-cms-pilot · Pending editorial and hosted acceptance

**Local independence passed.** Historical pages and their program can be rebuilt and used after MeetingHand disappears. The archive reproduces the approved public review set with the gaps below. The upstream event had `program_visible=false`. Confirm publication intent before release. The private manifest still has `finalized=false`. No new capture, rollover, redirect activation or deployment was performed.

## Implementation and inventory

The [file inventory](archive-2026-files.csv) covers phases 1–5 relative to 5ef3c06, including untracked deliverables. It lists 216 additions, 15 modifications and no removals. Private captures and generated output are excluded.

The existing Website Pages renderer, navigation, program normalization, schedule, directory, detail views, modals, build and theme system serve historical content. New modules capture, review and localize MeetingHand data, import and validate editions, apply editorial visibility, render archive controls and run offline checks. Phase 5 adds the maintenance command, two-build isolation test and responsive matrix. It fixes workshop overflow at 768 pixels and removes unpublished siblings from generated archive navigation. Both validation inventories include P125–P131.

| Source | Structure and editor |
| --- | --- |
| content/editions/2026/about.json | Conference, schedule days, sessions, items, categories, tracks, sponsors and media digests. Archive - 2026 conference and schedule |
| content/editions/2026/bios/*.json | Permanent person slug, provenance, affiliation, biography, avatar and links. Archive - 2026 speakers and authors |
| content/2026/<slug>/about.json or content/2026/<slug>.json | Imported or locally added presentation, speaker and presenter references, schedule linkage, text and optional resources. Archive - 2026 presentations and workshops |
| content/pages/*.json | Website Pages owns the landing cards, introductions, SEO and publication status |
| dist/data/archive/2026/program.json | Generated year, source, conference, categories, tracks, sponsors, schedule, speakers and presentations with resolved references, session information and HTML/text fields |

See the [complete public route list](archive-2026-pages.md) and [144 historical mappings](archive-2026-url-map.csv). All 77 presentation and 59 original person slugs matched. Eleven coauthor profiles add detail destinations. Four live program pages have equivalents. Keep author resources, poster, tracks and sponsors at their existing paths until suitable replacements exist. Sponsor records and logos are archived without a standalone sponsor page.

## Capture comparison

The private review capture for event 4431, pnsqc-2026, October 12–14 in America/Los_Angeles reproduced all 148 source JSON records. Published JSON matched the build serializer. No normalization loss was found in the compared fields.

| Captured | Archive result |
| --- | --- |
| 3 days, 50 sessions and 86 items | Dates, times, rooms, sequence, IDs, descriptions and durations matched. 81 presentation entries became 77 distinct talks plus 5 schedule text items |
| 23 speakers | 4 keynote, 3 invited, 15 special guests and one uncategorized. Speaker category assignments and supplied short bios matched |
| 8 workshop sessions and 10 entries | 8 distinct workshops. Overall talk types comprise 8 workshops, 36 papers, 6 keynote, 5 invited, 4 panel and 18 session records |
| 36 distinct submissions, 47 author credits | All retrieved. 36 presenter and 11 coauthor credits preserved with author IDs and order. All 108 abstract, objective and biography fields matched exactly. Four tracks retained |
| 51 local profile matches | 70 people including the panel identity and overlapping presenter. 15 prior presentation references retained |
| 15 sponsors in 5 categories | Matched including logo filenames, order and links after localization |
| 38 downloads and 40 local assets | 23 speaker photos, 15 logos, 38 local photos and two fallback images. All 76 edition image hashes matched built files. No embedded images in capture |

**Retrieval and media failures** — Zero failed submissions or assets. The approved review data provided no paper, slide or recording URLs to transfer. External sites and future linked files remain outside the snapshot.

**Missing at source** — Twelve profiles lack individual bios, eleven lack photos and Special Guest 5357 has no separate abstract. Sessions 13950 and 14130 have no room and four more are TBD. Speaker 5630 uses a supplemental photo. Do not invent missing information.

**Attribution review** — Confirm Harold Wilson's shared identity, four schedule-only PNSQC Panel references, sponsored names and eight multi-author biographies. Submission-level text remains intact. See [record IDs and exceptions](archive-2026-reconciliation.md).

**Intentional exclusions** — Raw responses, private configuration, unpublished records and contact data stay out of public output. One contact redaction was recorded. Review rights and free text before publication.

## Local verification

- Production build and validators passed. All 419 tests in 31 files passed. Lint and formatting passed. The 2025 program retained its [previous checksum](archive-2026-reconciliation.md).
- Offline preview and verification passed with no missing assets. Two isolated builds with fetch disabled produced identical historical JSON and five main page bodies under 2026 and simulated 2027. Temporary next-year route placeholders satisfied active navigation validation. The shared header can change with the active year.
- Chromium blocked external traffic and served only local files, simulating detail rewrites. No MeetingHand requests occurred. Navigation, schedule timezone controls, search and reset, dialogs, image decoding, links, local fragments, missing and empty JSON states passed. All 147 detail URLs opened with matching names or titles. No active countdown or registration controls appeared.
- Landing, schedule, three directories and representative speaker and presentation details passed at 320, 375, 390, 768, 1024 and 1440 pixels in light and dark themes. Navigation keyboard and axe checks passed. The full axe run found zero violations across 41 routes in each theme. Automated checks cannot establish full accessibility.
- Active schedule and three directories loaded using a local event fixture. The 2025 presenter and schedule routes also loaded. No live service availability claim is made.
- Temporary CMS records exercised additions, corrections, ordering, optional link removal, hiding and restoration, unsafe URLs, referenced deletion and page publication. Published links to a draft require correction. Generated sibling links omit drafts.

## Approval checklist

1. Resolve or explicitly accept the source gaps and identity questions. Confirm release intent, media rights, capture lock and private backup.
2. In hosted Pages CMS, confirm collection discovery, reference pickers, edits to nested imported records, new records, optional field clearing, ordering and draft/restore behavior. Check that hidden provenance survives save. Use disposable review content.
3. On an authorized Cloudflare preview verify all [archive routes](archive-2026-pages.md), deep links, query preservation, day and session anchors, mobile menus, keyboard and screen reader behavior. Block MeetingHand and inspect network requests. Check the active 2026 pages and 2025 archive separately.
4. Approve a separate rollover using the [annual runbook and 2027 instructions](annual-conference-archive.md). Verify real next-year integrations and [candidate redirects](archive-2026-rollover.md) before release.
