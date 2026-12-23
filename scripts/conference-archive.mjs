import { applyEditorialChanges, publicRecords } from './archive-editorial.mjs';
import fs from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import program from '../src/js/program-data.js';
import { hash, read } from './meetinghand-capture.mjs';
import { validateUrl } from './content-validation.mjs';

function link(url) {
  assert(/^https?:\/\/[^\s\\"<>]+$/i.test(url), 'Unsafe external link ' + url);
  const parsed = new URL(url);
  assert(!parsed.username && !parsed.password, 'Credentials in link');
  validateUrl(url, 'archive link');
}

// The capture already strips attributes. Fail closed on subsequent CMS edits.
export function checkedHtml(value = '') {
  const stripped = value.replace(
    /<\/?(?:p|em|strong|span|blockquote|br|ul|ol|li|div|h[1-6]|sup|sub|code|pre|b|i|u|hr|a)>|<a href="([^"<>]+)">/gi,
    (_, url) => {
      if (url) {
        assert(!/&(?!amp;)/i.test(url.replace(/&[a-z0-9_-]+=/gi, '')), 'Encoded link');
        link(url.replaceAll('&amp;', '&'));
      }
      return '';
    },
  );
  assert(!stripped.includes('<'), 'Unsafe archive markup: ' + stripped.slice(0, 60));
  return value;
}
function index(list, key = 'id') {
  const map = new Map();
  for (const x of list) {
    const id = x[key];
    assert(
      id != null && String(id).trim() && !map.has(String(id)),
      'Missing or duplicate ' + key + ' ' + id,
    );
    map.set(String(id), x);
  }
  return map;
}
function day(date, year) {
  assert(
    /^\d{4}-\d\d-\d\d$/.test(date) &&
      date.startsWith(year + '-') &&
      new Date(date).toISOString().slice(0, 10) === date,
    'Invalid archive date ' + date,
  );
}
export function validateEdition(
  { edition: e, speakers, presentations },
  year,
  src,
  pending = new Map(),
  content = join(src, '..', 'content'),
) {
  const c = e.conference;
  assert(
    e.year === year && c.slug === 'pnsqc-' + year && Number.isInteger(c.id),
    'Conference year mismatch',
  );
  new Intl.DateTimeFormat('en-US', { timeZone: c.timezone.key });
  assert(c.timezone.key, 'Time zone is required');
  const start = c.start_date.slice(0, 10),
    end = c.end_date.slice(0, 10);
  day(start, year);
  day(end, year);
  assert(start <= end);
  for (const stamp of [c.start_date, c.end_date])
    assert(/^\d{4}-\d{2}-\d{2}(?:T00:00:00(?:\.0+)?Z?)?$/.test(stamp), 'Invalid conference date');
  const ids = index([...speakers, ...presentations]);
  const allItems = e.schedule.flatMap((d) => d.sessions.flatMap((s) => s.items));
  index(presentations.filter((t) => !t.source.local).map((t) => ({ id: t.source.presentationId })));
  index(speakers.filter((s) => s.source.id != null).map((s) => s.source));
  index(presentations.flatMap((t) => t.source.scheduleItemIds.map((id) => ({ id }))));
  const linked = new Set();
  const people = index(speakers, 'slug'),
    talks = index(presentations, 'slug'),
    tracks = index(e.tracks),
    categories = index(e.categories);
  const checked = new Set();
  function image(url) {
    if (!url || checked.has(url)) return;
    assert(
      /^\/images\/[\w./-]+\.(?:jpe?g|png|webp|gif|avif)$/i.test(url) && !url.includes('..'),
      'Unsafe media path ' + url,
    );
    const f = join(src, url);
    const bytes = pending.get(f) || fs.readFileSync(f);
    assert(
      bytes.length && (!e.media[url] || hash(bytes) === e.media[url]),
      'Historical image changed ' + url,
    );
    checked.add(url);
  }
  for (const x of ids.values())
    assert(/^[a-z0-9-]+$/.test(x.slug), 'Invalid historical slug ' + x.slug);
  const dates = new Set(),
    sessionById = new Map(),
    slots = new Map();
  index(e.schedule);
  index(
    allItems.filter((i) => i.event_speaker_presentation_id),
    'event_speaker_presentation_id',
  );
  index(e.schedule.flatMap((d) => d.sessions));
  const itemById = index(allItems);
  for (const d of e.schedule) {
    day(d.date, year);
    assert(d.date >= start && d.date <= end);
    dates.add(d.date);
    for (const s of d.sessions) {
      for (const time of [s.start, s.end])
        assert(/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time), 'Invalid time ' + time);
      assert(s.start <= s.end && s.event_program_day_id === d.id, 'Invalid session ' + s.id);
      sessionById.set(s.id, d.date);
      for (const i of s.items) {
        if (!i.presentationSlug) {
          assert(
            !i.presentationId && !i.participant_submission_id && !i.event_speaker_presentation_id,
            'Missing presentation link',
          );
          continue;
        }
        linked.add(i.id);
        const t = talks.get(i.presentationSlug);
        assert(
          t &&
            t.source.scheduleItemIds.includes(i.id) &&
            (!i.speakerSlug || people.has(i.speakerSlug)),
          'Invalid schedule link ' + i.id,
        );
        if (i.type === 'submission')
          assert(
            t.submissionId === String(i.participant_submission_id ?? i.presentationId) &&
              Number(t.submissionId) === i.presentationId,
            'Submission mismatch ' + i.id,
          );
        else if (i.type === 'local') assert(t.source.local, 'Invalid local schedule item');
        else
          assert(
            i.presentationId === i.event_speaker_presentation_id,
            'Speaker presentation mismatch ' + i.id,
          );
        if (!slots.has(t.slug))
          slots.set(t.slug, {
            date: d.date,
            start: s.start,
            end: s.end,
            location: s.location,
            scheduleSessionTitle: s.title,
          });
      }
    }
  }
  if (c.workshopDate) assert(dates.has(c.workshopDate));
  for (const id of c.workshopSessionIds)
    assert(
      sessionById.has(id) && sessionById.get(id) === c.workshopDate,
      'Unknown workshop session',
    );
  for (const s of speakers) {
    assert(s.name?.trim() && s.source.publish !== false, 'Invalid speaker ' + s.slug);
    if (s.categoryId != null) assert(categories.has(String(s.categoryId)));
    for (const ref of s.source.previousPresentations || []) {
      assert(
        /^\d{4}$/.test(ref.year) && ref.year < year && /^[a-z0-9-]+$/.test(ref.slug),
        'Invalid historical reference',
      );
      assert(
        fs.existsSync(join(content, ref.year, ref.slug, 'about.json')),
        'Unknown prior presentation for ' + s.slug,
      );
    }
    image(s.avatar);
    image(s.source.profileAvatar);
  }
  index(
    presentations.filter((t) => t.submissionId),
    'submissionId',
  );
  for (const t of presentations) {
    assert(
      t.source.local ||
        t.source.scheduleItemIds.some(
          (id) => itemById.get(String(id))?.presentationId === t.source.presentationId,
        ),
      'Missing historical presentation ID',
    );
    assert(
      t.source.scheduleItemIds.every((id) => linked.has(id)) &&
        t.title?.trim() &&
        (slots.has(t.slug) || t.source.local),
      'Invalid presentation ' + t.slug,
    );
    assert(
      t.speakerSlugs.every((k) => people.has(k)) &&
        t.presenterSpeakerSlugs.every((k) => t.speakerSlugs.includes(k)),
      'Invalid speaker relationship ' + t.slug,
    );
    assert(new Set(t.speakerSlugs).size === t.speakerSlugs.length, 'Duplicate speaker link');
    for (const url of [t.paperUrl, t.slidesUrl, t.recordingUrl])
      if (url) {
        if (url.startsWith('/docs/')) validateUrl(url, 'Archived document', { srcDir: src });
        else link(url);
      }
    if (t.trackId != null) assert(tracks.has(String(t.trackId)), 'Missing track');
    if (t.submissionId) {
      assert(
        t.authors.every((a) => typeof a.presenter === 'boolean'),
        'Invalid author designation',
      );
      assert(
        t.source.status === 'accepted' && t.submissionId === String(t.source.presentationId),
        'Invalid submission',
      );
      index(t.authors);
      assert.deepEqual(
        t.speakerSlugs,
        t.authors.map((a) => a.slug),
      );
      assert.deepEqual(
        t.presenterSpeakerSlugs,
        t.authors.filter((a) => a.presenter).map((a) => a.slug),
      );
    }
  }
  index(e.sponsors);
  index(e.sponsors.flatMap((c) => c.sponsors));
  for (const category of e.sponsors)
    for (const x of category.sponsors) {
      assert(x.publish === true && x.event_sponsor_category_id === category.id, 'Invalid sponsor');
      image(x.logo);
    }
  JSON.stringify({ e, speakers, presentations }, (k, v) => {
    assert(
      !/^(email|private|password|token|firebase_id|phone|registration|integrations|avatarSourceUrl)$/i.test(
        k,
      ),
      'Private archive field ' + k,
    );
    if (k === 'visible') assert(typeof v === 'boolean', 'Invalid visibility');
    if (k === 'displayOrder' && v != null) assert(Number.isFinite(v), 'Invalid directory order');
    if (['publish', 'published'].includes(k)) assert(v === true, 'Unpublished record');
    if (k === 'status') assert(v === 'accepted', 'Unpublished submission');
    if (typeof v === 'string') {
      if (['website', 'linkedin', 'homepage', 'twitter', 'facebook', 'youtube'].includes(k) && v)
        link(v);
      if (v.includes('<')) checkedHtml(v);
      assert(!/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(v), 'Contact in public record ' + k);
    }
    return v;
  });
  return { slots, tracks };
}

export function loadEdition(content, year, src) {
  const root = join(content, 'editions', year),
    dir = join(content, year);
  const edition = read(join(root, 'about.json'));
  const people = fs
    .readdirSync(join(root, 'bios'))
    .filter((x) => x.endsWith('.json'))
    .sort()
    .map((file) => {
      const s = read(join(root, 'bios', file));
      assert.equal(s.slug + '.json', file);
      return s;
    });
  const talks = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((x) => x.isDirectory() || x.name.endsWith('.json'))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((x) => {
      const slug = x.isDirectory() ? x.name : x.name.slice(0, -5);
      const t = read(x.isDirectory() ? join(dir, slug, 'about.json') : join(dir, x.name));
      assert.equal(t.slug, slug, 'Permanent presentation slug must match path');
      if (x.isDirectory()) assert(t.id && t.source?.presentationId, 'Missing imported identity');
      return t;
    });
  applyEditorialChanges(edition, people, talks);
  const { slots, tracks } = validateEdition(
    { edition, speakers: people, presentations: talks },
    year,
    src,
    new Map(),
    content,
  );
  const { speakers, presentations } = publicRecords(edition, people, talks);
  for (const s of speakers) {
    s.presentationRefs = presentations
      .filter((t) => t.speakerSlugs.includes(s.slug))
      .map((t) => ({ slug: t.slug, year }));
    s.bioHtml = s.bio?.includes('<') ? s.bio : program.textToHtml(s.bio || '');
    s.bio = program.stripHtml(s.bioHtml);
  }
  for (const t of presentations) {
    Object.assign(t, slots.get(t.slug));
    if (t.authors)
      t.additionalAuthors = t.authors
        .filter((a) => !a.presenter)
        .map((a) => ({ name: speakers.find((s) => s.slug === a.slug).name }));
    t.topic = tracks.get(String(t.trackId))?.name;
    t.abstractHtml = t.abstract || '';
    t.abstract = program.stripHtml(t.abstractHtml);
    t.objectivesHtml = t.objectives || '';
    t.objectives = program.stripHtml(t.objectivesHtml);
  }
  const { conference, categories, schedule, sponsors, tracks: topics } = edition;
  const normalized = program.normalizeArchiveProgram(
    { year, categories, speakers, presentations, conference, schedule, sponsors, tracks: topics },
    { year, preserveMissingAvatar: true },
  );
  return program.serializeProgram(normalized);
}
