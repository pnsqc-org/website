# Annual conference archive and rollover

Run from the repository root with Node 22, installed project dependencies and Playwright Chromium. Keep a private backup of the approved capture. The public build needs only repository sources. Capture and import are separate maintenance operations.

## Review an existing edition

```powershell
npm run archive:conference -- --year 2026 --dry-run
npm run build
npm run archive:conference -- --year 2026 --verify
```

Both maintenance commands are offline. Dry-run reads an existing capture, verifies checksums, normalizes in memory and reports prospective media additions and attribution notes. Verify additionally compares the original import with source records and the current build with published records. Investigate any difference, including approved CMS changes. Record accepted differences separately and preserve the baseline. Never reimport over editorial corrections. These comparisons require the private review cache and are deliberately outside CI.

## Archive 2027 after its program is final

1. **Manual** — Confirm event identity, dates, release authorization and year. Add a 2027 entry to `scripts/meetinghand-fields.json` with confirmed numeric field IDs for `abstract`, `objectives` and `biography`, plus ISO `workshopDate`. In 2026 the IDs were 1469, 1470 and 1471. Verify the API still uses `pnsqc-2027`, the expected response format and permitted media hosts. Review the profile generator in `build.mjs`, currently targeted at 2026, before relying on 2027 supplements.
2. **Operator starts automated capture** — Run `npm run archive:conference -- --year 2027` once. Review the event ID and timestamp in `.cache/meetinghand/2027/manifest.json`. Existing editions are protected.
3. **Automated** — Capture discovers distinct submission references and requests full records. Check discovered, successful and failed IDs. Use `npm run archive:conference -- --year 2027 --resume` only for interrupted drafts. Resume reuses the saved event. See [capture recovery and locking](meetinghand-capture.md).
4. **Automated with review** — Inspect download failures, hashes, image decoding and localized paths. Confirm photo, logo and embedded image permissions.
5. **Manual review of automated matches** — Compare local bios, author photos, generated profiles, titles, affiliations and previous talks. Match people individually. Preserve group credits.
6. **Automated preview** — Run `npm run archive:conference -- --year 2027 --dry-run`. Resolve integrity errors before writing sources.
7. **Manual** — Read the private report.md, manifest and review JSON. Reconcile days, items, papers, authors, tracks and sponsors against that year's feed. Keep raw data and contact information private.
8. **Editorial approval** — Confirm ambiguous names, attribution, missing fields, public visibility and link rights. Document exceptions. Lock the reviewed cache with a FINALIZED marker as described in the capture guide. Run `npm run archive:conference -- --year 2027 --import` only after sign-off. This writes new source records and assets once. Inspect any partial write before retrying.
9. **Automated** — Run `npm run build` and `npm run archive:conference -- --year 2027 --verify`. Check the generated program and local images. Never edit dist.
10. **Manual setup, automated rendering** — Create five Website Pages following the [2026 routes](archive-2026-pages.md), with new IDs, SEO, year-specific copy and links. Review the room map and schedule. The build attaches the shared archive sections.
11. **Manual** — Adapt the three year-specific collections in `.pages.yml`, including person references and paths. Test hosted editing, optional field removal, ordering, hiding, restoration and publication on a review branch.
12. **Manual** — Add the approved landing link under Speakers by Year in `navigation.json`. Keep earlier editions reachable.
13. **Manual and automated** — Generate a fresh [URL inventory](archive-2026-rollover.md) from live slugs. Compare queries, day anchors, retained pages and detail rewrites.
14. **Automated** — Adapt the 2026-specific browser and isolation fixtures for the new edition and next year. Run the checks below. Inspect blocked requests and verify all archive media locally.
15. **Manual** — Review an authorized Cloudflare preview on desktop and mobile. Test both themes, keyboard focus, detail deep links, redirects and image requests with MeetingHand blocked.
16. **Approval required** — Record reviewer, snapshot, unresolved exceptions and release decision. Stop if any release issue remains.
17. **Separate approved rollover** — Preserve the outgoing configuration under `content/conferences/YYYY.json`. Prepare real next-year destinations, tracks, sponsors, integrations and profile generation before changing the active configuration. Check dates and registration.
18. **Manual** — Activate only approved historical mappings. Preserve queries and fragments. Confirm static route precedence on preview before permanent redirects.
19. **Automated and manual** — Repeat checks for both years. Compare historical program data and page content. Exercise the new active feed independently.
20. **Release approval required** — Publish through the normal reviewed workflow. Verify deployed routes, cache behavior and rollback readiness.

## Local regression checks

```powershell
npm run lint
npm run format
npm test
npm run build
node scripts/check-archive-isolation.mjs
node scripts/check-archive-pages.mjs
node scripts/check-navigation.mjs
npm run audit:a11y -- --skip-build
```

The isolation fixture uses temporary 2027 route placeholders and a copied configuration. It compares 2026 program JSON and page bodies with fetch disabled. It cannot validate real next-year content or host routing.
