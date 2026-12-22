import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { test, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { preparePages } from '../../scripts/pages.mjs';
import { renderHomepage, validateHomepage } from '../../scripts/homepage.mjs';
import { conference } from '../helpers/editorial.mjs';

const item = (data) => ({ id: randomUUID(), visible: true, ...data });
function output(blocks, title = 'Sample', header = { style: 'plain', description: 'Visit us' }) {
  const record = {
    schemaVersion: 1,
    id: randomUUID(),
    status: 'published',
    title,
    path: '/sample/',
    seo: { title, description: 'Example' },
    header,
    blocks,
  };
  return preparePages([record]).pages.get('sample/index.html');
}
const doc = (...args) => new JSDOM(output(...args)).window.document;
const action = () =>
  item({
    type: 'call-to-action',
    heading: 'View more',
    buttons: [
      item({ label: 'Visit', url: 'https://example.org/video', style: 'gold', newTab: true }),
    ],
  });
const entry = (title) => item({ title, url: 'https://example.org/resource.pdf' });
const list = (documents) => item({ type: 'document-list', documents });
const group = (heading, people) => item({ type: 'people-cards', heading, people });
const tier = (name) => item({ name, heading: name + ' partners' });
const directory = () =>
  item({
    type: 'sponsors',
    presentation: 'directory',
    sourceYear: 2026,
    tiers: [tier('Local'), tier('Regional')],
    emptyText: '[Join us](/)',
  });

test('visible document counts, links and ordering change independently of the promotion', () => {
  const a = entry('New volume'),
    b = entry('Older edition'),
    block = list([a, b]),
    promo = action();
  const other = list([]);
  const counts = (d) =>
    [...d.querySelectorAll('[data-document-count]')].map((x) => x.textContent.trim());
  const first = doc([promo, block, other], 'Updated', {
    style: 'plain',
    description: 'Changed intro',
    image: {},
  });
  assert.match(
    first.body.textContent,
    /Updated[\s\S]*Changed intro[\s\S]*View more[\s\S]*New volume/,
  );
  assert.deepEqual(counts(first), ['2 documents', '0 documents']);
  a.visible = false;
  assert.deepEqual(counts(doc([block])), ['1 document']);
  a.visible = true;
  a.newTab = true;
  a.url = 'https://example.org/changed.pdf';
  a.filename = 'new.pdf';
  block.documents.reverse();
  promo.heading = 'Watch';
  const moved = doc([block, promo]);
  assert.match(moved.body.textContent, /Older edition[\s\S]*New volume[\s\S]*Watch/);
  assert.ok(moved.querySelector('a[href$="changed.pdf"][target="_blank"][rel~="noopener"]'));
  promo.visible = false;
  block.documents.pop();
  assert.doesNotMatch(doc([block, promo]).body.textContent, /Watch|New volume/);
  block.showCount = false;
  assert.equal(doc([block]).querySelector('[data-document-count]'), null);
});
test('managed documents survive removal and invalid destinations are rejected', () => {
  const name = readdirSync('src/docs').find((n) => /^[\w.-]+\.pdf$/i.test(n));
  const file = '/docs/' + name,
    before = readFileSync('src' + file);
  const block = list([item({ file, title: 'Resource' })]);
  assert.equal(doc([block]).querySelector('a').getAttribute('href'), file);
  block.documents = [];
  assert.equal(doc([block]).querySelector('a'), null);
  assert.deepEqual(readFileSync('src' + file), before);
  for (const data of [
    {},
    { file, url: '/' },
    { file: '/docs/../private.pdf' },
    { url: 'javascript:void(0)' },
    { url: 'https://buy.stripe.com/no' },
  ])
    assert.throws(() => output([list([item({ title: 'Resource', ...data })])]));
});
test('memberships move, repeat and restore without requiring a photo, URL or shared record', () => {
  const a = item({ name: 'Avery', role: 'Lead', photo: {} }),
    b = item({ name: 'Taylor', biography: 'Local **bio**' });
  const one = group('Committee', [a, b]),
    two = group('Guests', [item({ name: a.name })]);
  assert.equal(doc([one, two]).querySelectorAll('article').length, 3);
  one.people.reverse();
  one.heading = 'Hosts';
  a.role = 'Facilitator';
  assert.match(doc([one]).body.textContent, /Hosts[\s\S]*Taylor[\s\S]*Avery[\s\S]*Facilitator/);
  two.people.push(one.people.shift());
  b.visible = false;
  assert.doesNotMatch(doc([two, one]).body.textContent, /Taylor/);
  b.visible = true;
  one.visible = false;
  assert.match(doc([two, one]).body.textContent, /Guests[\s\S]*Taylor/);
  one.visible = true;
  assert.match(doc([two, one]).body.textContent, /Guests[\s\S]*Hosts/);
  two.people.pop();
  assert.doesNotMatch(output([two]), /Taylor/);
});
test('referenced bios are protected, direct copy wins, and replacing a photo keeps its alt text', () => {
  const record = readdirSync('content/bios')
    .map((slug) => JSON.parse(readFileSync('content/bios/' + slug + '/about.json', 'utf8')))
    .find((r) => r.bio?.trim());
  const file = 'content/bios/' + record.slug + '/about.json',
    before = readFileSync(file);
  const a = item({ name: 'Speaker', bioRef: record.slug }),
    g = group('Group', [a]);
  const another = group('Other', [item({ name: a.name, bioRef: a.bioRef })]);
  assert.equal(doc([g, another]).querySelectorAll('article .cms-formatted').length, 2);
  assert.ok(doc([g]).body.textContent.includes(record.bio.trim().slice(0, 20)));
  a.biography = 'Override **only**';
  a.photo = { src: '/images/brand/pnsqc-logo.jpg', alt: 'Portrait' };
  assert.equal(doc([g]).querySelector('strong').textContent, 'only');
  a.photo.src = '/images/events/conference/2025/group_photo.jpg';
  assert.equal(doc([g]).querySelector('img').alt, 'Portrait');
  assert.equal(doc([]).querySelector('article'), null);
  assert.deepEqual(readFileSync(file), before);
  delete a.photo.alt;
  assert.throws(() => output([g]), /alternative text/);
  delete a.photo;
  for (const bioRef of ['../private', 'missing-record-for-testing']) {
    a.bioRef = bioRef;
    assert.throws(() => output([g]), /biography/);
  }
});
test('reusable blocks work together on the homepage and reject duplicate IDs and unsafe data', () => {
  const member = item({ name: 'Guest' }),
    g = group('Team', [member]);
  const home = { schemaVersion: 1, sections: [g, list([entry('Guide')]), directory()] };
  validateHomepage(home, conference());
  assert.match(renderHomepage(home, conference()), /Guest[\s\S]*Guide[\s\S]*Local partners/);
  assert.throws(() => output([g, group('Repeat', [member])]), /duplicate/);
  member.url = 'javascript:alert(1)';
  assert.throws(() => output([g]));
  delete member.url;
  member.biography = '<script>bad()</script>';
  assert.throws(() => output([g]), /Markdown/);
});
test('directory levels and promotion move independently and use a pinned public source', () => {
  const b = directory(),
    promo = action();
  const active = conference();
  active.year = b.sourceYear + 1;
  const home = { schemaVersion: 1, sections: [b] };
  const pinned = new JSDOM(renderHomepage(home, active)).window.document;
  assert.equal(
    pinned.querySelector('[data-sponsor-directory]').dataset.sponsorEndpoint,
    'https://api.meetinghand.com/api/events/pnsqc-2026',
  );
  b.tiers.reverse();
  b.tiers.push(tier('Friends'));
  const d = doc([b, promo]);
  assert.match(
    d.body.textContent,
    /Regional partners[\s\S]*Local partners[\s\S]*Friends partners[\s\S]*View more/,
  );
  assert.equal(d.querySelectorAll('script[src="/js/sponsor-directory.js"]').length, 1);
  b.visible = false;
  assert.equal(doc([promo, b]).querySelector('[data-sponsor-directory]'), null);
  b.visible = true;
  b.tiers[0].visible = false;
  assert.doesNotMatch(doc([b]).body.textContent, /Regional/);
  b.tiers = [];
  assert.equal(doc([b]).querySelectorAll('[data-sponsor-tier]').length, 0);
  b.tiers = [tier('same'), tier(' SAME ')];
  assert.throws(() => output([b]), /duplicate sponsor/);
  b.tiers = [];
  b.sourceYear = 9999;
  assert.throws(() => output([b]), /source year/);
  b.sourceYear = 2026;
  b.endpoint = 'https://example.org';
  assert.throws(() => output([b]), /unknown field/);
});

for (const mode of ['loaded', 'empty', 'failure']) {
  test('MeetingHand directory groups logos, details and links with ' + mode + ' data', async () => {
    const b = directory();
    const dom = new JSDOM(output([b]), {
      runScripts: 'outside-only',
      url: 'https://site.test/sample/',
    });
    try {
      const { window } = dom,
        d = window.document;
      const fetch = vi.fn(async () => {
        if (mode === 'failure') throw new Error('offline');
        return Response.json({
          data: {
            sponsors:
              mode === 'empty'
                ? []
                : [
                    {
                      name: 'REGIONAL',
                      sponsors: [
                        {
                          id: 3,
                          title: 'Partner',
                          logo: 'https://example.org/logo.png',
                          website: 'https://example.org/',
                          description: '<p>Partner profile</p>',
                        },
                      ],
                    },
                  ],
          },
        });
      });
      window.fetch = fetch;
      window.eval(readFileSync('src/js/sponsor-directory.js', 'utf8'));
      assert.match(d.querySelector('[data-sponsor-status]').textContent, /Loading/);
      await vi.waitFor(() =>
        assert.ok([...d.querySelectorAll('[data-sponsor-tier]')].every((s) => !s.hidden)),
      );
      assert.equal(fetch.mock.calls.length, 1);
      assert.equal(fetch.mock.calls[0][0], 'https://api.meetinghand.com/api/events/pnsqc-2026');
      const [local, regional] = d.querySelectorAll('[data-sponsor-tier]');
      assert.equal(local.querySelector('[data-sponsor-empty]').hidden, false);
      assert.equal(regional.querySelector('[data-sponsor-empty]').hidden, mode === 'loaded');
      if (mode === 'loaded') {
        const button = regional.querySelector('button');
        assert.equal(button.querySelector('img').src, 'https://example.org/logo.png');
        const fragment = d.getElementById(button.dataset.detailsModalOpen).content;
        assert.match(fragment.textContent, /Partner profile/);
        assert.equal(fragment.querySelector('a').href, 'https://example.org/');
      } else assert.equal(d.querySelector('[data-sponsor-grid] button'), null);
    } finally {
      dom.window.close();
    }
  });
}
