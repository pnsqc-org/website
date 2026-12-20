import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { homepage, conference } from '../helpers/editorial.mjs';
import { validateHomepage, renderHomepage } from '../../scripts/homepage.mjs';
import { preparePages } from '../../scripts/pages.mjs';
import { payments } from '../../scripts/page-blocks.mjs';
import { onRequestGet } from '../../functions/api/recent-events.js';
import { onRequest } from '../../functions/index.js';
import { renderEmptyStateCard, renderErrorStateCard } from '../../functions/_lib/recent-events.mjs';

const item = (fields = {}) => ({ id: randomUUID(), visible: true, ...fields });
const text = (body) => item({ type: 'rich-text', presentation: 'panel', body });
const button = () => item({ label: 'Go', url: '/', style: 'gold', newTab: false });
const page = (path, blocks) => ({
  schemaVersion: 1,
  id: randomUUID(),
  title: 'Demo',
  status: 'published',
  seo: { title: 'Demo - PNSQC', description: 'Example' },
  path,
  blocks,
});
const widgets = () =>
  homepage()
    .sections.filter((b) => ['recent-events', 'sponsors', 'newsletter'].includes(b.type))
    .map((b) => ({ ...b, id: randomUUID(), heading: 'Custom ' + b.type }));
const render = (sections) => {
  const home = { schemaVersion: 1, sections },
    c = conference();
  validateHomepage(home, c);
  return new JSDOM(renderHomepage(home, c)).window.document;
};

test('homepage shares all seven page renderers and respects editing operations', () => {
  const column = { id: randomUUID(), label: 'Day' };
  const hero = item({ type: 'hero', intro: 'Welcome' });
  const blocks = [
    text('First **announcement**'),
    hero,
    text('Second'),
    item({ type: 'call-to-action', heading: 'Join', buttons: [button()] }),
    item({ type: 'card-grid', layout: 'panels', cards: [item({ title: 'Card title' })] }),
    item({
      type: 'information-list',
      presentation: 'columns',
      entries: [item({ label: 'Member' })],
    }),
    item({
      type: 'image-and-text',
      placement: 'left',
      image: { src: '/images/brand/pnsqc-logo.jpg', alt: 'Logo' },
    }),
    item({
      type: 'table',
      presentation: 'comparison',
      heading: 'Schedule',
      columns: [column],
      rows: [item({ cells: [{ columnId: column.id, body: 'Tuesday' }] })],
      showColumnHeadings: true,
      firstColumnIsRowHeader: false,
    }),
    item({
      type: 'payment-links',
      paymentGroup: 'pnsqc-donations',
      heading: 'Give',
      explanation: 'Voluntary',
    }),
  ];
  const doc = render(blocks);
  assert.equal(doc.querySelector('strong').textContent, 'announcement');
  assert.equal(doc.querySelector('img').alt, 'Logo');
  assert.match(doc.querySelector('table').textContent, /Tuesday/);
  assert.match(doc.body.textContent, /Card title[\s\S]*Member/);
  assert.equal(doc.querySelector('a').textContent, 'Go');
  assert.deepEqual(
    [...doc.querySelectorAll('[role=group] a')].map((a) => a.href),
    payments['pnsqc-donations'].map((p) => p.url),
  );
  blocks.reverse();
  blocks[0].visible = false;
  assert.equal(render(blocks).querySelector('[role=group]'), null);
  blocks[0].visible = true;
  assert.deepEqual(
    [...render(blocks).querySelectorAll('[data-home-section]')].map((n) => n.dataset.homeSection),
    blocks.map((b) => b.id),
  );
  blocks.shift();
  assert.equal(render(blocks).querySelector('[role=group]'), null);
});
test('repeatable heroes and calls to action support optional actions and one primary heading', () => {
  const heroes = [0, 1, 3].map((n) =>
    item({ type: 'hero', intro: 'Count ' + n, buttons: Array.from({ length: n }, button) }),
  );
  const doc = render([...heroes, item({ type: 'call-to-action', heading: 'Read this' })]);
  assert.deepEqual(
    [...doc.querySelectorAll('[data-home-section]')].map((n) => n.querySelectorAll('a').length),
    [0, 1, 3, 0],
  );
  assert.equal(doc.querySelectorAll('h1').length, 1);
  assert.equal(doc.querySelectorAll('[data-countdown]').length, 1);
  assert.equal(doc.querySelector('img'), null);
  heroes[0].visible = false;
  assert.match(render(heroes).querySelector('h1').textContent, /Count 1/);
  assert.equal(render([text('No hero')]).querySelectorAll('h1').length, 1);
});
test('independent pages can reorder, hide, restore and remove widgets', () => {
  const [events, sponsors, news] = widgets();
  const first = page('/one/', [
    news,
    text('Between'),
    events,
    sponsors,
    { ...news, id: randomUUID() },
  ]);
  const second = page('/two/', widgets().reverse());
  const build = () =>
    [...preparePages([first, second]).pages.values()].map(
      (html) => new JSDOM(html).window.document,
    );
  const [a, b] = build();
  for (const d of [a, b]) {
    const ids = [...d.querySelectorAll('[id]')].map((n) => n.id);
    assert.equal(ids.length, new Set(ids).size);
    assert.equal(d.querySelectorAll('script[src="/js/details-modal.js"]').length, 1);
    assert.ok(d.querySelector('[data-event-feed]'));
    assert.match(d.body.textContent, /Custom sponsors/);
    for (const label of d.querySelectorAll('label')) assert.ok(label.control);
  }
  assert.equal(a.querySelectorAll('[data-substack-form]').length, 2);
  assert.match(a.body.textContent, /Custom newsletter[\s\S]*Between[\s\S]*Custom recent-events/);
  events.visible = false;
  assert.equal(build()[0].querySelector('[data-event-feed],script[src*="recent-events"]'), null);
  events.visible = true;
  first.blocks.reverse();
  assert.ok(build()[0].querySelector('[data-event-feed]'));
  first.blocks = [];
  assert.equal(build()[0].querySelector('script'), null);
});
test('shared safeguards reject collisions, inappropriate types and payment overrides', () => {
  for (const type of ['hero', 'explore', 'poster'])
    assert.throws(() => preparePages([page('/bad/', [item({ type })])]), /unknown block/);
  const [events] = widgets();
  assert.throws(() => render([events, { ...events, id: randomUUID() }]), /at most one/);
  assert.throws(
    () => render([events, { ...text('Hello'), heading: 'Conflict', anchor: 'recent-events' }]),
    /duplicate HTML/,
  );
  assert.throws(
    () =>
      render([
        item({ type: 'hero', buttons: [{ ...button(), url: 'https://buy.stripe.com/example' }] }),
      ]),
    /Stripe/,
  );
  assert.throws(
    () =>
      render([
        item({
          type: 'payment-links',
          heading: 'Give',
          paymentGroup: 'other',
          explanation: 'Test',
        }),
      ]),
    /payment group/,
  );
});

for (const [state, cards, expected] of [
  [
    'populated',
    '<article data-carousel-slide><h3>Community meeting</h3></article>',
    /Community meeting/,
  ],
  ['empty', renderEmptyStateCard('demo'), /No recent Meetup/],
  ['error', renderErrorStateCard('demo'), /temporarily unavailable/],
]) {
  test('both routes show the same ' + state + ' event cards and sponsor state', async () => {
    const cached = vi.fn(async () => new Response(cards));
    vi.stubGlobal('caches', { default: { match: cached } });
    vi.stubGlobal(
      'HTMLRewriter',
      class {
        on(selector, handler) {
          this.selector = selector;
          this.handler = handler;
          return this;
        }
        transform(response) {
          this.handler.element({
            setInnerContent: (html) => {
              response.track.innerHTML = html;
            },
            removeAttribute: () => {},
            setAttribute: () => {},
          });
          return response;
        }
      },
    );
    try {
      const generic = [...preparePages([page('/demo/', widgets())]).pages.values()][0];
      for (const [route, markup] of [
        ['/', renderHomepage(homepage(), conference())],
        ['/demo/', generic],
      ]) {
        const { window } = new JSDOM(markup, {
          runScripts: 'outside-only',
          url: 'https://example.test' + route,
        });
        try {
          const d = window.document;
          const track = d.querySelector('[data-carousel-track]');
          const ctx = {
            request: new Request('https://example.test' + route),
            env: { MEETUP_GROUP_URLNAME: 'demo', MEETUP_SIGNING_KEY_PEM: 'private-test-value' },
            next: async () =>
              Object.assign(new Response('', { headers: { 'content-type': 'text/html' } }), {
                track,
              }),
          };
          assert.equal(track.dataset.recentEventsState, 'loading');
          if (route === '/') await onRequest(ctx);
          window.fetch = async (url) => {
            if (url === '/api/recent-events')
              return onRequestGet({ ...ctx, request: new Request('https://example.test' + url) });
            assert.match(url, /^https:\/\/api\.meetinghand\.com\//);
            if (state === 'error') throw new Error('Offline');
            return Response.json({
              sponsors: [
                {
                  name: 'Platinum',
                  sponsors: state === 'empty' ? [] : [{ id: 1, title: 'Example sponsor' }],
                },
              ],
            });
          };
          for (const file of ['recent-events-carousel', 'sponsor-directory', 'substack-subscribe'])
            window.eval(readFileSync('src/js/' + file + '.js', 'utf8'));
          await vi.waitFor(() => {
            assert.match(track.textContent, expected);
            assert.equal(d.querySelector('[data-sponsor-tier]').hidden, false);
            if (state === 'populated')
              assert.match(d.querySelector('[data-sponsor-grid]').textContent, /Example sponsor/);
            else assert.equal(d.querySelector('[data-sponsor-empty]').hidden, false);
          });
          assert.equal(
            d.querySelector('form').action,
            'https://newsletter.pnsqc.org/api/v1/free?nojs=true',
          );
          assert.ok(!d.body.innerHTML.includes('private-test-value'));
        } finally {
          window.close();
        }
      }
      assert.equal(cached.mock.calls.length, 2);
      assert.equal(cached.mock.calls[0][0].url, cached.mock.calls[1][0].url);
    } finally {
      vi.unstubAllGlobals();
    }
  });
}
