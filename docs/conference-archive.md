# Historical conference editions

## Build and review

Run `npm run build` from the repository root. The public resource is `/data/archive/2026/program.json`. The archive program loader already requests that URL. One response keeps speaker, presentation and schedule links consistent and avoids requiring another request for sponsors. The private capture manifest and API responses stay outside the public build.

Use `npm test -- tests/build/conference-archive.test.mjs` for the focused checks. The build uses only the checked-in source structure for an imported edition. Neither the Phase 1 cache nor a MeetingHand request is needed to rebuild it.

## Import an edition once

After reviewing the [Phase 1 capture](meetinghand-capture.md), run the following command for a year without existing archive records.

```powershell
node scripts/import-conference-archive.mjs 2026
```

The 2026 import is already complete. The importer checks the manifest and SHA-256 digests of review files, normalizes public records and refuses to replace either existing source directory. There is no force option. For a later reconciliation, run a clean import in a separate working copy and review the differences before transferring specific corrections. Never remove editorial records to unblock the importer.

## Authoritative source

| Location                                        | Purpose                                                                                                |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `content/<year>/<presentation-slug>/about.json` | One talk per folder, with ordered author records, presenter slugs, topic reference and HTML fields     |
| `content/editions/<year>/about.json`            | Event, time zone, program days, sessions, ordered items, categories, tracks, sponsors and image hashes |
| `content/editions/<year>/bios/<slug>.json`      | Frozen people, affiliations, biographies, media and historical references                              |
| `src/images/archive/<year>/`                    | Edition-specific speaker images and logos                                                              |
| `src/images/people/`                            | Reused local photographs protected by edition checksums                                                |

The build chooses the edition loader when an edition record exists. Legacy years such as 2025 continue using shared `content/bios/<slug>/about.json` records. An imported edition never looks up current profile values. Earlier presentation references are checked separately and never added to the current year's program.

In Pages CMS, use the three **Archive - 2026** entries. Edit public text, local media paths, schedule details and sponsor information there. Preserve the historical slugs and IDs. For a replacement photograph, add a new file under the edition folder and update its path. Do not replace a shared file in place. Keep historical link changes under code review. CMS merge mode preserves other record fields.

HTML fields retain the approved capture markup. Use paragraphs, lists, emphasis and ordinary HTTP or HTTPS links. Active markup, arbitrary attributes, credentials, unknown media paths and unpublished records fail validation. A blank optional biography or photo is allowed. The original submission biography is maintained separately from each individual profile.

New CMS presentations use `content/<year>/<slug>.json` alongside imported folders. New people use the existing edition bios directory. The file or folder name must match the slug. For local records, the build derives permanent IDs from that slug. It validates hidden records before excluding them from public resources. CMS author and presenter selections determine published credits. Original submission author IDs remain attached to matching people. See the [volunteer guide](pages-cms-volunteer-guide.md).

## Relationships and output

- Edition, schedule, sponsor and topic IDs retain their MeetingHand values within their respective collections. Presentation and person IDs use a source-type prefix. Slugs remain the program lookup keys.
- Each item can reference a presentation slug and original presentation ID. Multiple items can refer to the same talk. Text items, empty sessions, concurrent sessions and breaks retain their source ordering. The schedule is authoritative for times and locations.
- Dates are conference calendar dates. Session times are local wall-clock values in the named IANA time zone. Use the zone key for daylight saving calculations. The captured offset is historical metadata.
- The ordered `authors` array carries author IDs, order, presenter status and supplied institutions. `speakerSlugs` includes coauthors. `presenterSpeakerSlugs` selects the people presenting. The existing loader produces display summaries and lookup maps.
- The normalizer and serializer preserve the archive program contract and add `conference`, `schedule`, `tracks` and `sponsors`. Submission HTML is available as `abstractHtml`, `objectivesHtml` and `submissionBiography`. Only a sole presenter on a single-author submission receives that biography automatically.
- No routine production validation depends on a particular number of talks, people, days or sponsors. See the [2026 reconciliation](archive-2026-reconciliation.md) for the one-time comparison.
