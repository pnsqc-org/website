# MeetingHand conference capture

Run from the repository root with Node 22, the existing npm dependencies and Playwright Chromium available. The default browser directory is `.playwright-browsers`. Set PLAYWRIGHT_BROWSERS_PATH for another installation. The exporter reads existing generated profiles from `dist/data/conference/YYYY/paper-presenter-profiles.json` when present. Check that these reflect the desired edition before starting.

## First capture

```powershell
node scripts/export-meetinghand.mjs 2026
```

For a new year, add its submission field IDs and workshop date to `scripts/meetinghand-fields.json`. Check that the event slug format, media host and response shape still match. The December 2026 baseline is informational only. The exporter makes anonymous GET requests with four workers, three attempts per URL and a 30-second timeout per attempt. API and media origins are restricted. Redirects, unknown media origins, unsupported images and payloads over 20 MiB require review.

## Resume a draft

```powershell
node scripts/export-meetinghand.mjs 2026 --resume
```

The draft lives in `.cache/meetinghand/2026/`. Resume reuses the captured event, successful submissions and verified image files. It retries missing requests and rebuilds review output using current local profiles. A failed submission or media request sets a nonzero exit code. Check the manifest and report even after success. If interrupted, check the process ID in export.lock and remove that lock only after confirming the process has stopped.

For a fresh retrieval, preserve the entire draft in a separate private backup and move it out of the year directory before starting again. Do not merge different event snapshots. A FINALIZED marker file in the year directory or a true finalized property in the manifest prevents both normal and resumed exports. The exporter never finalizes a draft.

## Review

- `raw/` holds restricted API responses and a local media cache index. It may include contact information and event settings. Keep it private.
- `manifest.json` records provenance, source URLs, request results, mappings and SHA-256 digests relative to the capture directory. The report summarizes exceptions. Keep both outside the public build.
- `review/program.json` contains the schedule, speaker and sponsor records, supplemental profiles and workshop session references. Join `review/submissions.json` using participant_submission_id or the submission presentation ID. Speaker presentation IDs use a separate namespace.
- `review/assets/` contains decoded and validated source images with content-based filenames. Paths in the JSON are relative to review/. Use only referenced assets. External navigation links remain external.
- Review free text, photo metadata, rights, speaker matches and missing fields before publication. A submission biography belongs to the submission until author attribution is verified. A profile match uses a normalized full name and may need correction. No publication is performed.

The entire staging directory is ignored by Git. Preserve a private backup before clearing caches or replacing the workspace. This utility is independent of site builds and deployment.
