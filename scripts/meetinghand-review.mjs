import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import { read, visible, discover } from './meetinghand-capture.mjs';

const pick = (obj, keys) =>
  Object.fromEntries(
    keys
      .split(' ')
      .filter((k) => obj?.[k] != null)
      .map((k) => [k, obj[k]]),
  );
const name = (x) =>
  (x.name || [x.firstname, x.lastname].filter(Boolean).join(' '))
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
const contact = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:\+?1[-. ]?)?\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/gi;
function safeUrl(s) {
  try {
    const u = new URL(s);
    if (['https:', 'http:'].includes(u.protocol) && !u.username && !u.password)
      return u.origin + u.pathname;
  } catch {
    return '';
  }
  return '';
}
function html(s, image) {
  const frag = JSDOM.fragment(s);
  for (const el of frag.querySelectorAll('script,style,iframe,object,form,svg,template'))
    el.remove();
  for (const el of frag.querySelectorAll('*')) {
    const tag = el.localName;
    if (
      !'p em i strong b u ul ol li div blockquote br span h1 h2 h3 h4 h5 h6 a sup sub img table thead tbody tr td th code pre'
        .split(' ')
        .includes(tag)
    ) {
      el.replaceWith(...el.childNodes);
      continue;
    }
    const src = el.getAttribute('src'),
      alt = el.getAttribute('alt'),
      href = safeUrl(el.getAttribute('href'));
    for (const a of [...el.attributes]) el.removeAttribute(a.name);
    if (tag === 'a' && href) el.setAttribute('href', href);
    if (tag === 'img') {
      el.setAttribute('src', image(src));
      el.setAttribute('alt', alt || '');
    }
  }
  const box = frag.ownerDocument.createElement('div');
  box.append(frag);
  const walker = box.ownerDocument.createTreeWalker(box, 132);
  const comments = [];
  while (walker.nextNode()) {
    if (walker.currentNode.nodeType === 8) comments.push(walker.currentNode);
    else walker.currentNode.data = walker.currentNode.data.replace(contact, '[redacted]');
  }
  comments.forEach((c) => c.remove());
  return box.innerHTML;
}
export function prepare({ event: e, submissions, manifest: m }) {
  const sources = new Set();
  const config = read('scripts/meetinghand-fields.json')[m.year];
  const mapping = config?.fields;
  if (!mapping) throw Error('Configure field IDs in scripts/meetinghand-fields.json');
  m.fieldMapping = mapping;
  m.profilePhotoSources = {};
  const people = new Set();
  const person = (x) => {
    if (name(x)) people.add(name(x));
    return pick(
      x,
      'id title firstname lastname profession organization avatar short_bio linkedin twitter homepage is_presenter order institutions',
    );
  };
  const session = (x) =>
    pick(
      x,
      'id event_program_day_id is_break is_timeless_items start end title description location color',
    );
  const speakers = e.speakers.filter(visible).map((x) => ({
    ...person(x),
    ...pick(x, 'event_speaker_category_id publish'),
    presentations: (x.presentations || []).filter(visible).map((p) => ({
      ...pick(p, 'id title participant_submission_id submission_id presentation_type'),
      session: pick(p.session, 'id type text duration order'),
      sessionId: p.session?.session?.id,
    })),
  }));
  const presIds = new Set(speakers.flatMap((x) => x.presentations.map((p) => p.id)));
  function item(x) {
    const p = x.presentation;
    const result = pick(
      x,
      'id type participant_submission_id event_speaker_presentation_id text duration order',
    );
    if (!p) return result;
    const info = pick(p, 'id local_id title topic presentation_type status');
    for (const key of ['participant', 'presenterAuthor', 'speaker'])
      if (visible(p[key])) info[key] = person(p[key]);
    if (p.authors) info.authors = p.authors.filter(visible).map(person);
    if (x.type === 'speaker_presentation' && !presIds.has(p.id))
      m.unresolved.push(
        'Schedule presentation ' + p.id + ' has no matching top-level speaker presentation ID',
      );
    return { ...result, presentation: info };
  }
  const schedule = e.schedule.filter(visible).map((day) => ({
    ...pick(day, 'id date'),
    sessions: day.sessions.filter(visible).map((s) => ({
      ...session(s),
      items: s.items
        .filter((x) => visible(x) && (!x.presentation || visible(x.presentation)))
        .map(item),
    })),
  }));
  const sponsors = e.sponsors.filter(visible).map((c) => ({
    ...pick(c, 'id name size order'),
    sponsors: c.sponsors
      .filter(visible)
      .map((x) =>
        pick(
          x,
          'id event_sponsor_category_id title description logo website linkedin facebook twitter youtube publish order',
        ),
      ),
  }));
  const details = submissions
    .filter((x) => visible(x) && (!x.status || ['accepted', 'published'].includes(x.status)))
    .map((x) => {
      const fields = {};
      for (const [key, id] of Object.entries(mapping)) {
        const value = x.fields?.find(
          (f) => Number(f.event_submission_field_id ?? f.id) === id,
        )?.value;
        if (!value?.replace(/<[^>]*>|&nbsp;/g, '').trim())
          m.missing.push('Submission ' + x.id + ' missing ' + key);
        fields[key] = value || '';
      }
      const authors = (x.authors || []).filter(visible).map(person);
      if (!authors.some((a) => a.is_presenter))
        m.unresolved.push('No designated presenter for ' + x.id);
      if (authors.filter((a) => a.is_presenter).length > 1 && fields.biography)
        m.unresolved.push(
          'Multiple presenters for ' + x.id + ' share a submission-level biography',
        );
      return {
        ...pick(
          x,
          'id local_id event_submission_topic_id topic event_submission_presentation_type_id presentation_type title status',
        ),
        authors,
        fields,
      };
    });
  for (const x of submissions)
    if (!details.some((y) => y.id === x.id)) m.unresolved.push('Withheld submission ' + x.id);
  const profilesPath = 'dist/data/conference/' + m.year + '/paper-presenter-profiles.json';
  const generated = fs.existsSync(profilesPath) ? read(profilesPath) : [];
  if (!generated.length) m.missing.push('Generated profiles unavailable');
  const bios = fs
    .readdirSync('content/bios', { withFileTypes: true })
    .filter((x) => x.isDirectory())
    .map((x) => read('content/bios/' + x.name + '/about.json'))
    .filter(visible);
  const profiles = [];
  for (const key of people) {
    const matches = bios.filter((x) => name(x) === key);
    if (matches.length > 1) {
      m.unresolved.push('Ambiguous profile for ' + key);
      continue;
    }
    const bio = matches[0],
      g = generated.find((x) => name(x) === key && (!bio || x.slug === bio.slug));
    if (!bio && !g) continue;
    if (bio?.avatar?.startsWith('https://') && g?.avatar)
      m.profilePhotoSources[bio.slug] = { source: safeUrl(bio.avatar), generated: g.avatar };
    const profile = {
      ...pick(bio, 'name slug profession organization bio avatar linkedin homepage'),
      ...Object.fromEntries(
        Object.entries(pick(g, 'name slug profession organization linkedin homepage')).filter(
          ([, v]) => v,
        ),
      ),
      presentationRefs: bio?.presentationRefs?.map((r) => pick(r, 'year slug')),
      generated: !!g,
    };
    if (
      g?.avatar &&
      (!profile.avatar || fs.existsSync('src' + g.avatar) || fs.existsSync('dist' + g.avatar))
    )
      profile.avatar = g.avatar;
    profiles.push(profile);
  }
  const sessions = schedule.flatMap((x) => x.sessions),
    items = sessions.flatMap((s) => s.items);
  const categories = e.speaker_categories.filter(visible).map((x) => pick(x, 'id name order'));
  const count = (n) =>
    speakers.filter((s) => categories.find((c) => c.id === s.event_speaker_category_id)?.name === n)
      .length;
  m.counts = {
    days: schedule.length,
    sessions: sessions.length,
    items: items.length,
    speakers: speakers.length,
    keynotes: count('Keynote Speakers'),
    invited: count('Invited Speakers'),
    guests: count('Special Guests'),
    sponsorCategories: sponsors.length,
    sponsors: sponsors.flatMap((c) => c.sponsors).length,
    scheduleIds: discover({ schedule }).length,
    submissions: details.length,
    authorRecords: details.flatMap((s) => s.authors).length,
    localProfiles: profiles.length,
    generatedMatches: profiles.filter((p) => p.generated).length,
    biosInspected: bios.length,
    generatedInspected: generated.length,
  };
  for (const s of speakers)
    for (const k of ['short_bio', 'avatar'])
      if (!s[k]) m.missing.push('Speaker ' + s.id + ' missing ' + k);
  for (const x of sponsors.flatMap((c) => c.sponsors))
    if (!x.logo) m.missing.push('Sponsor ' + x.id + ' missing logo');
  const presenters = new Set(
    details.flatMap((x) => x.authors.filter((a) => a.is_presenter).map(name)),
  );
  for (const key of presenters)
    if (!profiles.concat(speakers).some((p) => name(p) === key && p.avatar))
      m.missing.push('No matched presenter photo: ' + key);
  for (const session of sessions)
    if (!session.location?.trim() || /^TBD$/i.test(session.location.trim()))
      m.missing.push('Session ' + session.id + ' location ' + (session.location || 'unspecified'));
  const workshopSessions = schedule
    .filter((d) => d.date.startsWith(config.workshopDate || 'none'))
    .flatMap((d) => d.sessions.filter((s) => !s.is_break));
  m.counts.workshopSessions = workshopSessions.length;
  m.counts.workshopItems = workshopSessions.flatMap((s) => s.items).length;
  m.counts.tracks = new Set(details.map((s) => s.topic).filter(Boolean)).size;
  for (const item of items) {
    const s = item.presentation?.speaker;
    if (s && !s.short_bio && !profiles.some((p) => name(s) === name(p) && p.bio))
      m.missing.push(
        'Schedule presentation ' + item.presentation.id + ' has no matched speaker biography',
      );
  }
  for (const s of speakers)
    if (!s.avatar && profiles.some((p) => name(s) === name(p) && p.avatar))
      m.missing.push('Speaker ' + s.id + ' has a supplemental local photo');
  const data = {
    workshopDate: config.workshopDate,
    workshopSessionIds: workshopSessions.map((s) => s.id),
    ...pick(
      e,
      'id slug short_name long_name start_date end_date program_visible date_format time_format',
    ),
    timezone: pick(e.timezone, 'id key value offset'),
    event_location: pick(e.event_location, 'title country_name state city zip address lat lng'),
    schedule,
    speakers,
    speaker_categories: categories,
    sponsors,
    submissions: details,
    profiles,
    fallbacks: [
      ...new Set(
        ['/images/brand/pnsqc-logo.jpg', '/images/brand/pnsqc-logo-' + m.year + '.jpg'].filter(
          (x) => fs.existsSync('src' + x),
        ),
      ),
    ],
  };
  function image(src) {
    const url = src?.startsWith('/images/') ? src : safeUrl(src);
    if (url) {
      sources.add(url);
      return url;
    }
    m.missing.push('Invalid media reference');
    return '';
  }
  let redactions = 0;
  const clean = JSON.parse(
    JSON.stringify(data, (key, v) => {
      if (typeof v !== 'string') return v;
      if (['avatar', 'logo'].includes(key) && v) return image(v);
      if (['website', 'homepage', 'linkedin', 'facebook', 'twitter', 'youtube'].includes(key))
        return safeUrl(v);
      if (v.includes('<')) v = html(v, image);
      return v.replace(contact, () => {
        redactions++;
        return '[redacted]';
      });
    }),
  );
  m.counts.contactRedactions = redactions;
  data.fallbacks.forEach(image);
  return { data: clean, sources };
}
