import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml } from './navigation.mjs';
import { plain } from './conference.mjs';
import { validateBlocks, renderBlocks, checkRenderedIds } from './page-blocks.mjs';
import { pageRouteStubs } from './pages.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
export const trackStyles = read(path.join(root, 'scripts/track-styles.json'));
export const trackReferences = read(path.join(root, 'scripts/track-references.json'));
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const yearPattern = /^20\d{2}$/;
const partial = (name) => readFileSync(path.join(root, 'src/_partials/tracks', name), 'utf8');
const fill = (html, values) =>
  html.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw new Error(`Track template: missing ${key}`);
    return escapeHtml(String(values[key]));
  });
export const trackAnchor = (track) => track.anchor || `track-${track.id}`;

export const trackBlockTypes = [
  'rich-text',
  'information-list',
  'image-and-text',
  'call-to-action',
  'table',
  'card-grid',
];

function blockContext(track, options, ids) {
  const entries = new Map();
  for (const block of track.blocks ?? []) {
    if (!trackBlockTypes.includes(block?.type))
      throw new Error('Unsupported track block ' + block?.type);
    if (block.type === 'information-list' && Array.isArray(block.entries)) {
      for (const entry of block.entries) entries.set(entry.id, entry);
    }
  }
  const style = trackStyles[track.style];
  return {
    srcDir: options.srcDir || path.join(root, 'src'),
    renderedPages: options.renderedPages,
    visible: track.visible,
    ids,
    anchors: new Set(),
    entries,
    document: true,
    listHeadingClass: style.headingClass,
    listClass: style.listClass,
    embed: { idPrefix: 'track-content-' + track.id + '-', headingLevel: 4 },
  };
}

function fields(value, required, optional, location) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    required.some((key) => !Object.hasOwn(value, key)) ||
    Object.keys(value).some((key) => ![...required, ...optional].includes(key))
  )
    throw new Error(`${location}: missing or unsupported fields.`);
}
export function validateTracks(
  tracks,
  year,
  {
    references = trackReferences,
    renderedPages = pageRouteStubs(),
    biosDir = path.join(root, 'content/bios'),
    srcDir = path.join(root, 'src'),
  } = {},
) {
  if (!yearPattern.test(String(year)))
    throw new Error('Tracks: conference year must be a four-digit year from 2000 to 2099.');
  if (!Array.isArray(tracks)) throw new Error(`Tracks ${year}: expected a collection.`);
  const ids = new Set(),
    anchors = new Set();
  const text = (value, location) => {
    plain(value, location);
    // Track text is historical prose, not an active-conference template.
    if (/(?:\{\{?|\[\[)conference\./.test(value))
      throw new Error(
        `${location}: conference substitutions are not allowed in year-specific track content.`,
      );
  };
  const list = (value, location, min = 0) => {
    if (!Array.isArray(value) || value.length < min)
      throw new Error(`${location}: expected a list${min ? ' with at least one entry' : ''}.`);
    value.forEach((item, i) => text(item, `${location}[${i}]`));
  };
  for (const track of tracks) {
    const loc = `Tracks ${year}/${track?.id || 'new entry'}`;
    fields(
      track,
      ['id', 'order', 'visible', 'style'],
      ['anchor', 'chair', 'topics', 'blocks', 'name', 'summary'],
      loc,
    );
    if (typeof track.id !== 'string' || !uuid.test(track.id) || ids.has(track.id))
      throw new Error(`${loc}: unique UUID v4 required; do not regenerate existing IDs.`);
    ids.add(track.id);
    if (
      track.anchor != null &&
      (typeof track.anchor !== 'string' || (track.anchor !== '' && !slug.test(track.anchor)))
    )
      throw new Error(`${loc}: invalid anchor.`);
    const anchor = trackAnchor(track);
    if (anchors.has(anchor)) throw new Error(`${loc}: duplicate anchor ${anchor}.`);
    anchors.add(anchor);
    if (!Number.isSafeInteger(track.order) || track.order < 0)
      throw new Error(`${loc}.order: use a nonnegative integer.`);
    if (typeof track.visible !== 'boolean') throw new Error(`${loc}.visible: boolean required.`);
    for (const key of ['name', 'summary'])
      if (track.visible || (track[key] !== undefined && track[key] !== ''))
        text(track[key], `${loc}.${key}`);
    list(track.topics ?? [], `${loc}.topics`);
    if (typeof track.style !== 'string' || !Object.hasOwn(trackStyles, track.style))
      throw new Error(`${loc}.style: select a supported visual style.`);
    if (track.blocks !== undefined && !Array.isArray(track.blocks))
      throw new Error(loc + '.blocks: expected an ordered list.');
    if (/(?:\{\{?|\[\[)conference\./.test(JSON.stringify(track.blocks ?? [])))
      throw new Error(
        loc + '.blocks: conference substitutions are not allowed in year-specific track content.',
      );
    try {
      validateBlocks(track.blocks ?? [], blockContext(track, { srcDir, renderedPages }, ids));
    } catch (error) {
      throw new Error(loc + '.blocks: ' + error.message);
    }
    if (track.chair != null) {
      const chair = track.chair;
      fields(chair, ['visible'], ['bioRef', 'name', 'photo', 'photoAlt', 'title'], `${loc}.chair`);
      if (typeof chair.visible !== 'boolean')
        throw new Error(`${loc}.chair.visible: boolean required.`);
      for (const key of ['bioRef', 'name', 'photo', 'photoAlt', 'title'])
        if (chair[key] != null && chair[key] !== '') text(chair[key], `${loc}.chair.${key}`);
      if (chair.bioRef) {
        if (!slug.test(chair.bioRef) || !existsSync(path.join(biosDir, chair.bioRef, 'about.json')))
          throw new Error(`${loc}.chair.bioRef: select an existing author biography.`);
        text(
          read(path.join(biosDir, chair.bioRef, 'about.json')).name,
          `${loc}.chair biography name`,
        );
      }
      if (track.visible && chair.visible && !chair.name?.trim() && !chair.bioRef)
        throw new Error(`${loc}.chair: supply a name or biography, or hide/remove the chair.`);
      if (chair.photo) {
        if (
          !/^\/images\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:jpe?g|png|webp|gif)$/.test(
            chair.photo,
          ) ||
          (track.visible && chair.visible && !existsSync(path.join(srcDir, chair.photo.slice(1))))
        )
          throw new Error(`${loc}.chair.photo: select an existing image from the media library.`);
        if ((track.visible && chair.visible) || chair.photoAlt)
          text(chair.photoAlt, `${loc}.chair.photoAlt`);
      } else if (track.visible && chair.visible && chair.photoAlt)
        throw new Error(
          `${loc}.chair.photoAlt: select a photograph or clear its alternative text.`,
        );
    }
  }
  for (const reference of references.filter((ref) => String(ref.year) === String(year))) {
    const track = tracks.find((item) => item.id === reference.id);
    if (!track)
      throw new Error(
        `Tracks ${year}: cannot delete referenced track ${reference.topic} (${reference.id}). ${reference.reason}`,
      );
    if (trackAnchor(track) !== reference.anchor)
      throw new Error(`Tracks ${year}: preserve referenced anchor ${reference.anchor}.`);
  }
  return tracks;
}

export function loadTracks(
  year,
  { contentDir = path.join(root, 'content/tracks'), ...options } = {},
) {
  if (!yearPattern.test(String(year))) throw new Error('Tracks: invalid conference year.');
  const dir = path.join(contentDir, String(year));
  const entries = existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : [];
  const tracks = entries.map((entry) => {
    if (
      !entry.isFile() ||
      !/^[0-9a-f-]+\.json$/.test(entry.name) ||
      !uuid.test(entry.name.slice(0, -5))
    )
      throw new Error(
        `${dir}/${entry.name}: use a UUID-named JSON file; nested folders are not supported.`,
      );
    let data;
    try {
      data = read(path.join(dir, entry.name));
    } catch (error) {
      throw new Error(`${dir}/${entry.name}: invalid JSON: ${error.message}`);
    }
    if (data?.id !== entry.name.slice(0, -5))
      throw new Error(`${dir}/${entry.name}: filename must match the permanent ID.`);
    return data;
  });
  validateTracks(tracks, year, options);
  return tracks.sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

export function renderTracks(tracks, year, options = {}) {
  options = { ...options, renderedPages: options.renderedPages ?? pageRouteStubs() };
  validateTracks(tracks, year, options);
  const sorted = [...tracks].sort(
    (a, b) => a.order - b.order || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  const visible = sorted.filter((track) => track.visible);
  const cards = [],
    details = [];
  for (const [index, track] of visible.entries()) {
    const style = trackStyles[track.style],
      anchor = trackAnchor(track);
    let chair = '';
    if (track.chair?.visible) {
      const c = track.chair;
      const chairName =
        c.name ||
        read(path.join(options.biosDir || path.join(root, 'content/bios'), c.bioRef, 'about.json'))
          .name;
      chair = fill(partial('chair.html'), {
        ...style,
        photo: c.photo || '',
        photoAlt: c.photoAlt || '',
        chairName,
      });
      if (!c.photo) chair = chair.replace(/<img\b[^>]*>/, '');
      chair = chair.replace('<!-- CHAIR_TITLE -->', () =>
        c.title ? `<p class="text-xs text-pnsqc-slate">${escapeHtml(c.title)}</p>` : '',
      );
    }
    const card = fill(partial('card.html'), { ...track, ...style, anchor, position: index + 1 })
      .replace('<!-- TRACK_ICON -->', () => partial(`icons/${track.style}.svg`))
      .replace('<!-- TRACK_CHAIR -->', () => chair)
      .replace('<!-- TRACK_TOPICS -->', () =>
        (track.topics ?? [])
          .map(
            (topic) =>
              `<span class="text-xs px-2 py-1 rounded bg-white/5 text-pnsqc-slate max-w-full wrap-anywhere">${escapeHtml(topic)}</span>`,
          )
          .join('\n'),
      );
    const content = renderBlocks(track.blocks ?? [], blockContext(track, options, new Set()));
    if (!content.replace(/<[^>]+>/g, '').trim() && !content.includes('<img ')) {
      cards.push(card.replace(/<button\b[^>]*>[\s\S]*?<\/button>/, ''));
      continue;
    }
    checkRenderedIds(content);
    cards.push(card);
    details.push(
      `<template id="details-modal-template-${anchor}"><div class="cms-modal-blocks rich-content rich-content--compact space-y-6 wrap-anywhere">${content}</div></template>`,
    );
  }
  return {
    cards: visible.length
      ? `<div class="grid md:grid-cols-2 gap-8" data-track-grid>${cards.join('\n')}</div>`
      : '<p class="text-center text-pnsqc-slate" data-tracks-empty>Track descriptions will be announced soon.</p>',
    details: details.join('\n'),
  };
}

export function prepareTrackPages({
  srcDir = path.join(root, 'src'),
  contentDir = path.join(root, 'content/tracks'),
  ...options
} = {}) {
  const output = new Map();
  const allIds = new Set();
  const conferenceDir = path.join(srcDir, 'conference');
  const years = new Set(
    existsSync(conferenceDir)
      ? readdirSync(conferenceDir).filter(
          (year) =>
            yearPattern.test(year) &&
            existsSync(path.join(conferenceDir, year, 'tracks/index.html')),
        )
      : [],
  );
  if (existsSync(contentDir))
    for (const year of readdirSync(contentDir)) {
      if (!yearPattern.test(year)) throw new Error(`Tracks: invalid year folder ${year}.`);
      years.add(year);
    }
  // Validate historical and unpublished collections too, never silently ignore malformed records.
  for (const year of years) {
    const tracks = loadTracks(year, { ...options, contentDir, srcDir });
    for (const track of tracks) {
      if (allIds.has(track.id))
        throw new Error(
          `Tracks ${year}: duplicate ID across conference years ${track.id}. Create a new entry for each year.`,
        );
      allIds.add(track.id);
    }
    output.set(
      `conference/${year}/tracks/index.html`,
      renderTracks(tracks, year, { ...options, srcDir }),
    );
  }
  return output;
}
