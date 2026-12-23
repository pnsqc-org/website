import fs from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

export const hash = (b) => createHash('sha256').update(b).digest('hex');
export const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
export function save(f, value) {
  fs.writeFileSync(
    f + '.part',
    Buffer.isBuffer(value) ? value : JSON.stringify(value, null, 2) + '\n',
  );
  fs.renameSync(f + '.part', f);
}
export function visible(x) {
  return (
    x &&
    ![false, 0, '0', 'false'].includes(x.publish) &&
    x.published !== false &&
    x.visible !== false &&
    x.is_published !== false &&
    !x.private &&
    !x.is_private &&
    !/^(draft|private|rejected|withdrawn|pending|unpublished|cancelled|deleted)$/i.test(x.status)
  );
}
export function discover(event) {
  const ids = new Set();
  function visit(x, kind) {
    if (!x || typeof x !== 'object' || !visible(x)) return;
    if (Array.isArray(x)) {
      for (const item of x) visit(item, kind);
      return;
    }
    if (x.presentation && !visible(x.presentation)) return;
    function add(id) {
      if (id == null || id === '') return;
      if (!/^[1-9]\d*$/.test(String(id))) throw Error('Invalid submission ID');
      ids.add(String(id));
    }
    for (const key of [
      'participant_submission_id',
      'submission_id',
      'submissionId',
      'participantSubmissionId',
    ])
      add(x[key]);
    if (
      kind === 'submission' ||
      kind === 'submissions' ||
      (['presentation', 'presentations'].includes(kind) &&
        (x.presentation_type || x.type === 'submission' || x.session?.type === 'submission'))
    )
      add(x.id);
    if (x.type === 'submission' && visible(x.presentation)) add(x.presentation.id);
    for (const [key, value] of Object.entries(x)) visit(value, key);
  }
  for (const key of [
    'schedule',
    'speakers',
    'presentations',
    'submissions',
    'sessions',
    'workshops',
  ])
    visit(event[key], key);
  return [...ids].sort((a, b) => Number(a) - Number(b));
}
export async function pool(list, fn) {
  const queue = list.values();
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (const x of queue) await fn(x);
    }),
  );
}
export async function request(url, media = false) {
  const u = new URL(url);
  if (
    u.protocol !== 'https:' ||
    u.username ||
    u.password ||
    u.port ||
    u.hostname !== (media ? 'media.meetinghand.com' : 'api.meetinghand.com')
  )
    throw Error('Origin requires review');
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(u, { redirect: 'error', signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw Error('HTTP ' + r.status);
      const mime = r.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
      if (media ? !/^image\/(png|jpeg|webp|gif|avif)$/.test(mime) : mime !== 'application/json')
        throw Error('Unexpected content type ' + mime);
      const chunks = [];
      let size = 0;
      for await (const chunk of r.body) {
        size += chunk.length;
        if (size > 20 * 1024 * 1024) throw Error('Over 20 MiB');
        chunks.push(chunk);
      }
      if (!size) throw Error('Empty response');
      return { bytes: Buffer.concat(chunks), mime };
    } catch (e) {
      if (i === 2) throw e;
      await delay(500 * 2 ** i);
    }
  }
}
export async function capture(year, dir) {
  const raw = join(dir, 'raw');
  fs.mkdirSync(raw, { recursive: true });
  const slug = 'pnsqc-' + year,
    endpoint = 'https://api.meetinghand.com/api/events/' + slug;
  const manifest = {
    year,
    slug,
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    endpoint,
    submissionEndpoint: endpoint + '/submissions/{id}',
    failedSubmissions: [],
    successfulSubmissions: [],
    failedAssets: [],
    assets: [],
    missing: [],
    unresolved: [],
  };
  async function get(id) {
    const path = join(raw, (id || 'event') + '.json');
    const cached = fs.existsSync(path);
    const payload = cached
      ? read(path)
      : JSON.parse((await request(endpoint + (id ? '/submissions/' + id : ''))).bytes);
    if (
      !payload.data ||
      (id ? String(payload.data.id) !== id : payload.data.slug !== slug || !payload.data.id)
    )
      throw Error('Unexpected response identity');
    if (!cached) save(path, payload);
    return payload.data;
  }
  let event;
  try {
    event = await get();
    manifest.eventId = event.id;
    manifest.eventCapturedAt = fs.statSync(join(raw, 'event.json')).mtime.toISOString();
    manifest.ids = discover(event);
  } catch (e) {
    save(join(dir, 'manifest.json'), { ...manifest, eventError: e.message });
    throw e;
  }
  const submissions = [];
  await pool(manifest.ids, async (id) => {
    try {
      const data = await get(id);
      submissions.push(data);
      manifest.successfulSubmissions.push(id);
    } catch (e) {
      manifest.failedSubmissions.push({ id, error: e.message });
    }
  });
  submissions.sort((a, b) => a.id - b.id);
  manifest.successfulSubmissions.sort();
  save(join(dir, 'manifest.json'), manifest);
  return { event, submissions, manifest };
}
