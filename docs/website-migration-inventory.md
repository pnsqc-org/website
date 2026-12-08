# Website migration inventory

Only Volunteer and Donate are migrated in this pilot. This inventory describes
future work, not authorization to migrate it. Paths are existing source routes.
Preserving visual appearance may require additional presentation variants even
where the current content types fit the initial library.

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
