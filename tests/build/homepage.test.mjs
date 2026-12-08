import { preparePages } from '../../scripts/pages.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { test } from 'vitest';
import {
  loadHomepage,
  renderHomepage,
  validateHomepage,
  prepareHomepage,
} from '../../scripts/homepage.mjs';
import {
  loadConference,
  validateConference,
  countdownStages,
  renderConferenceReferences,
} from '../../scripts/conference.mjs';
import { loadNavigation, validateNavigation } from '../../scripts/navigation.mjs';

const text = (value) => value.replace(/\s+/g, ' ').trim();
const document = (html) => new JSDOM(html).window.document;
const before = document(
  readFileSync(new URL('../fixtures/homepage/before.html', import.meta.url), 'utf8'),
);
const content = (doc) => [
  ...doc.querySelectorAll(
    'body > section, body > [data-sponsor-directory], body > #recent-events-description-modal',
  ),
];
function structure(node) {
  if (node.nodeType === 3) return text(node.textContent) || null;
  if (node.nodeType !== 1) return null;
  return {
    tag: node.tagName,
    attrs: Object.fromEntries(
      [...node.attributes].map((a) => [
        a.name,
        a.name === 'data-countdown-stages' ? JSON.stringify(JSON.parse(a.value)) : a.value,
      ]),
    ),
    children: [...node.childNodes].map(structure).filter(Boolean),
  };
}
test('extracted homepage preserves complete content, classes, attributes and integration hooks', () => {
  const after = document(prepareHomepage({ renderedPages: preparePages().renderedPages }).html);
  assert.deepEqual(content(after).map(structure), content(before).map(structure));
});
test('sections reorder, hide and restore without affecting neighboring integration IDs', () => {
  const home = loadHomepage();
  const c = loadConference();
  const recent = home.sections.find((s) => s.type === 'recent-events');
  recent.visible = false;
  const newsletter = home.sections.pop();
  home.sections.splice(1, 0, newsletter);
  validateHomepage(home, c, { renderedPages: preparePages().renderedPages });
  let doc = document(renderHomepage(home, c));
  assert.equal(doc.querySelector('#recent-events'), null);
  assert.equal(doc.querySelector('#recent-events-description-modal'), null);
  assert.equal(doc.querySelectorAll('h2')[0].textContent.trim(), 'Stay in the Loop');
  assert.equal(doc.querySelectorAll('[data-substack-form]').length, 1);
  recent.visible = true;
  doc = document(renderHomepage(home, c));
  assert.equal(doc.querySelectorAll('#recent-events').length, 1);
});
test('navigation rejects a hidden homepage anchor using generated content', () => {
  const home = loadHomepage();
  const c = loadConference();
  const nav = loadNavigation(undefined, {
    renderedPages: preparePages(undefined, {
      renderedPages: prepareHomepage({ renderedPages: preparePages().renderedPages }).renderedPages,
    }).renderedPages,
  });
  home.sections.find((s) => s.type === 'recent-events').visible = false;
  assert.throws(
    () =>
      validateNavigation(nav, {
        renderedPages: { ...preparePages().renderedPages, '/': renderHomepage(home, c) },
      }),
    /fragment/,
  );
});
test('countdown visibility, shared deadlines and escaped labels preserve data payload', () => {
  const c = loadConference();
  const home = loadHomepage();
  c.registration.superEarlyBirdDeadline = '2026-07-01T23:59:59-07:00';
  c.poster.deadline = '2026-09-23';
  const doc = document(renderHomepage(home, c));
  assert.equal(
    JSON.parse(doc.querySelector('[data-countdown]').dataset.countdownStages)[0].deadline,
    c.registration.superEarlyBirdDeadline,
  );
  assert.match(doc.body.textContent, /September 23/);
  assert.match(renderConferenceReferences('{{conference.posterDeadline}}', c), /September 23/);
  c.countdown.visible = false;
  assert.equal(document(renderHomepage(home, c)).querySelector('[data-countdown]'), null);
});
test('cards can be reordered, hidden, added and removed', () => {
  const home = loadHomepage();
  const c = loadConference();
  const explore = home.sections.find((s) => s.type === 'explore');
  explore.cards.reverse();
  explore.cards[1].visible = false;
  const card = { ...explore.cards[0], id: 'another-card', heading: 'Another resource' };
  explore.cards.push(card);
  validateHomepage(home, c, { renderedPages: preparePages().renderedPages });
  const doc = document(renderHomepage(home, c));
  assert.equal(doc.querySelector('h3').textContent, 'Author Resources');
  assert.match(doc.body.textContent, /Another resource/);
  explore.cards.pop();
  assert.doesNotMatch(renderHomepage(home, c), /Another resource/);
});
for (const [name, mutate, pattern] of [
  ['missing heading', (h) => delete h.sections[1].heading, /plain text/],
  ['HTML injection', (h) => (h.sections[1].heading = '<img src=x onerror=alert(1)>'), /plain text/],
  ['unsafe URL', (h) => (h.sections[0].button1Url = 'javascript:alert(1)'), /http/],
  ['encoded traversal', (h) => (h.sections[0].button1Url = '/%2e%2e/register/'), /unsafe/],
  ['missing image alt', (h) => (h.sections[0].imageAlt = ' '), /plain text/],
  ['missing image', (h) => (h.sections[0].image = '/images/not-real.jpg'), /does not exist/],
  ['duplicate identifier', (h) => (h.sections[1].id = h.sections[0].id), /unique/],
  [
    'duplicate integration',
    (h) => h.sections.push({ ...h.sections[3], id: 'another' }),
    /at most one/,
  ],
  ['unknown component', (h) => (h.sections[1].type = '../hero'), /supported/],
  ['unknown field', (h) => (h.sections[1].html = 'hello'), /unsupported/],
  ['hidden hero', (h) => (h.sections[0].visible = false), /hero/],
  ['unknown reference', (h) => (h.sections[1].heading = '{conference.toString}'), /Unknown/],
])
  test(`homepage rejects ${name}`, () => {
    const h = loadHomepage();
    mutate(h);
    assert.throws(
      () => validateHomepage(h, loadConference(), { renderedPages: preparePages().renderedPages }),
      pattern,
    );
  });
for (const [name, mutate, pattern] of [
  ['invalid calendar date', (c) => (c.startDate = '2026-02-30'), /real ISO/],
  ['reversed date range', (c) => (c.endDate = '2026-10-11'), /follow/],
  ['year mismatch', (c) => (c.year = 2027), /match/],
  ['missing timezone offset', (c) => (c.countdown.target = '2026-10-12T00:00:00'), /ISO/],
  ['out of order stages', (c) => c.countdown.stages.reverse(), /chronological/],
  ['invalid status', (c) => (c.registration.status = 'something'), /selection/],
  ['invalid timezone', (c) => (c.timezone = 'not-a-zone'), /timezone/],
])
  test(`conference rejects ${name}`, () => {
    const c = loadConference();
    mutate(c);
    assert.throws(() => validateConference(c), pattern);
  });
test('baseline countdown stages remain identical to the original API', () => {
  assert.deepEqual(
    countdownStages(loadConference()),
    JSON.parse(before.querySelector('[data-countdown]').dataset.countdownStages),
  );
});
test('integration ownership remains outside the CMS content model', () => {
  const home = loadHomepage();
  const html = renderHomepage(home, loadConference());
  const doc = document(html);
  assert.equal(
    doc.querySelector('[data-sponsor-directory]').dataset.sponsorEndpoint,
    'https://api.meetinghand.com/api/events/pnsqc-2026',
  );
  assert.equal(
    doc.querySelector('[data-substack-form]').action,
    'https://newsletter.pnsqc.org/api/v1/free?nojs=true',
  );
  assert.equal(doc.querySelector('[data-substack-form]').method, 'post');
  assert.ok(doc.querySelector('#recent-events [data-carousel-track]'));
  assert.equal(
    home.sections.some((s) => 'apiKey' in s || 'sponsors' in s || 'events' in s),
    false,
  );
});

test('optional empty fields may be omitted by the CMS', () => {
  const c = loadConference();
  delete c.theme;
  delete c.cfp.deadline;
  assert.doesNotThrow(() => validateConference(c));
});

test('conference URL and time validation rejects unsafe or impossible values', () => {
  for (const value of ['javascript:alert(1)', 'https://user:password@example.com/']) {
    const c = loadConference();
    c.registration.url = value;
    assert.throws(() => validateConference(c));
  }
  const c = loadConference();
  c.countdown.target = '2026-10-12T24:00:00-07:00';
  assert.throws(() => validateConference(c), /ISO/);
});

test('shared settings reach registration, CFP, tracks and poster consumers', () => {
  const c = loadConference();
  c.poster.deadline = '2026-09-23';
  c.venue.city = 'Example City';
  c.registration.superEarlyBirdDeadline = '2026-07-01T23:59:59-07:00';
  for (const route of ['cfp', 'conference/2026/tracks', 'conference/2026/poster']) {
    const html =
      route === 'conference/2026/tracks'
        ? readFileSync(new URL(`../../src/${route}/index.html`, import.meta.url), 'utf8')
        : preparePages(undefined, { conference: c }).pages.get(`${route}/index.html`);
    assert.match(renderConferenceReferences(html, c), /September 23/);
  }
  const html = readFileSync(new URL('../../src/register/index.html', import.meta.url), 'utf8');
  const doc = document(renderConferenceReferences(html, c));
  assert.match(doc.body.textContent, /Example City/);
  assert.match(doc.body.textContent, /July 1/);
  assert.equal(
    JSON.parse(doc.querySelector('.pricing-table').dataset.conferencePricing).periods[0].day,
    1,
  );
});
