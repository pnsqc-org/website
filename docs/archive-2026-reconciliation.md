# 2026 archive reconciliation

The December 22, 2026 import used the approved Phase 1 review snapshot for event 4431, `pnsqc-2026`. Raw API responses were excluded. The event-level MeetingHand setting `program_visible` was false. The existing PNSQC program uses the public feed independently of that setting. The import followed the approved review set of published speakers, published sponsors and accepted submissions. Confirm release intent before linking the archive publicly.

## Record comparison

| Source                                   | Result                                                                                                     |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 3 days, 50 sessions, 86 items            | Same order, dates, times, locations, session descriptions, durations and item IDs                          |
| 81 presentation entries and 5 text items | 77 distinct talks and all original item links                                                              |
| 36 accepted papers, 47 author entries    | 36 presenters and 11 coauthor entries, with original author order and IDs                                  |
| 108 submission fields                    | Exact matches for 36 abstracts, 36 objectives and 36 submission biographies                                |
| 23 top-level speakers                    | 4 keynote, 3 invited, 15 special guests and 1 uncategorized                                                |
| 70 people and group profiles             | 23 top-level records, 1 panel identity and 47 authors, with one overlapping identity                       |
| 51 supplemental profiles                 | All matched, including 15 prior-year presentation references                                               |
| October 14 workshops                     | 8 workshop sessions, 10 speaker entries, 8 distinct workshops                                              |
| 4 tracks and 5 sponsor categories        | All retained, including all 15 sponsors                                                                    |
| 78 captured images                       | 23 archived speaker images, 15 archived sponsor logos, 38 reused photographs and 2 existing site fallbacks |

Three multi-speaker talks explain the difference between 81 entries and 77 talks. Presentation IDs 5585 and 5586 share a talk, as do 5757 and 5747. IDs 5406, 5519 and 5520 identify the three speakers in the Managers' Forum. Individual IDs remain on the corresponding schedule items.

## Editorial review

- Submission 30390 and speaker 5630 both identify Harold Wilson. The matching local profile supplies the missing photograph. Confirm the shared identity. The import retained the original sponsored display titles for Nicholas Metcalfe, Ryan Hiltz and Merlin Benneth, and the honorific for Gwendolyn Avington.
- Eight submissions have multiple authors. Review 30083, 30390, 30545, 30557, 30572, 30587, 31490 and 31515 before attributing any submission biography to individuals. Some contain multiple biographies or collective text. The complete text remains on each submission.
- Four schedule-only IDs 5539, 5729, 5659 and 5540 identify PNSQC Panel. The source supplied one group identity. No individual panelists were inferred.
- Speaker 5623 and the panel identity have no supplied short biography. Overall 12 profiles lack individual biographies and 11 lack photographs. Fallback artwork remains a display choice. Presentation 5357, Special Guest, has no separately attributable abstract.
- Sessions 13950 and 14130 have no location. Sessions 13664, 13660, 13667 and 13665 have location TBD. These values remain unchanged.
- The Phase 1 contact redaction was omitted from the institution list. Other supplied institution values may describe a person or job title. No employer was inferred.

## Verification

A fresh offline import in an isolated directory reproduced 148 source JSON records and 38 new image files byte for byte. A repeat import refused to overwrite the edition. An offline build with fetch disabled matched the production build. The 2025 program SHA-256 stayed `b64fc2bc18a3470a7f5676150f1edaa1c60826dc70d213140c4b8e849b68a254`. Checks included media hashes, schedule hierarchy, sponsor IDs, original speaker biographies, author designations and all submission fields. The existing 2025 presenter page passed axe checks in both themes.

The snapshot counts are migration evidence only. No new public page or navigation entry was added.
