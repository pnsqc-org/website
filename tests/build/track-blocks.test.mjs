import { test } from 'vitest';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { JSDOM } from 'jsdom';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { renderTracks, prepareTrackPages } from '../../scripts/tracks.mjs';
import { block, sampleTrack } from '../helpers/track-blocks.mjs';

const render = (tracks, options = {}) => renderTracks(tracks, 2031, { references: [], ...options });
const details = (t) =>
  new JSDOM(render([t]).details).window.document.querySelector('template').content;
const find = (t, type) => t.blocks.find((b) => b.type === type);

test('a new track renders all six shared components, including repeated prose and scoped headings', () => {
  const t = sampleTrack();
  const d = details(t);
  assert.equal(d.querySelector('strong').textContent, 'everyone');
  assert.match(
    d.textContent,
    /For everyone.[\s\S]*A second paragraph[\s\S]*Topics[\s\S]*Location[\s\S]*Participate[\s\S]*Schedule[\s\S]*Examples/,
  );
  assert.equal(d.querySelector('li').textContent, 'Hands-on testing');
  assert.equal(d.querySelector('img').alt, 'Conference logo');
  assert.match(d.textContent, /Meet in the main hall/);
  assert.equal(d.querySelector('a').getAttribute('href'), '/');
  assert.equal(d.querySelectorAll('a').length, 1);
  assert.equal(d.querySelector('.cms-table-scroll').tabIndex, 0);
  assert.equal(d.querySelector('td').textContent, 'Session 1');
  assert.equal(d.querySelector('article h5').textContent, 'First example');
  assert.match(d.querySelector('article').textContent, /Hands-on testing/);
  assert.equal(d.querySelector('h1,h2,h3'), null);
  assert.equal(d.querySelector('h4').textContent, 'Topics');
  assert.equal(d.querySelector('article img'), null);
});

test('reordering, hiding, restoring and deleting detail blocks does not change card identity', () => {
  const t = sampleTrack(),
    cta = find(t, 'call-to-action');
  const original = render([t]).cards;
  t.blocks.reverse();
  assert.match(details(t).textContent, /Examples[\s\S]*Schedule[\s\S]*Participate[\s\S]*Topics/);
  cta.visible = false;
  assert.equal(details(t).querySelector('a'), null);
  cta.visible = true;
  assert.ok(details(t).querySelector('a'));
  t.blocks = t.blocks.filter((b) => b !== cta);
  assert.equal(details(t).querySelector('a'), null);
  assert.equal(render([t]).cards, original);
  for (const b of t.blocks) b.visible = false;
  assert.equal(render([t]).details, '');
  assert.doesNotMatch(render([t]).cards, /data-details-modal-open/);
  t.blocks = [block('information-list', { entries: [], presentation: 'bullets' })];
  assert.equal(render([t]).details, '');
  t.blocks = [
    block('image-and-text', {
      placement: 'standalone',
      image: { src: '/images/brand/pnsqc-logo.jpg', alt: 'Logo' },
    }),
  ];
  assert.ok(details(t).querySelector('img'));
});

test('reused heading anchors are isolated by track and duplicate identities still fail', () => {
  const a = sampleTrack(),
    b = sampleTrack();
  for (const t of [a, b]) find(t, 'information-list').anchor = 'details-modal-title';
  const templates = new JSDOM(render([a, b]).details).window.document.querySelectorAll('template');
  const ids = [...templates].flatMap((t) =>
    [...t.content.querySelectorAll('[id]')].map((x) => x.id),
  );
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(!ids.includes('details-modal-title'));
  b.blocks[0].id = a.blocks[0].id;
  assert.throws(() => render([a, b]), /duplicate identifier/);
});
test('managed page links validate against published HTML and only stored edition data is used', () => {
  const t = sampleTrack();
  const button = find(t, 'call-to-action').buttons[0];
  button.url = '/sample-destination/#part';
  const renderedPages = { '/sample-destination/': '<h2 id="part">Part</h2>' };
  assert.match(render([t], { renderedPages }).details, /sample-destination/);
  assert.throws(() => render([t], { renderedPages: {} }));
  for (const token of ['{conference.year}', '{{conference.year}}', '[[conference.year]]']) {
    find(t, 'rich-text').body = token;
    assert.throws(() => render([t], { renderedPages }), /conference substitutions/);
  }
});
test('synthetic years discover new files and keep their own descriptions', () => {
  const contentDir = mkdtempSync(path.join(tmpdir(), 'track-blocks-'));
  try {
    for (const year of ['2031', '2032']) {
      const t = sampleTrack();
      find(t, 'rich-text').body = 'Program ' + year;
      mkdirSync(path.join(contentDir, year));
      writeFileSync(path.join(contentDir, year, t.id + '.json'), JSON.stringify(t));
    }
    const pages = prepareTrackPages({ contentDir, references: [] });
    const first = pages.get('conference/2031/tracks/index.html').details;
    assert.match(first, /Program 2031/);
    assert.doesNotMatch(first, /Program 2032/);
    assert.match(pages.get('conference/2032/tracks/index.html').details, /Program 2032/);
  } finally {
    rmSync(contentDir, { recursive: true, force: true });
  }
});
for (const [name, mutate] of [
  ['unavailable blocks', (t) => t.blocks.push(block('sponsors', {}))],
  ['unsafe links', (t) => (find(t, 'call-to-action').buttons[0].url = 'javascript:alert(1)')],
  [
    'payment overrides',
    (t) => (find(t, 'call-to-action').buttons[0].url = 'https://buy.stripe.com/example'),
  ],
  ['missing alternative text', (t) => delete find(t, 'image-and-text').image.alt],
  ['broken table column', (t) => (find(t, 'table').rows[0].cells[0].columnId = randomUUID())],
  ['missing category', (t) => (find(t, 'card-grid').cards[0].categoryRef = randomUUID())],
  [
    'duplicate anchor',
    (t) => {
      find(t, 'table').anchor = 'same';
      find(t, 'card-grid').anchor = 'same';
    },
  ],
])
  test('track details reject ' + name, () => {
    const t = sampleTrack();
    mutate(t);
    assert.throws(() => render([t]));
  });
