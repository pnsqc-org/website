# 2026 historical program pages

## Public URL inventory

| Path                                     | Content                                                                     |
| ---------------------------------------- | --------------------------------------------------------------------------- |
| `/archive/2026/`                         | Year landing page under Speakers By Year                                    |
| `/archive/2026/at-a-glance/`             | Schedule, time-zone switch, room map, day links and session details         |
| `/archive/2026/schedule/`                | Permanent redirect to the schedule using the 2025 archive naming convention |
| `/archive/2026/keynotes/`                | Keynotes, invited talks, special guests and panels                          |
| `/archive/2026/workshops/`               | Workshops                                                                   |
| `/archive/2026/paper-presenters/`        | Presenters grouped by topic, with coauthors in presentation details         |
| `/archive/2026/speaker?name=<slug>`      | Individual profile                                                          |
| `/archive/2026/presentation?name=<slug>` | Individual presentation                                                     |
| `/data/archive/2026/program.json`        | Local program data for all six page types                                   |

The shared Archive menu links to the year landing page. Its four cards link to the program pages, which also link to each other. All five pages appear in the sitemap. Sponsor data remains in the program JSON. See the [inactive rollover plan](archive-2026-rollover.md).

Example links include [the first day](/archive/2026/at-a-glance/#day-1), [a session](/archive/2026/at-a-glance/#session-13531) and [a speaker](/archive/2026/speaker?name=austin-peck). The existing detail rewrites in `src/_redirects` serve the shared detail shell. A plain static file server needs equivalent rewrite support for these links.

## Editing

Use **Website Pages** to edit the four titles, introductions, SEO fields or surrounding blocks. The archive route selects its structured renderer in `scripts/archive-pages.mjs`. Keep these paths stable. Use the [historical conference records](conference-archive.md) for schedule times, authors, talks and biographies. Session times are local to the event's named time zone. A multi-author biography remains attributed to the submission.

## Local verification on December 22, 2026

Run from the repository root after installing the project's existing dependencies and Playwright browser.

```powershell
npm.cmd run build
npm.cmd test
node scripts/check-archive-pages.mjs
npm.cmd run audit:a11y -- --skip-build --route /archive/2026/at-a-glance/ --route /archive/2026/keynotes/ --route /archive/2026/workshops/ --route /archive/2026/paper-presenters/ --route /archive/2025/paper-presenters/
```

The browser check served built files locally, blocked external requests including site analytics and observed zero MeetingHand requests. It exercised the 375-pixel layout, day and session data, time-zone controls, search, dialogs, detail pages and empty and missing JSON. All 50 sessions and 86 source items were represented. Shared talks retain each contributing item ID. The directories displayed 30 featured entries, 8 workshops and 36 presenters. All 77 presentation and 70 profile link targets resolved against the local program. Representative multi-author and speaker routes were opened with the existing rewrite rules simulated locally.

The archive page generator returned identical HTML and page metadata with the active year set to 2026, changed to 2027 in memory, or omitted. Separate regression checks loaded the active 2026 pages using the captured event as a fixture, plus both existing 2025 archive pages. Automated accessibility checks found no violations across the four historical pages and the 2025 presenter directory in both themes. These counts document this capture only.

Hosted CMS saving and deployed redirects were not exercised. Check the alias and both detail route patterns in a future preview.
