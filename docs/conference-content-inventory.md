# Conference reference inventory

Snapshot of current-conference literals and extracted references during the homepage
migration. Line numbers are inspection aids, not build contracts. `content/2025/`
and `content/bios/` remain historical archive/biography sources; no archive records
are rewritten. Source image/document filenames are immutable references, not dates
to advance when changing the conference year.

The authoritative shared settings are in `conference.config.json`. The homepage
references them through `homepage.json` and developer templates. See the pilot
report for migration exceptions, external ownership and rollover requirements.

| Source                                                                                                                  | Matching lines                                                                       | Treatment                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| [src/about/board_organization/index.html](../src/about/board_organization/index.html)                                   | 94                                                                                   | Independent event, archive, policy or organization history; preserved.                                               |
| [src/about/governance/code-of-conduct/index.html](../src/about/governance/code-of-conduct/index.html)                   | 129                                                                                  | Independent event, archive, policy or organization history; preserved.                                               |
| [src/about/governance/generative-ai-policy/index.html](../src/about/governance/generative-ai-policy/index.html)         | 42                                                                                   | Independent event, archive, policy or organization history; preserved.                                               |
| [src/archive/2025/at-a-glance/index.html](../src/archive/2025/at-a-glance/index.html)                                   | 317                                                                                  | Independent event, archive, policy or organization history; preserved.                                               |
| [src/become-a-sponsor/index.html](../src/become-a-sponsor/index.html)                                                   | 2, 3, 31, 37, 48, 111, 314, 547                                                      | Review as year-specific page identity, historical text or integration mapping during rollover; not blindly replaced. |
| [src/cfp/index.html](../src/cfp/index.html)                                                                             | 3, 48, 51, 53, 57, 61, 167, 216, 345                                                 | Shared date/location/URL tokens extracted where applicable; year-specific routes and session milestones preserved.   |
| [src/conference/2026/at-a-glance/index.html](../src/conference/2026/at-a-glance/index.html)                             | 2, 3, 23, 24, 37, 48, 93, 94                                                         | Shared date/location/URL tokens extracted where applicable; year-specific routes and session milestones preserved.   |
| [src/conference/2026/author-resources/index.html](../src/conference/2026/author-resources/index.html)                   | 2, 3, 92, 93, 102, 201, 202, 241                                                     | Known October 13–15 discrepancy preserved; author milestones/documents remain page-specific.                         |
| [src/conference/2026/keynotes-invited-speakers/index.html](../src/conference/2026/keynotes-invited-speakers/index.html) | 2, 3, 27, 35, 41, 47, 71                                                             | Review as year-specific page identity, historical text or integration mapping during rollover; not blindly replaced. |
| [src/conference/2026/paper-presenters/index.html](../src/conference/2026/paper-presenters/index.html)                   | 2, 3, 24, 32, 48                                                                     | Review as year-specific page identity, historical text or integration mapping during rollover; not blindly replaced. |
| [src/conference/2026/poster/index.html](../src/conference/2026/poster/index.html)                                       | 2, 3, 27, 35, 63, 87, 200, 266, 329, 338, 357, 362, 400, 402                         | Shared date/location/URL tokens extracted where applicable; year-specific routes and session milestones preserved.   |
| [src/conference/2026/sponsors/index.html](../src/conference/2026/sponsors/index.html)                                   | 2, 3, 27, 42                                                                         | Review as year-specific page identity, historical text or integration mapping during rollover; not blindly replaced. |
| [src/conference/2026/tracks/index.html](../src/conference/2026/tracks/index.html)                                       | 2, 3, 42, 43, 48                                                                     | Shared date/location/URL tokens extracted where applicable; year-specific routes and session milestones preserved.   |
| [src/conference/2026/workshops/index.html](../src/conference/2026/workshops/index.html)                                 | 2, 3, 27, 35, 52                                                                     | Review as year-specific page identity, historical text or integration mapping during rollover; not blindly replaced. |
| [src/innovation-day/2026-speakers/index.html](../src/innovation-day/2026-speakers/index.html)                           | 2, 3, 4, 5, 28, 33, 36, 58, 108, 159, 190, 213                                       | Independent event, archive, policy or organization history; preserved.                                               |
| [src/innovation-day/index.html](../src/innovation-day/index.html)                                                       | 2, 31, 53, 95, 108                                                                   | Independent event, archive, policy or organization history; preserved.                                               |
| [src/innovation-day/news/index.html](../src/innovation-day/news/index.html)                                             | 67                                                                                   | Independent event, archive, policy or organization history; preserved.                                               |
| [src/js/program-data.js](../src/js/program-data.js)                                                                     | 34, 37, 42, 45                                                                       | Review as year-specific page identity, historical text or integration mapping during rollover; not blindly replaced. |
| [src/js/program-detail-page.js](../src/js/program-detail-page.js)                                                       | 33                                                                                   | Review as year-specific page identity, historical text or integration mapping during rollover; not blindly replaced. |
| [src/js/program-schedule.js](../src/js/program-schedule.js)                                                             | 1098                                                                                 | Review as year-specific page identity, historical text or integration mapping during rollover; not blindly replaced. |
| [src/js/substack-subscribe.js](../src/js/substack-subscribe.js)                                                         | 24                                                                                   | Review as year-specific page identity, historical text or integration mapping during rollover; not blindly replaced. |
| [src/register/index.html](../src/register/index.html)                                                                   | 3, 27, 65, 104, 131, 132, 136, 137, 150, 161, 168, 350, 365, 369, 424, 430, 434, 469 | Shared date/location/URL tokens extracted where applicable; year-specific routes and session milestones preserved.   |
| [src/volunteer/index.html](../src/volunteer/index.html)                                                                 | 281                                                                                  | Review as year-specific page identity, historical text or integration mapping during rollover; not blindly replaced. |
| [src/_partials/footer.html](../src/_partials/footer.html)                                                               | 82, 87, 94, 101, 115, 225                                                            | Review as year-specific page identity, historical text or integration mapping during rollover; not blindly replaced. |
| [src/_partials/homepage/hero.html](../src/_partials/homepage/hero.html)                                                 | 12, 13, 38, 50                                                                       | Developer template; shared tokens resolve from conference settings, API endpoints remain integration-owned.          |
| [src/_partials/homepage/sponsors.html](../src/_partials/homepage/sponsors.html)                                         | 3                                                                                    | Developer template; shared tokens resolve from conference settings, API endpoints remain integration-owned.          |
| [navigation.json](../navigation.json)                                                                                   | 14, 33, 50, 59, 68, 77, 86, 114, 123, 197, 199                                       | Navigation editor owns links and labels; pending remote CMS commit preserved.                                        |
| [build.mjs](../build.mjs)                                                                                               | 19, 31, 811, 818                                                                     | Review as year-specific page identity, historical text or integration mapping during rollover; not blindly replaced. |

## Remaining ownership boundaries

- `src/js/program-data.js`: workshop classification date, year-specific avatars and
  MeetingHand record IDs. These are adapter settings, not conference date defaults.
- `build.mjs`: 2026 logo and presenter-profile output path remain tied to the existing
  program integration. Do not change them merely because the current year changes.
- `src/register/index.html`: pricing amounts, venue contacts, transport/parking,
  accommodation offers and reception-specific date/time remain page content.
- CFP and poster status/policy notices require editorial review when status changes;
  settings do not guess replacement prose or external service availability.
- `functions/index.js`, `functions/_lib/meetup-api.mjs`,
  `functions/_lib/recent-events.mjs`, `functions/_lib/luma-map.mjs`: request-time
  Meetup rendering, caching and Luma URL overrides; unchanged.
- `src/js/sponsor-directory.js` and program modules consume MeetingHand records.
- `src/js/substack-subscribe.js` and shared footer forms consume Substack; unchanged.
- `site.config.json` owns global SEO/social defaults; the homepage source metadata
  remains unchanged. Historical preview-image years are not conference settings.
