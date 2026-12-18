import assert from 'node:assert/strict';
import { beforeAll, describe, test } from 'vitest';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { JSDOM } from 'jsdom';
import { loadPages, preparePages, pageOutput, pageRouteStubs } from '../../scripts/pages.mjs';
import { richText } from '../../scripts/content-validation.mjs';
import { validateNavigation } from '../../scripts/navigation.mjs';
import { blockRegistry, payments } from '../../scripts/page-blocks.mjs';

const doc = (html) => new JSDOM(html).window.document;
const text = (el) => {
  const copy = el.cloneNode(true);
  copy
    .querySelectorAll('h1,h2,h3,p,div,section,article,li,span,a,dt,dd')
    .forEach((node) => node.after(' '));
  return copy.textContent.replace(/\s+/g, ' ').trim();
};
const identity = () => ({ id: randomUUID(), visible: true });
const fresh = () => ({
  schemaVersion: 1,
  id: randomUUID(),
  title: 'Example',
  path: '/example/',
  status: 'published',
  seo: { title: 'Example - PNSQC', description: 'An example page.' },
  blocks: [
    {
      ...identity(),
      type: 'rich-text',
      heading: 'Welcome',
      body: 'Hello **community**.',
      presentation: 'prose',
    },
  ],
});
const render = (page) =>
  [
    ...preparePages([page], {
      renderedPages: pageRouteStubs(loadPages().filter((other) => other.path !== page.path)),
    }).pages.values(),
  ][0];

test('heading-only text blocks accept omitted empty CMS bodies', () => {
  const page = fresh();
  delete page.blocks[0].body;
  assert.match(render(page), /Welcome/);
});

test('linked cards respect hidden links and allow title-only descriptions', () => {
  const page = fresh();
  page.blocks = [
    {
      ...identity(),
      type: 'card-grid',
      heading: 'Resources',
      layout: 'links',
      cards: [
        {
          ...identity(),
          title: 'Resource',
          link: {
            ...identity(),
            visible: false,
            label: 'Read',
            url: '/about/',
            style: 'inline',
            newTab: false,
          },
        },
      ],
    },
  ];
  const html = render(page);
  assert.doesNotMatch(html, /undefined|href="\/about\/"/);
  page.blocks[0].cards[0].link.visible = true;
  assert.match(render(page), /href="\/about\/"/);
});

test('slashless managed destinations retain anchor validation', () => {
  const nav = { items: [{ id: 'link', label: 'Example', type: 'link', href: '/example#section' }] };
  assert.doesNotThrow(() =>
    validateNavigation(nav, { renderedPages: { '/example/': '<h2 id="section">Section</h2>' } }),
  );
  assert.throws(
    () => validateNavigation(nav, { renderedPages: { '/example/': '<h2>Section</h2>' } }),
    /fragment/,
  );
});

test('header links cannot point at hidden headings in the final render', () => {
  const page = fresh();
  page.blocks[0].anchor = 'welcome';
  page.blocks[0].visible = false;
  page.header = {
    style: 'plain',
    buttons: [{ label: 'Read', url: '/example/#welcome', newTab: false }],
  };
  assert.throws(() => render(page), /fragment/);
});

for (const name of ['volunteer', 'donate'])
  test(`${name}: preserves text, heading order and all destinations`, () => {
    const before = doc(
      readFileSync(new URL(`../fixtures/pages/${name}-before.html`, import.meta.url), 'utf8'),
    ).querySelector('.page-shell');
    const page = loadPages().find((p) => p.path.includes(name));
    const after = doc(render(page)).querySelector('.page-shell');
    assert.equal(text(after), text(before));
    assert.deepEqual(
      [...after.querySelectorAll('h1,h2,h3')].map(text),
      [...before.querySelectorAll('h1,h2,h3')].map(text),
    );
    const links = (el) =>
      [...el.querySelectorAll('a')].map((a) => [a.getAttribute('href'), a.target, a.rel]);
    assert.deepEqual(links(after), links(before));
  });

test('file-only discovery supports creation and deletion without any route code', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'pnsqc-pages-'));
  try {
    writeFileSync(path.join(dir, 'anything.json'), JSON.stringify(fresh()));
    const records = loadPages(dir);
    assert.equal(preparePages(records).pages.size, 1);
    assert.ok(preparePages(records).pages.has('example/index.html'));
    rmSync(path.join(dir, 'anything.json'));
    assert.equal(loadPages(dir).length, 0);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test('sections can repeat, reorder, hide, restore and be removed', () => {
  const p = fresh();
  p.blocks.push({ ...p.blocks[0], ...identity(), heading: 'Second' });
  p.blocks.reverse();
  assert.deepEqual([...doc(render(p)).querySelectorAll('h2')].map(text), ['Second', 'Welcome']);
  p.blocks[0].visible = false;
  assert.equal(doc(render(p)).querySelectorAll('h2').length, 1);
  p.blocks[0].visible = true;
  p.blocks.pop();
  assert.equal(text(doc(render(p)).querySelector('h2')), 'Second');
});

test('unpublished pages have no output, can be restored and cannot be linked publicly', () => {
  const p = fresh();
  p.status = 'unpublished';
  assert.equal(preparePages([p]).pages.size, 0);
  assert.throws(
    () =>
      validateNavigation(
        { items: [{ id: 'test', label: 'Example', type: 'link', href: p.path }] },
        { renderedPages: preparePages([p]).renderedPages },
      ),
    /does not exist/,
  );
  p.status = 'published';
  const published = preparePages([p]);
  assert.equal(published.pages.size, 1);
  assert.ok(published.pages.has('example/index.html'));
  const navigation = { items: [{ id: 'test', label: 'Example', type: 'link', href: p.path }] };
  assert.doesNotThrow(() => validateNavigation(navigation, published));
  p.status = 'unpublished';
  const unpublished = preparePages([p]);
  assert.equal(unpublished.pages.size, 0);
  assert.throws(() => validateNavigation(navigation, unpublished), /does not exist/);
  p.status = 'published';
  assert.deepEqual(preparePages([p]).pages, published.pages);
});

test('published managed pages cannot link to drafts', () => {
  const draft = fresh();
  draft.status = 'unpublished';
  const p = fresh();
  p.id = randomUUID();
  p.path = '/other/';
  p.blocks[0].body = '[Example](/example/)';
  assert.throws(() => preparePages([p, draft]), /does not exist/);
});

test('generated destinations and anchors are valid navigation targets', () => {
  const p = fresh();
  p.blocks[0].anchor = 'welcome';
  const options = { renderedPages: preparePages([p]).renderedPages };
  validateNavigation(
    { items: [{ id: 'test', label: 'Example', type: 'link', href: '/example/#welcome' }] },
    options,
  );
  assert.throws(
    () =>
      validateNavigation(
        { items: [{ id: 'test', label: 'Example', type: 'link', href: '/example/#missing' }] },
        options,
      ),
    /fragment/,
  );
});

for (const route of [
  '/../escape/',
  '/%2e%2e/escape/',
  '//bad/',
  '/Bad/',
  '/bad',
  '/js/new/',
  '/_program-detail/',
  '/about/?x=1',
  '/a\\b/',
])
  test(`rejects route ${route}`, () => assert.throws(() => pageOutput(route)));
test('rejects duplicate routes, identities and source collisions', () => {
  const p = fresh();
  const other = fresh();
  assert.throws(() => preparePages([p, other]), /duplicate route/);
  other.path = '/other/';
  other.id = p.id;
  assert.throws(() => preparePages([p, other]), /UUID/);
  p.path = '/register/';
  assert.throws(() => preparePages([p]), /collision/);
});

for (const [label, edit] of [
  ['unknown block', (p) => (p.blocks[0].type = 'script')],
  ['duplicate block ID', (p) => p.blocks.push(structuredClone(p.blocks[0]))],
  ['visibility', (p) => (p.blocks[0].visible = 'yes')],
  ['page title', (p) => (p.title = '<script>')],
  ['SEO injection', (p) => (p.seo.title = 'Title\nrobots: noindex')],
  ['HTML', (p) => (p.blocks[0].body = '<img src=x onerror=alert(1)>')],
  ['unsafe link', (p) => (p.blocks[0].body = '[click](javascript:alert%281%29)')],
  ['payment bypass', (p) => (p.blocks[0].body = '[pay](https://buy.stripe.com/anything)')],
  [
    'missing image',
    (p) => {
      p.seo.image = '/images/missing.png';
      p.seo.imageAlt = 'Missing';
    },
  ],
])
  test(`validation rejects ${label}`, () => {
    const p = fresh();
    edit(p);
    assert.throws(() => render(p));
  });

test('Markdown renderer supports lists and safe formatting while escaping text', () => {
  const html = richText(
    '**Bold** and *emphasis*\n\n- First\n- Second\n\n[Email](mailto:hello@pnsqc.org)',
  );
  assert.equal(doc(html).querySelectorAll('li').length, 2);
  assert.equal(text(doc(html).querySelector('strong')), 'Bold');
  assert.throws(() => richText('<script>alert(1)</script>'));
  assert.throws(() => richText('[bad](data:text/html,x)'));
});

for (const count of [0, 1, 3, 8])
  test(`card and entry lists support ${count} items`, () => {
    const p = fresh();
    p.blocks = [
      {
        ...identity(),
        type: 'card-grid',
        heading: 'Cards',
        introduction: '',
        layout: 'panels',
        cards: Array.from({ length: count }, (_, i) => ({
          ...identity(),
          title: `Card ${i}`,
          description: 'Description',
        })),
      },
      {
        ...identity(),
        type: 'information-list',
        heading: 'Information',
        introduction: '',
        presentation: 'columns',
        entries: Array.from({ length: count }, (_, i) => ({
          ...identity(),
          label: `Entry ${i}`,
          description: 'Description',
        })),
      },
    ];
    assert.equal(doc(render(p)).querySelectorAll('article').length, count);
    assert.equal(doc(render(p)).querySelectorAll('li').length, count);
    if (count) {
      p.blocks[0].cards[0].visible = false;
      p.blocks[1].entries.pop();
      assert.equal(doc(render(p)).querySelectorAll('article').length, count - 1);
      assert.equal(doc(render(p)).querySelectorAll('li').length, count - 1);
    }
  });

test('category references follow entry renames and prevent deletion of referenced entries', () => {
  const p = loadPages().find((p) => p.path === '/volunteer/');
  const list = p.blocks.find((b) => b.type === 'information-list');
  list.entries[0].label = 'Renamed department';
  assert.match(render(p), /Renamed department/);
  list.entries.shift();
  assert.throws(() => render(p), /missing category/);
});

test('all approved block renderers exist and payment amounts cannot be supplied by content', () => {
  assert.deepEqual(Object.keys(blockRegistry).sort(), [
    'call-to-action',
    'card-grid',
    'image-and-text',
    'information-list',
    'payment-links',
    'rich-text',
    'table',
  ]);
  assert.deepEqual(
    payments['pnsqc-donations'].map((p) => p.label),
    ['$50', '$100', '$250', '$500'],
  );
  const p = fresh();
  p.blocks = [
    {
      ...identity(),
      type: 'payment-links',
      heading: 'Donate',
      description: '',
      explanation: 'Checkout',
      paymentGroup: 'unapproved',
    },
  ];
  assert.throws(() => render(p), /payment group/);
});

test('image and text shares validation, placement and accessible media', () => {
  const p = fresh();
  p.blocks = [
    {
      ...identity(),
      type: 'image-and-text',
      heading: 'Community',
      description: 'A **community**.',
      placement: 'right',
      image: { src: '/images/events/conference/2025/group_photo.jpg', alt: 'Conference attendees' },
      buttons: [],
    },
  ];
  assert.equal(doc(render(p)).querySelector('img').alt, 'Conference attendees');
  p.blocks[0].image.alt = '';
  assert.throws(() => render(p), /alternative/);
});

test('payment destination and amount overrides are rejected, not silently accepted', () => {
  const p = loadPages().find((p) => p.path === '/about/donate/');
  p.blocks.find((b) => b.type === 'payment-links').url = 'https://example.org/pay';
  assert.throws(() => render(p), /unknown field url/);
});

test('normalized Stripe hostnames cannot bypass payment protection', () => {
  for (const host of ['buy.stripe.com.', '%62uy.stripe.com']) {
    const p = fresh();
    p.blocks[0].body = `[Pay](https://${host}/changed)`;
    assert.throws(() => render(p), /Payment Links/);
  }
});

test('optional information introduction can be omitted by a new CMS entry', () => {
  const p = fresh();
  p.blocks = [
    {
      ...identity(),
      type: 'information-list',
      heading: 'Facts',
      presentation: 'facts',
      entries: [],
    },
  ];
  assert.doesNotMatch(render(p), /undefined/);
});

test('duplicate manual/generated anchors and shared anchors are rejected', () => {
  const p = fresh();
  p.blocks.push({ ...p.blocks[0], ...identity(), anchor: `heading-${p.blocks[0].id}` });
  assert.throws(() => render(p), /duplicate anchor/);
  p.blocks.pop();
  p.blocks[0].anchor = 'main-content';
  assert.throws(() => render(p), /reserved/);
});

test('redirects to managed pages resolve their final anchors', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'pnsqc-routes-'));
  try {
    writeFileSync(path.join(dir, '_redirects'), '/old/ /new/ 301\n');
    validateNavigation(
      { items: [{ id: 'route', label: 'New', type: 'link', href: '/old/#heading' }] },
      { srcDir: dir, renderedPages: { '/new/': '<h2 id="heading">New</h2>' } },
    );
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test('cards and information entries preserve editor ordering, restore and removal', () => {
  const p = loadPages().find((p) => p.path === '/volunteer/');
  const cards = p.blocks.find((b) => b.type === 'card-grid');
  cards.cards.reverse();
  const first = cards.cards[0].title;
  assert.equal(text(doc(render(p)).querySelector('h3')), first);
  cards.cards[0].visible = false;
  assert.notEqual(text(doc(render(p)).querySelector('h3')), first);
  cards.cards[0].visible = true;
  assert.equal(text(doc(render(p)).querySelector('h3')), first);
  const list = p.blocks.find((b) => b.type === 'information-list');
  list.entries.reverse();
  assert.equal(text(doc(render(p)).querySelector('li span')), list.entries[0].label);
});

describe('built pages retain shared header/footer, title, metadata and sitemap entries', () => {
  const routes = loadPages()
    .filter((page) => page.status === 'published')
    .map((page) => page.path);
  const { baseUrl } = JSON.parse(readFileSync('site.config.json', 'utf8'));
  let footer;
  let navCount;
  let urls;

  beforeAll(() => {
    const home = doc(readFileSync('dist/index.html', 'utf8'));
    footer = home.querySelector('footer').outerHTML.replace(/\s+/g, ' ');
    navCount = home.querySelectorAll('header nav').length;
    const sitemap = new JSDOM(readFileSync('dist/sitemap.xml', 'utf8'), {
      contentType: 'application/xml',
    }).window.document;
    urls = [...sitemap.querySelectorAll('loc')].map((entry) => entry.textContent);
  });

  test.each(routes)('%s', (route) => {
    const d = doc(readFileSync(`dist${route}index.html`, 'utf8'));
    assert.ok(d.title.endsWith(' - PNSQC'));
    assert.equal(d.querySelector('footer').outerHTML.replace(/\s+/g, ' '), footer);
    assert.equal(d.querySelectorAll('header nav').length, navCount);
    assert.ok(d.querySelector('main'));
    const url = new URL(route, baseUrl).href;
    assert.equal(d.querySelector('link[rel="canonical"]').href, url);
    assert.equal(urls.filter((entry) => entry === url).length, 1);
  });
});
