import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { capture, hash, read, save } from './meetinghand-capture.mjs';
import { prepare } from './meetinghand-review.mjs';
import { collect } from './meetinghand-media.mjs';

const [year, mode, ...extra] = process.argv.slice(2);
if (!/^20\d\d$/.test(year) || extra.length || (mode && mode !== '--resume'))
  throw Error('Usage: node scripts/export-meetinghand.mjs YYYY [--resume]');
if (!read('scripts/meetinghand-fields.json')[year])
  throw Error('Configure custom fields for ' + year);
const dir = resolve('.cache', 'meetinghand', year),
  review = join(dir, 'review');
if (
  fs.existsSync(join(dir, 'FINALIZED')) ||
  (fs.existsSync(join(dir, 'manifest.json')) && read(join(dir, 'manifest.json')).finalized)
)
  throw Error('Finalized snapshot is locked');
if (fs.existsSync(dir) && !mode) throw Error('Capture exists. Use --resume for a draft.');
fs.mkdirSync(dir, { recursive: true });
const lock = join(dir, 'export.lock');
fs.writeFileSync(lock, String(process.pid), { flag: 'wx' });
try {
  const result = await capture(Number(year), dir);
  const { manifest: m } = result;
  const { data, sources } = prepare(result);
  await collect(dir, sources, m);
  m.assets.sort((a, b) => a.source.localeCompare(b.source));
  const paths = new Map(m.assets.map((a) => [a.source, a.path]));
  const localized = JSON.stringify(data, (_, v) => {
    if (typeof v !== 'string') return v;
    if (paths.has(v)) return paths.get(v);
    return v.replace(/<img src="([^"]+)"/g, (full, url) =>
      paths.has(url) ? '<img src="' + paths.get(url) + '"' : full,
    );
  });
  const { submissions: records, ...program } = JSON.parse(localized);
  save(join(review, 'program.json'), program);
  save(join(review, 'submissions.json'), records);
  m.counts.assetSources = sources.size;
  m.counts.downloaded = m.assets.filter((x) => x.source.startsWith('https://')).length;
  m.counts.localAssets = m.assets.length - m.counts.downloaded;
  m.counts.embeddedImages = (localized.match(/<img /g) || []).length;
  m.counts.uniqueFiles = new Set(paths.values()).size;
  m.timezone = data.timezone.key;
  const baseline = {
    eventId: 4431,
    slug: 'pnsqc-2026',
    timezone: 'America/Los_Angeles',
    days: 3,
    items: 86,
    speakers: 23,
    keynotes: 4,
    invited: 3,
    guests: 15,
    sponsorCategories: 5,
    sponsors: 15,
    scheduleIds: 36,
  };
  m.differences =
    year === '2026'
      ? Object.entries(baseline)
          .filter(([k, v]) => (m[k] ?? m.counts[k]) !== v)
          .map(([k, v]) => k + ': expected ' + v + ', observed ' + (m[k] ?? m.counts[k]))
      : [];
  m.finalized = false;
  m.completedAt = new Date().toISOString();
  const list = (xs) =>
    xs.map((x) => '- ' + (typeof x === 'string' ? x : JSON.stringify(x))).join('\n') || 'None';
  const report =
    [
      '# ' + year + ' MeetingHand capture for review',
      m.completedAt,
      'Event ' + m.eventId + ' (' + m.slug + '), ' + m.timezone,
      '## Record counts',
      list(Object.entries(m.counts).map(([k, v]) => k + ': ' + v)),
      '## Audit differences',
      year === '2026' ? list(m.differences) : 'No baseline',
      '## Submission requests',
      m.successfulSubmissions.length + ' retrieved of ' + m.ids.length + ' discovered',
      list(m.failedSubmissions),
      '## Media requests',
      m.assets.length +
        ' captured sources, including local files. ' +
        m.counts.uniqueFiles +
        ' distinct files.',
      list(m.failedAssets),
      '## Missing information',
      list(m.missing),
      '## Relationships requiring review',
      list(m.unresolved),
      '## Review scope',
      'Only review/ is a candidate for publication after editorial review. Names are matched exactly after case and whitespace normalization. Local profile references are supplemental. Raw responses and manifests must remain private. Confirm attribution, image rights and free text before publishing.',
    ].join('\n\n') + '\n';
  save(join(dir, 'report.md'), Buffer.from(report));
  m.sha256 = {};
  for (const path of [
    'report.md',
    'review/program.json',
    'review/submissions.json',
    'raw/event.json',
    ...m.successfulSubmissions.map((id) => 'raw/' + id + '.json'),
    ...new Set(m.assets.map((x) => 'review/' + x.path)),
  ])
    m.sha256[path] = hash(fs.readFileSync(join(dir, path)));
  save(join(dir, 'manifest.json'), m);
  console.log(report);
  if (m.failedSubmissions.length || m.failedAssets.length) process.exitCode = 1;
} finally {
  fs.unlinkSync(lock);
}
