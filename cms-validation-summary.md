# PNSQC Pages CMS validation audit

**19 December 2026 · pnsqc-org/website · pages-cms-pilot · 4cb7b10b32e029ed5129b7893336a9c9f2a90a2c**

**Recommendation** — Make current published CMS records the expected content for integration tests. Move extraction comparisons out of the default suite after acceptance. Keep independent synthetic cases for behavior, safety and accessibility. Change publication rules only after renderers handle missing values.

The [Sheets-ready inventory](cms-validation-inventory.csv) covers 112 production validation findings, 81 Vitest findings, 8 standalone checks, 15 CMS schema findings, 39 rendering findings and 8 pipeline findings. These are grouped rules and scenarios, not counts of distinct failing tests. It includes the existing uncommitted homepage test change. Line numbers refer to that working tree.

## What blocks editors today

| Area | Evidence and consequence |
|---|---|
| Homepage | P047–P051, T016–T026. The updated fixture follows CMS section order but freezes each section’s original DOM. The build still requires a visible hero at array index zero. The hidden-hero test remains. The heading currently lives inside the hero. |
| Shared content | T002–T014, T032–T040, T074–T078. Live tests expect 43 menu items, 9 toggles, specific labels, link positions and footer counts. The original navigation comparison itself uses frozen JSON and HTML. It can still depend on live destinations. |
| Managed pages | P079, P090, T029–T031, T045–T053. Drafts and hidden blocks undergo completeness checks. New governance pages require legacy fixtures. Volunteer parity indirectly fixes 7 departments, 6 benefits and 7 roles. Generic list rendering has no such fixed counts. |
| Conference | P012–P022, R005–R009, R027–R031. Closed registration and hidden timers require full data. Several deadlines must match the conference year. CFP deadline is optional and exempt. Pricing uses browser month/day. Active settings can change dated HTML while the homepage sponsor feed stays on 2026. |
| Tracks and archives | P101–P112, T054–T069, T079–T081. Four referenced tracks are protected, while tests assume exactly four visible originals. The 2025 archive test expects 41 presentations. No exact biography count was found among 113 current bio directories. Shared author references are tied to 2025. |

**Read-only verification.** In-memory validator calls passed the baseline and an Explore/Poster swap. Moving or hiding the hero, emptying a hidden grid, repeating Explore, disabling a countdown with minimal data, omitting a closed-registration deadline, using a prior-year discount and omitting draft SEO description each failed. Other findings are source-based. No full build, browser run, Vitest run or hosted deployment was performed during this audit.

## What runs where

1. Husky pre-commit lines 100–124 run source lint/format, build, Vitest and staged axe. The staged path list misses root CMS JSON, track collections and deletions. The commit-message hook checks three words. CMS web edits cannot be assumed to run local hooks.
2. The package build runs Node then Tailwind. In `build.mjs` lines 920–934, page stubs feed homepage and conference validation. Tracks load by year. Managed pages resolve historical values, check headers, tables, blocks and destinations, then recheck final anchors. Homepage validation runs again. Footer and navigation resolve against the generated route map.
3. Lines 935–978 assemble output, process bios, remote avatars and archives, inject components and active conference references, then write metadata, sitemap and robots. A year folder alone does not produce a track page. Tests that read dist require fresh output.
4. Vitest discovers `tests/**/*.test.mjs`. Coverage thresholds apply when enabled. The six `scripts/check-*` scripts are separate. Homepage and navigation compare screenshots. Tracks compare saved geometry. Footer and page screenshots alone do not imply pixel equality.
5. No tracked GitHub Actions workflow was found. README documents GitHub-driven Cloudflare Pages builds. Tracked `wrangler-local.jsonc` specifies local npm build and dist output. Hosted commands, branch protections and required checks remain unverified. A failing build would block a deployment using that command. Vitest and axe are separate from it.

## Disposition and sequence

| Order | Proposed work | Engineering days |
|---|---|---:|
| 1 | Introduce deterministic page, menu, footer, track and conference factories. Exercise zero, one, many, reorder, remove, restore and invalid cases. Preserve negative assertions and verify specific failure reasons. | 2–3 |
| 2 | Isolate class B checks T006, T016–T017, T025, T029–T032, T045, T055–T056, M003, M005 and M008. Keep functional assertions in the default suite. Compare current records with rendered values, order, links, metadata and accessible controls. | 3–5 |
| 3 | Replace class A limits and positional assumptions. Separate safe storage from publication completeness. Handle missing template values before changing CMS requirements. Verify drafts produce no output and cannot leak through category lookups. | 3–5 |
| 4 | Resolve year-specific routes, pricing instants, status precedence, historical settings and vendor mappings. Exercise two editions in one build and preserve approved archive membership and reciprocal references. | 3–5 |
| 5 | Expand staged accessibility coverage and verify hosted checks with maintainers. Run full build, tests and axe on representative CMS edits before rollout. | 1–2 |

Estimated **12–20 engineering days** for one engineer, excluding policy review, provider changes or a new CMS architecture. The estimate assumes existing components and APIs remain available.

**Warn with a safe fallback** — Class C covers anomalous copyright years, redundant external flags, long symbols, percentage display drift, payment explanation where policy permits, inherited SEO metadata, absent portraits and unused social handles. Never silently accept contradictory payment data or missing accessible names.

**Keep blocking** — D covers identity, schemas, output collisions, working public links, table consistency and valid dates. E covers escaping, URL and file safety, payment allowlists and privacy. F protects rendered headings, names, keyboard access and contrast. Keep G where a real consumer requires it and H for year-specific records and relationships. Synthetic dates, counts and labels in isolated mock data do not themselves constrain editors.

**Decisions before implementation** — Class I includes who approves policy changes, what replaces the hero heading, which widgets may repeat, whether drafts reserve routes, how to retire referenced records, and which settings own annual rollover. Confirm the Cloudflare project’s build and required checks separately. Removing checks before these dependencies are addressed risks missing headings, stale pricing, lost archives and broken navigation.
