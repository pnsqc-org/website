import { pageRouteStubs } from '../../scripts/pages.mjs';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { homepage as loadHomepage, conference as loadConference } from '../helpers/editorial.mjs';
import { JSDOM } from 'jsdom';
import { test } from 'vitest';
import { renderHomepage, validateHomepage, prepareHomepage } from '../../scripts/homepage.mjs';
import { validateConference, renderConferenceReferences } from '../../scripts/conference.mjs';
import { validateNavigation } from '../../scripts/navigation.mjs';

const document = (html) => new JSDOM(html).window.document;
const section = (home, type) => home.sections.find((s) => s.type === type);
test('current homepage renders visible CMS sections in order', () => {
  const { homepage, html } = prepareHomepage({ renderedPages: pageRouteStubs() });
  const doc = document(html);
  const visible = homepage.sections.filter((s) => s.visible);
  assert.deepEqual(
    [...doc.querySelectorAll('body > section,body > [data-sponsor-directory]')].map(
      (el) => el.dataset.homeSection,
    ),
    visible.map((s) => s.id),
  );
  assert.equal(doc.querySelectorAll('h1').length, 1);
});
for (const position of [1, 2, 4])
  test('hero can follow events at index ' + position, () => {
    const home = loadHomepage(),
      c = loadConference();
    const hero = section(home, 'hero'),
      recent = section(home, 'recent-events');
    home.sections = [recent, ...home.sections.filter((item) => item !== hero && item !== recent)];
    home.sections.splice(position, 0, hero);
    recent.heading = 'Community updates';
    const news = section(home, 'newsletter');
    news.heading = 'Join us';
    news.description = 'New copy & more';
    validateHomepage(home, c);
    const doc = document(renderHomepage(home, c));
    assert.deepEqual(
      [...doc.querySelectorAll('[data-home-section]')].map((n) => n.dataset.homeSection),
      home.sections.map((s) => s.id),
    );
    assert.equal(doc.querySelector('#recent-events h2').textContent.trim(), recent.heading);
    assert.match(doc.body.textContent, /New copy & more/);
    assert.equal(doc.querySelectorAll('[data-substack-form]').length, 1);
    assert.ok(doc.querySelector('#recent-events-description-modal'));
    recent.visible = false;
    news.visible = false;
    const hidden = document(renderHomepage(home, c));
    assert.equal(
      hidden.querySelector('#recent-events,#recent-events-description-modal,[data-substack-form]'),
      null,
    );
  });
test('only public fragments are valid targets', () => {
  const home = loadHomepage(),
    c = loadConference();
  const nav = { items: [{ id: 'events', label: 'Events', type: 'link', href: '/#recent-events' }] };
  const check = () => validateNavigation(nav, { renderedPages: { '/': renderHomepage(home, c) } });
  assert.doesNotThrow(check);
  section(home, 'recent-events').visible = false;
  assert.throws(check, /fragment/);
});
test('repeatable grids allow empty, hidden and large lists', () => {
  const home = loadHomepage(),
    c = loadConference(),
    grid = section(home, 'explore');
  home.sections.push({ ...grid, id: 'empty', cards: [] });
  grid.cards = Array.from({ length: 15 }, (_, i) => ({
    ...grid.cards[0],
    id: 'card-' + i,
    heading: 'Title ' + i,
  }));
  grid.cards.push({ id: 'pending', visible: false, variant: 'cyan', url: '/retired/' });
  validateHomepage(home, c);
  assert.deepEqual(
    [...document(renderHomepage(home, c)).querySelectorAll('[data-home-section="explore"] h3')].map(
      (n) => n.textContent.trim(),
    ),
    grid.cards.filter((i) => i.visible).map((i) => i.heading),
  );
  grid.cards.at(-1).url = 'javascript:bad';
  assert.throws(() => validateHomepage(home, c));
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
  assert.equal(
    doc.querySelector('[data-countdown]').dataset.countdownExpiredText,
    c.countdown.expiredText,
  );
  assert.match(renderConferenceReferences('{{conference.posterDeadline}}', c), /September 23/);
  c.countdown.visible = false;
  assert.equal(document(renderHomepage(home, c)).querySelector('[data-countdown]'), null);
});
test('cards can be reordered, hidden, added and removed', () => {
  const home = loadHomepage();
  const c = loadConference();
  const explore = section(home, 'explore');
  explore.cards.reverse();
  explore.cards[1].visible = false;
  const card = { ...explore.cards[0], id: 'another-card', heading: 'Another resource' };
  explore.cards.push(card);
  validateHomepage(home, c);
  const doc = document(renderHomepage(home, c));
  assert.equal(doc.querySelector('h3').textContent, 'Three');
  assert.match(doc.body.textContent, /Another resource/);
  explore.cards.pop();
  assert.doesNotMatch(renderHomepage(home, c), /Another resource/);
});
for (const [name, mutate, pattern] of [
  ['missing heading', (h) => delete section(h, 'explore').heading, /plain text/],
  [
    'HTML injection',
    (h) => (section(h, 'explore').heading = '<img src=x onerror=alert(1)>'),
    /plain text/,
  ],
  ['unsafe URL', (h) => (section(h, 'hero').button1Url = 'javascript:alert(1)'), /http/],
  ['encoded traversal', (h) => (section(h, 'hero').button1Url = '/%2e%2e/register/'), /unsafe/],
  ['missing image alt', (h) => (section(h, 'hero').imageAlt = ' '), /plain text/],
  ['missing image', (h) => (section(h, 'hero').image = '/images/not-real.jpg'), /does not exist/],
  ['duplicate identifier', (h) => (section(h, 'explore').id = section(h, 'hero').id), /unique/],
  [
    'duplicate integration',
    (h) => h.sections.push({ ...section(h, 'recent-events'), id: 'another' }),
    /at most one/,
  ],
  ['unknown component', (h) => (section(h, 'explore').type = '../hero'), /supported/],
  ['unknown field', (h) => (section(h, 'explore').html = 'hello'), /unsupported/],
  ['hidden hero', (h) => (section(h, 'hero').visible = false), /hero/],
  [
    'unknown reference',
    (h) => (section(h, 'explore').heading = '{conference.toString}'),
    /Unknown/,
  ],
])
  test(`homepage rejects ${name}`, () => {
    const h = loadHomepage();
    mutate(h);
    assert.throws(() => validateHomepage(h, loadConference()), pattern);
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
test('inactive features accept omitted settings and active countdown targets must resolve', () => {
  const c = loadConference();
  c.countdown = { visible: false };
  c.cfp = { status: 'closed' };
  c.registration = { status: 'closed' };
  c.venue = {};
  delete c.poster.deadline;
  assert.doesNotThrow(() => validateConference(c));
  assert.throws(
    () => renderConferenceReferences('{{conference.registrationExternalUrl}}', c),
    /Missing/,
  );
  c.countdown = loadConference().countdown;
  assert.throws(() => validateConference(c), /chronological/);
});
test('countdowns and advance sales may precede the event year', () => {
  const c = loadConference(2031);
  c.registration.superEarlyBirdDeadline = '2030-12-17T12:00:00-08:00';
  c.countdown.target = '2031-10-11T11:00:00-07:00';
  validateConference(c);
  const stages = JSON.parse(
    document(renderHomepage(loadHomepage(), c)).querySelector('[data-countdown]').dataset
      .countdownStages,
  );
  assert.deepEqual(
    stages.map((s) => s.deadline),
    [c.registration.superEarlyBirdDeadline, c.registration.earlyBirdDeadline, c.countdown.target],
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

test('conference tokens reflect the supplied edition and deadlines', () => {
  const c = loadConference(2032);
  c.poster.deadline = '2032-05-03';
  c.venue.city = 'Lakeside';
  const doc = document(
    renderConferenceReferences(
      '<div data-price="{{conference.pricingJson}}">{{conference.location}} {{conference.posterDeadline}}</div>',
      c,
    ),
  );
  assert.match(doc.body.textContent, /Lakeside, OR May 3/);
  assert.equal(
    JSON.parse(doc.querySelector('div').dataset.price).periods[0].deadline,
    c.registration.superEarlyBirdDeadline,
  );
});
test('closed registration can omit vendor and pricing fields without broken actions', () => {
  const c = loadConference();
  c.registration = { status: 'closed' };
  c.countdown = { visible: false };
  validateConference(c);
  const page = document(
    renderConferenceReferences(readFileSync('src/register/index.html', 'utf8'), c),
  );
  assert.equal(
    page.querySelector(
      '[data-conference-pricing],a[href=""],a[href="undefined"],[data-pricing-period-badge]',
    ),
    null,
  );
});
