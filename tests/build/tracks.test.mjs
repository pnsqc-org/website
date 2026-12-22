import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { JSDOM } from 'jsdom';
import { test } from 'vitest';
import {
  loadTracks,
  renderTracks,
  validateTracks,
  prepareTrackPages,
  trackReferences,
} from '../../scripts/tracks.mjs';

const original = new JSDOM(
  readFileSync(new URL('../../src/conference/2026/tracks/index.html', import.meta.url), 'utf8'),
).window.document;
const text = (element) =>
  (element.textContent ?? element.body.textContent).replace(/\s+/g, ' ').trim();
const doc = (html) => new JSDOM(html).window.document;
const render = (tracks = loadTracks(2026), options = {}) => {
  const result = renderTracks(tracks, 2026, options);
  return doc(result.cards + result.details);
};
const newTrack = (order = 50) => ({
  visible: true,
  style: 'gold',
  summary: 'Overview',
  blocks: [
    { id: randomUUID(), visible: true, type: 'rich-text', presentation: 'prose', body: 'Detail' },
  ],
  topics: ['Sample'],
  id: randomUUID(),
  anchor: '',
  name: 'New track',
  order,
  chair: undefined,
});
const save = (dir, track) =>
  writeFileSync(path.join(dir, `${track.id}.json`), JSON.stringify(track));

test('minimal new entries support omitted optional lists and safely escaped editorial text', () => {
  const track = newTrack();
  delete track.topics;
  track.name = 'Quality "today" & tomorrow';
  const after = render([track], { references: [] });
  assert.equal(after.querySelector('h2').textContent, track.name);
  assert.equal(after.querySelector('button').dataset.detailsModalTitle, track.name);
  assert.equal(after.querySelectorAll('script, img').length, 0);
  assert.equal(
    after.querySelector('button').dataset.detailsModalOpen,
    `details-modal-template-track-${track.id}`,
  );
});

function examples() {
  return trackReferences
    .filter((r) => r.year === 2026)
    .map((r, i) => ({
      ...newTrack(10 * (i + 1)),
      id: r.id,
      anchor: r.anchor,
      chair: {
        visible: true,
        name: 'Example',
        photo: '/images/brand/pnsqc-logo.jpg',
        photoAlt: 'Portrait',
      },
    }));
}
test('summary-only tracks omit empty dialogs and restore controls with details', () => {
  const t = newTrack();
  delete t.blocks;
  const markup = () => render([t], { references: [] });
  assert.equal(markup().querySelector('button,template'), null);
  t.blocks = [
    {
      id: randomUUID(),
      visible: true,
      type: 'rich-text',
      presentation: 'prose',
      body: 'Beginners',
    },
  ];
  assert.ok(markup().querySelector('button'));
  assert.equal(markup().querySelector('template').content.textContent.trim(), t.blocks[0].body);
});
test('current track cards follow configured order, visibility and copy', () => {
  const records = loadTracks(2026);
  const cards = [...render(records).querySelectorAll('[data-track-id]')];
  assert.deepEqual(
    cards.map((el) => [el.dataset.trackId, text(el.querySelector('h2'))]),
    records.filter((t) => t.visible).map((t) => [t.id, t.name]),
  );
});
test('file discovery supports additions, deletion and arbitrary order without a manifest', () => {
  const temp = mkdtempSync(path.join(os.tmpdir(), 'pnsqc-tracks-'));
  try {
    const year = path.join(temp, '2026');
    mkdirSync(year);
    const tracks = examples();
    tracks.forEach((track) => save(year, track));
    const fifth = newTrack(5),
      sixth = newTrack(5);
    save(year, fifth);
    save(year, sixth);
    let loaded = loadTracks(2026, { contentDir: temp });
    assert.equal(loaded.length, tracks.length + 2);
    assert.deepEqual(
      loaded.slice(0, 2).map((t) => t.id),
      [fifth.id, sixth.id].sort(),
    );
    assert.equal(render(loaded).querySelectorAll('[data-track-id]').length, tracks.length + 2);
    rmSync(path.join(year, `${fifth.id}.json`));
    assert.equal(
      render(loadTracks(2026, { contentDir: temp })).querySelectorAll('[data-track-id]').length,
      tracks.length + 1,
    );
    rmSync(path.join(year, `${tracks[0].id}.json`));
    assert.throws(() => loadTracks(2026, { contentDir: temp }), /cannot delete referenced track/);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('visibility, names, ordering and topic edits do not alter permanent identity', () => {
  const tracks = examples(),
    id = tracks[0].id;
  tracks[0].visible = false;
  assert.equal(render(tracks).querySelector(`[data-track-id="${id}"]`), null);
  assert.equal(render(tracks).getElementById(`details-modal-template-${tracks[0].anchor}`), null);
  tracks[0].visible = true;
  tracks[0].name = 'Renamed & still connected';
  tracks[0].order = 100;
  tracks[0].topics = ['Added topic', ...tracks[0].topics.slice(1).reverse()];
  const after = render(tracks),
    last = [...after.querySelectorAll('[data-track-id]')].at(-1);
  assert.equal(last.dataset.trackId, id);
  assert.equal(text(last.querySelector('h2')), tracks[0].name);
  assert.deepEqual([...last.querySelectorAll('.flex.flex-wrap span')].map(text), tracks[0].topics);
  assert.ok(after.getElementById(`details-modal-template-${tracks[0].anchor}`));
});

test('optional chairs can be assigned, hidden, referenced or omitted without placeholder photos', () => {
  const tracks = examples(),
    track = tracks.at(-1);
  const biosDir = mkdtempSync(path.join(os.tmpdir(), 'chair-'));
  let card;
  try {
    mkdirSync(path.join(biosDir, 'sample'));
    writeFileSync(
      path.join(biosDir, 'sample', 'about.json'),
      JSON.stringify({ name: 'Sample Chair' }),
    );
    track.chair = { visible: true, bioRef: 'sample' };
    card = render(tracks, { biosDir }).querySelector(`[data-track-id="${track.id}"]`);
    assert.match(text(card), /Sample Chair/);
    assert.equal(card.querySelector('img'), null);
  } finally {
    rmSync(biosDir, { force: true, recursive: true });
  }
  track.chair = {
    visible: true,
    name: 'New chair',
    photo: '/images/brand/pnsqc-logo.jpg',
    photoAlt: 'New chair portrait',
    title: 'Quality lead',
  };
  card = render(tracks).querySelector(`[data-track-id="${track.id}"]`);
  assert.equal(card.querySelector('img').alt, 'New chair portrait');
  assert.match(text(card), /Quality lead/);
  track.chair.visible = false;
  assert.doesNotMatch(text(render(tracks)), /New chair/);
  delete track.chair;
  assert.doesNotThrow(() => render(tracks));
});

test('zero, one, odd and even visible counts render without empty cards', () => {
  for (const count of [0, 1, 2, 3, 4]) {
    const tracks = Array.from({ length: count + 1 }, (_, i) => newTrack(i));
    tracks.forEach((t, i) => (t.visible = i < count));
    const after = render(tracks, { references: [] });
    assert.equal(after.querySelectorAll('[data-track-id]').length, count);
    assert.equal(after.querySelectorAll('template').length, count);
    assert.equal(!!after.querySelector('[data-tracks-empty]'), count === 0);
  }
  assert.match(renderTracks([], 2028).cards, /data-tracks-empty/);
});

for (const [name, change] of [
  ['duplicate IDs', (t) => (t[1].id = t[0].id)],
  ['duplicate anchors', (t) => (t[1].anchor = t[0].anchor)],
  ['missing name', (t) => delete t[0].name],
  ['malformed description', (t) => (t[0].blocks = 'bad')],
  ['fractional order', (t) => (t[0].order = 1.5)],
  ['invalid visibility', (t) => (t[0].visible = 'yes')],
  ['invalid topic', (t) => (t[0].topics = [{}])],
  ['injected name', (t) => (t[0].name = '<script>alert(1)</script>')],
  ['injected description', (t) => (t[0].blocks[0].body = '<img src=x onerror=alert(1)>')],
  ['unsafe photo', (t) => (t[0].chair.photo = 'javascript:alert(1)')],
  ['missing photo', (t) => (t[0].chair.photo = '/images/missing.png')],
  ['missing photo alt', (t) => (t[0].chair.photoAlt = '')],
  ['unknown biography', (t) => (t[0].chair.bioRef = 'missing-bio')],
  ['biography traversal', (t) => (t[0].chair.bioRef = '../bios')],
  ['unknown style', (t) => (t[0].style = 'red onclick=bad')],
  ['duplicate year field', (t) => (t[0].year = 2027)],
  ['active-year substitution', (t) => (t[0].summary = '{{conference.year}}')],
  ['changed referenced anchor', (t) => (t[0].anchor = 'renamed')],
  ['missing chair name', (t) => (t[0].chair = { visible: true })],
])
  test(`tracks reject ${name}`, () => {
    const tracks = examples();
    change(tracks);
    assert.throws(() => validateTracks(tracks, 2026));
  });

test('invalid filenames, malformed JSON and mismatched permanent IDs fail with file context', () => {
  const temp = mkdtempSync(path.join(os.tmpdir(), 'pnsqc-track-errors-'));
  const dir = path.join(temp, '2028');
  mkdirSync(dir);
  try {
    writeFileSync(path.join(dir, 'unsafe name.json'), '{}');
    assert.throws(() => loadTracks(2028, { contentDir: temp }), /UUID-named/);
    rmSync(path.join(dir, 'unsafe name.json'));
    const id = randomUUID(),
      file = path.join(dir, `${id}.json`);
    writeFileSync(file, '{');
    assert.throws(() => loadTracks(2028, { contentDir: temp }), /invalid JSON/);
    writeFileSync(file, JSON.stringify(newTrack()));
    assert.throws(() => loadTracks(2028, { contentDir: temp }), /filename must match/);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('historical route selection is independent of active conference settings', () => {
  const temp = mkdtempSync(path.join(os.tmpdir(), 'pnsqc-track-years-'));
  try {
    for (const year of ['2026', '2027']) mkdirSync(path.join(temp, year));
    loadTracks(2026).forEach((track) => save(path.join(temp, '2026'), track));
    const future = newTrack();
    future.name = 'Independent future test track';
    save(path.join(temp, '2027'), future);
    const pages = prepareTrackPages({ contentDir: temp });
    assert.doesNotMatch(pages.get('conference/2026/tracks/index.html').cards, /Independent future/);
    assert.match(pages.get('conference/2027/tracks/index.html').cards, /Independent future/);
    assert.throws(() => loadTracks('../2026', { contentDir: temp }), /invalid conference year/);
    mkdirSync(path.join(temp, 'invalid'));
    assert.throws(() => prepareTrackPages({ contentDir: temp }), /invalid year folder/);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('relationship registry preserves the actual paper-presenter topic dependencies', () => {
  const source = readFileSync(new URL('../../src/js/program-data.js', import.meta.url), 'utf8');
  for (const ref of trackReferences) assert.ok(source.includes(`topics: ['${ref.topic}']`));
});

test('generated Read More controls use the existing modal, Escape and focus return', () => {
  const output = renderTracks(examples(), 2026);
  const dom = new JSDOM(
    output.cards + original.querySelector('[data-details-modal]').outerHTML + output.details,
    { runScripts: 'outside-only' },
  );
  dom.window.eval(readFileSync(new URL('../../src/js/details-modal.js', import.meta.url), 'utf8'));
  const document = dom.window.document;
  for (const button of document.querySelectorAll('[data-details-modal-open]')) {
    button.focus();
    button.click();
    assert.equal(
      document.querySelector('[data-details-modal]').classList.contains('hidden'),
      false,
    );
    assert.equal(
      document.querySelector('[data-details-modal] [data-details-modal-title]').textContent,
      button.dataset.detailsModalTitle,
    );
    assert.equal(document.querySelector('[data-details-modal-body] p').textContent, 'Detail');
    document.activeElement.dispatchEvent(
      new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    assert.equal(document.activeElement, button);
    assert.equal(document.querySelector('[data-details-modal]').classList.contains('hidden'), true);
  }
  dom.window.close();
});
test('hidden content defers photo existence and copy but preserves safe paths and IDs', () => {
  const t = newTrack();
  t.visible = false;
  delete t.summary;
  t.chair = { visible: true, name: 'Chair', photo: '/images/pending.jpg' };
  const validate = () => validateTracks([t], 2026, { references: [] });
  assert.doesNotThrow(validate);
  t.chair.photo = '/images/../unsafe.jpg';
  assert.throws(validate, /photo/);
  t.chair.photo = '/images/pending.jpg';
  t.visible = true;
  assert.throws(validate, /summary/);
  t.summary = 'Summary';
  assert.throws(validate, /photo/);
});
