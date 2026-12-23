import fs from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import data from '../src/js/program-data.js';
import { read, hash } from './meetinghand-capture.mjs';
import { validateEdition } from './conference-archive.mjs';

const key = (s) =>
  s
    .toLowerCase()
    .replace(/^dr\.?\s+/, '')
    .trim()
    .replace(/\s+/g, ' ');
const personName = (a) => [a.firstname, a.lastname].filter(Boolean).join(' ');
const slugify = (s) =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const pick = (x, fields) =>
  Object.fromEntries(
    fields
      .split(' ')
      .filter((k) => x?.[k] != null)
      .map((k) => [k, x[k]]),
  );

export function normalizeCapture(e, submissions, year) {
  assert.equal(e.slug, 'pnsqc-' + year);
  const dom = new JSDOM('');
  const live = data.normalizeMeetingHandProgram(e, { year, DOMParser: dom.window.DOMParser });
  dom.window.close();
  const notes = [],
    people = new Map(),
    profiles = new Map(),
    speakers = [],
    presentations = [],
    tracks = new Map();
  for (const profile of e.profiles) {
    const k = key(profile.name);
    if (profiles.has(k)) throw Error('Ambiguous profile: ' + k);
    profiles.set(k, profile);
  }
  function register(name, id, record, slug) {
    const k = key(name),
      profile = profiles.get(k);
    assert(!people.has(k), 'Ambiguous identity: ' + k);
    const s = {
      id,
      slug: slug || profile?.slug || slugify(name),
      name,
      ...pick(profile, 'profession organization avatar linkedin homepage bio'),
      ...Object.fromEntries(
        Object.entries(pick(record, 'profession avatar linkedin homepage')).filter(
          ([, value]) => value,
        ),
      ),
      bio: record?.short_bio || profile?.bio || '',
      source: {
        profileSlug: profile?.slug,
        ...pick(record, 'id publish order title firstname lastname'),
      },
    };
    if (profile?.presentationRefs?.length)
      s.source.previousPresentations = profile.presentationRefs;
    if (profile?.profession && record?.profession && profile.profession !== record.profession)
      s.source.profileProfession = profile.profession;
    if (profile?.avatar && record?.avatar && profile.avatar !== record.avatar)
      s.source.profileAvatar = profile.avatar;
    if (profile?.bio && record?.short_bio && profile.bio !== record.short_bio)
      s.source.profileBio = profile.bio;
    people.set(k, s);
    speakers.push(s);
    return s;
  }
  for (const speaker of live.speakers) {
    const record = e.speakers.find((x) => String(x.id) === speaker.id);
    if (!record) continue;
    assert.equal(record.publish, true);
    const s = register(personName(record), 'speaker-' + record.id, record, speaker.slug);
    s.name = speaker.name;
    people.set(key(speaker.name), s);
    Object.assign(s, pick(speaker, 'categoryId categorySlug sortOrder'));
    if (s.name !== personName(record))
      notes.push('Honorific or name variant: ' + s.name + ' / ' + personName(record));
  }
  const sessions = e.schedule.flatMap((d) => d.sessions);
  const items = sessions.flatMap((s) => s.items);
  for (const i of items) {
    const x = i.presentation?.speaker;
    if (!x) continue;
    const name = personName(x);
    if (!people.has(key(name)))
      register(
        name,
        'guest-' + i.presentation.id,
        x,
        live.speakers.find((s) => key(s.name) === key(name))?.slug,
      );
  }
  const papers = new Map(submissions.map((x) => [String(x.id), x]));
  assert.equal(papers.size, submissions.length);
  for (const t of live.presentations) {
    const paper = papers.get(t.submissionId);
    const session = sessions.find((s) => s.items.some((i) => String(i.presentation?.id) === t.id));
    assert(session, 'Missing session for ' + t.slug);
    const workshop = e.workshopSessionIds.includes(session.id);
    const talk = {
      id: (paper ? 'submission-' : 'presentation-') + t.id,
      slug: t.slug,
      title: paper?.title || t.title,
      presentationType: paper
        ? 'paper'
        : workshop
          ? 'workshop'
          : t.presentationType === 'paper'
            ? 'session'
            : t.presentationType,
      categorySlug: paper
        ? 'paper-presenters'
        : workshop
          ? 'workshops'
          : t.categorySlug || 'sessions',
      categoryId: t.categoryId,
      abstract: paper?.fields.abstract || t.abstractHtml || '',
      speakerSlugs: [],
      presenterSpeakerSlugs: [],
      source: { presentationId: Number(t.id) },
    };
    if (paper) {
      assert.equal(paper.status, 'accepted');
      const track = paper.event_submission_topic_id;
      tracks.set(track, { id: track, name: paper.topic });
      Object.assign(talk, {
        submissionId: String(paper.id),
        trackId: track,
        objectives: paper.fields.objectives,
        submissionBiography: paper.fields.biography,
        authors: [],
      });
      Object.assign(
        talk.source,
        pick(paper, 'local_id status event_submission_presentation_type_id presentation_type'),
      );
      if (paper.authors.length > 1)
        notes.push(
          'Submission ' +
            paper.id +
            ' has ' +
            paper.authors.length +
            ' authors. Biography retained at submission level only.',
        );
      for (const a of paper.authors) {
        const n = personName(a),
          k = key(n);
        let s = people.get(k);
        if (!s)
          s = register(
            n,
            'author-' + a.id,
            null,
            live.speakers.find((x) => key(x.name) === k)?.slug,
          );
        else notes.push('Review repeated name ' + n + ' on submission ' + paper.id);
        if (paper.authors.length === 1 && a.is_presenter && paper.fields.biography) {
          if (s.bio && s.bio !== paper.fields.biography) s.source.profileBio = s.bio;
          s.bio = paper.fields.biography;
        }
        if (a.is_presenter && !s.categorySlug) s.categorySlug = 'paper-presenters';
        talk.authors.push({
          id: a.id,
          slug: s.slug,
          order: a.order,
          presenter: a.is_presenter,
          institutions: (a.institutions || []).filter((v) => v && !['[redacted]', '-'].includes(v)),
        });
        talk.speakerSlugs.push(s.slug);
        if (a.is_presenter) talk.presenterSpeakerSlugs.push(s.slug);
      }
    } else {
      talk.speakerSlugs = t.speakerSlugs.map(
        (slug) => people.get(key(live.speakerBySlug.get(slug).name)).slug,
      );
      talk.presenterSpeakerSlugs = [...talk.speakerSlugs];
    }
    presentations.push(talk);
  }
  const talksBySlug = new Map(presentations.map((t) => [t.slug, t]));
  const schedule = e.schedule.map((day) => ({
    id: day.id,
    date: day.date.slice(0, 10),
    sessions: day.sessions.map(({ items, ...s }) => ({
      ...s,
      items: items.map(({ presentation: p, ...i }) => {
        if (!p) return i;
        const liveTalk =
          live.presentations.find((t) => t.id === String(p.id)) ||
          live.presentations.find(
            (t) =>
              t.title === data.normalizeSpace(p.title) &&
              t.date === day.date.slice(0, 10) &&
              t.start === s.start,
          );
        assert(liveTalk, 'Unmatched item ' + i.id);
        const source = talksBySlug.get(liveTalk.slug).source;
        (source.scheduleItemIds ??= []).push(i.id);
        const speaker = p.speaker && people.get(key(personName(p.speaker)));
        return {
          ...i,
          presentationSlug: liveTalk.slug,
          presentationId: p.id,
          speakerSlug: speaker?.slug,
        };
      }),
    })),
  }));
  const edition = {
    year,
    conference: {
      ...pick(
        e,
        'id slug short_name long_name start_date end_date timezone event_location date_format time_format workshopDate workshopSessionIds',
      ),
    },
    categories: live.categories,
    tracks: [...tracks.values()],
    schedule,
    sponsors: e.sponsors,
  };
  assert.equal(presentations.filter((t) => t.submissionId).length, submissions.length);
  for (const profile of e.profiles)
    assert(people.has(key(profile.name)), 'Unmatched profile ' + profile.slug);
  return { edition, presentations, speakers, notes };
}

export function importYear(year, root = process.cwd(), preview = false) {
  assert(/^20\d\d$/.test(year));
  const base = join(root, '.cache/meetinghand', year),
    content = join(root, 'content'),
    src = join(root, 'src');
  const dir = join(content, 'editions', year),
    talks = join(content, year);
  if (!preview)
    for (const path of [dir, talks])
      assert(!fs.existsSync(path), 'Existing archive protected: ' + path);
  const manifest = read(join(base, 'manifest.json'));
  assert.equal(String(manifest.year), year);
  assert.equal(manifest.slug, 'pnsqc-' + year);
  assert(!manifest.failedSubmissions.length && !manifest.failedAssets.length, 'Incomplete capture');
  function verified(path) {
    const bytes = fs.readFileSync(join(base, 'review', path));
    assert.equal(hash(bytes), manifest.sha256['review/' + path], path);
    return bytes;
  }
  const e = JSON.parse(verified('program.json')),
    papers = JSON.parse(verified('submissions.json'));
  assert.equal(e.id, manifest.eventId);
  assert.deepEqual(papers.map((x) => String(x.id)).sort(), manifest.ids.slice().sort());
  const images = new Map(),
    pending = new Map();
  for (const asset of manifest.assets) {
    assert(/^assets\/[a-f0-9]{64}\.(png|jpeg|webp|gif|avif)$/.test(asset.path));
    const bytes = verified(asset.path);
    assert.equal(hash(bytes), asset.sha256);
    let url = asset.source;
    if (!url.startsWith('/images/')) {
      const group = e.sponsors.some((c) => c.sponsors.some((s) => s.logo === asset.path))
        ? 'sponsors'
        : 'speakers';
      url = '/images/archive/' + year + '/' + group + '/' + asset.path.slice(7);
    } else assert(/^\/images\/[\w./-]+$/.test(url) && !url.includes('..'));
    images.set(asset.path, url);
    const path = join(src, url);
    if (fs.existsSync(path)) assert.equal(hash(fs.readFileSync(path)), asset.sha256, path);
    else pending.set(path, bytes);
  }
  const local = JSON.parse(JSON.stringify(e, (_, v) => images.get(v) || v));
  const archive = normalizeCapture(local, papers, year);
  archive.edition.media = Object.fromEntries(
    manifest.assets
      .filter((a) => !e.fallbacks.includes(a.path))
      .map((a) => [images.get(a.path), a.sha256]),
  );
  const write = (file, x) => {
    fs.mkdirSync(dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.isBuffer(x) ? x : JSON.stringify(x, null, 2) + '\n', {
      flag: 'wx',
    });
  };
  validateEdition(archive, year, src, pending);
  if (preview) return { archive, pending };
  for (const [path, bytes] of pending) write(path, bytes);
  for (const s of archive.speakers) write(join(dir, 'bios', s.slug + '.json'), s);
  for (const t of archive.presentations) write(join(talks, t.slug, 'about.json'), t);
  write(join(dir, 'about.json'), archive.edition);
  console.log(
    archive.speakers.length,
    'people',
    archive.presentations.length,
    'presentations',
    pending.size,
    'new assets',
    archive.notes,
  );
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url)
  importYear(process.argv[2]);
