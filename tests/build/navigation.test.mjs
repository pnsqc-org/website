import { preparePages } from '../../scripts/pages.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { test } from 'vitest';
import {
  escapeHtml,
  loadNavigation as loadNavigationSource,
  renderNavigation as renderNavigationSource,
  validateNavigation as validateNavigationSource,
} from '../../scripts/navigation.mjs';
import { prepareHomepage } from '../../scripts/homepage.mjs';

const options = {
  renderedPages: preparePages(undefined, {
    renderedPages: prepareHomepage({ renderedPages: preparePages().renderedPages }).renderedPages,
  }).renderedPages,
};
const loadNavigation = () => loadNavigationSource(undefined, options);
const renderNavigation = (data) => renderNavigationSource(data, options);
const validateNavigation = (data) => validateNavigationSource(data, options);

const original = readFileSync(
  new URL('../fixtures/navigation/header-before.html', import.meta.url),
  'utf8',
);
const data = () => structuredClone(loadNavigation());
const label = (el) => el.textContent.trim().replace(/\s+/g, ' ');
const flat = (items) => items.flatMap((item) => [item, ...flat(item.children || [])]);
function links(element) {
  return [...element.querySelectorAll('a, button')]
    .filter((el) => label(el) && !el.id.startsWith('theme-'))
    .map((el) => ({
      label: label(el),
      tag: el.tagName,
      href: el.getAttribute('href'),
      target: el.getAttribute('target'),
      rel: el.getAttribute('rel'),
    }));
}
function tree(element) {
  return [...element.children]
    .filter((el) => el.tagName === 'A' || el.matches('[data-dropdown-root], [data-submenu-root]'))
    .map((el) => {
      if (el.tagName === 'A') return { label: label(el), href: el.getAttribute('href') };
      const trigger = el.querySelector(':scope > button, :scope > a');
      const menu = el.querySelector(':scope > [data-dropdown-menu], :scope > [data-submenu-menu]');
      return {
        label: label(trigger),
        href: trigger.getAttribute('href'),
        children: tree(menu.firstElementChild),
      };
    });
}

test('original desktop and mobile labels, destinations, ordering and link behavior are preserved', () => {
  const before = new JSDOM(original);
  const rendered = renderNavigation(
    JSON.parse(
      readFileSync(
        new URL('../fixtures/navigation/navigation-before.json', import.meta.url),
        'utf8',
      ),
    ),
  );
  for (const [view, selector] of [
    ['desktop', '.header-menu-band'],
    ['mobile', '#mobile-menu'],
  ]) {
    const after = new JSDOM(rendered[view]);
    assert.deepEqual(
      links(after.window.document.body),
      links(before.window.document.querySelector(selector)),
    );
    after.window.close();
  }
  const after = new JSDOM(rendered.desktop);
  assert.deepEqual(
    tree(after.window.document.body),
    tree(before.window.document.querySelector('.header-menu-band')),
  );
  before.window.close();
  after.window.close();
});

test('both layouts use one tree, including three levels and intentional About/CTA differences', () => {
  const nav = data();
  const rendered = renderNavigation(nav);
  for (const view of ['desktop', 'mobile']) {
    const dom = new JSDOM(rendered[view]);
    const doc = dom.window.document;
    assert.equal(doc.querySelectorAll('[data-nav-toggle]').length, 9);
    assert.equal(
      doc.querySelectorAll('a[href="/register/"]').length,
      flat(nav.items).filter((item) => item.href === '/register/' && item.visible !== false).length,
    );
    assert.ok(links(doc.body).some((link) => link.label === 'Financial Policy'));
    const about = doc.getElementById(`${view}-about-toggle`);
    assert.equal(about.tagName, view === 'desktop' ? 'A' : 'BUTTON');
    const cta = [...doc.querySelectorAll('a')].find((el) => label(el) === 'Register Now');
    assert.equal(cta.classList.contains('header-cta-link'), view === 'desktop');
    assert.equal(cta.classList.contains('text-center'), view === 'mobile');
    for (const button of doc.querySelectorAll('[data-nav-toggle]'))
      assert.ok(doc.getElementById(button.getAttribute('aria-controls')));
    dom.window.close();
  }
});

test('adding, removing, renaming, reordering and moving items affects both generated layouts', () => {
  const nav = data();
  const home = nav.items.shift();
  home.label = 'Start here';
  nav.items.push(home);
  nav.items.splice(
    nav.items.findIndex((item) => item.label === 'Blog'),
    1,
  );
  nav.items.unshift({ id: 'new', label: 'New link', type: 'link', href: '/about/' });
  const conference = nav.items.find((item) => item.label === '2026 Conference');
  const moved = conference.children.pop();
  nav.items.find((item) => item.label === 'Get Involved').children.push(moved);
  const rendered = renderNavigation(nav);
  for (const view of ['desktop', 'mobile']) {
    const dom = new JSDOM(rendered[view]);
    const entries = links(dom.window.document.body);
    assert.equal(entries[0].label, 'New link');
    assert.equal(entries.at(-1).label, 'Start here');
    assert.ok(!entries.some((entry) => entry.label === 'Blog'));
    assert.equal(entries.filter((entry) => entry.label === 'Write & Present at PNSQC').length, 1);
    dom.window.close();
  }
});

test('hiding a parent omits descendants in both layouts without changing the source tree', () => {
  const nav = data();
  nav.items[1].visible = false;
  const serialized = JSON.stringify(nav);
  const rendered = renderNavigation(nav);
  for (const html of Object.values(rendered)) {
    assert.ok(!html.includes('2026 Conference'));
    assert.ok(!html.includes('/conference/2026/workshops/'));
    assert.ok(html.includes('Register Now'));
  }
  assert.equal(JSON.stringify(nav), serialized);
});

test('new dropdowns, linked submenus, external links and nested CTAs render without code changes', () => {
  const nav = {
    items: [
      {
        id: 'new-dropdown',
        label: 'New dropdown',
        type: 'dropdown',
        children: [
          {
            id: 'nested',
            label: 'Nested destination',
            type: 'dropdown',
            href: '/about/',
            children: [
              {
                id: 'nested-cta',
                label: 'Visit',
                type: 'cta',
                style: 'gold',
                href: 'https://example.org/?a=1&b=2',
                external: true,
                newTab: true,
              },
            ],
          },
        ],
      },
    ],
  };
  const rendered = renderNavigation(nav);
  for (const html of Object.values(rendered)) {
    const dom = new JSDOM(html);
    const anchor = dom.window.document.querySelector('a[target="_blank"]');
    assert.equal(anchor.getAttribute('href'), 'https://example.org/?a=1&b=2');
    assert.equal(anchor.rel, 'noopener noreferrer');
    assert.ok(html.includes('a=1&amp;b=2'));
    dom.window.close();
  }
});

test('labels and attributes are escaped, never interpreted as HTML', () => {
  const nav = data();
  nav.items[0].label = 'R&D "quality" \'team\'';
  const html = renderNavigation(nav).desktop;
  assert.ok(html.includes('R&amp;D &quot;quality&quot; &#39;team&#39;'));
  assert.equal(escapeHtml('<script>"&\''), '&lt;script&gt;&quot;&amp;&#39;');
});

const invalid = [
  [
    'case-mismatched internal routes',
    (nav) => {
      nav.items[0].href = '/ABOUT/';
    },
    /does not exist/,
  ],
  [
    'blank labels',
    (nav) => {
      nav.items[0].label = ' ';
    },
    /nonblank label/,
  ],
  [
    'missing URLs',
    (nav) => {
      delete nav.items[0].href;
    },
    /destination URL/,
  ],
  [
    'duplicate IDs',
    (nav) => {
      nav.items[1].id = nav.items[0].id;
    },
    /duplicate identifier/,
  ],
  [
    'missing IDs',
    (nav) => {
      delete nav.items[0].id;
    },
    /stable identifier/,
  ],
  [
    'invalid types',
    (nav) => {
      nav.items[0].type = 'html';
    },
    /type must/,
  ],
  [
    'invalid styles',
    (nav) => {
      nav.items.at(-1).style = 'red';
    },
    /approved CTA style/,
  ],
  [
    'missing CTA styles',
    (nav) => {
      delete nav.items.at(-1).style;
    },
    /choose the gold/,
  ],
  [
    'empty dropdowns',
    (nav) => {
      nav.items[1].children = [];
    },
    /at least one child/,
  ],
  [
    'invisible children',
    (nav) => {
      nav.items[1].children.forEach((item) => {
        item.visible = false;
      });
    },
    /visible child/,
  ],
  [
    'children on links',
    (nav) => {
      nav.items[0].children = [{ ...nav.items[0], id: 'child' }];
    },
    /only dropdowns/,
  ],
  [
    'four levels',
    (nav) => {
      const leaf = nav.items[1].children[2].children[0];
      leaf.type = 'dropdown';
      leaf.children = [{ ...nav.items[0], id: 'deep' }];
    },
    /three navigation levels/,
  ],
  [
    'unknown internal route',
    (nav) => {
      nav.items[0].href = '/does-not-exist/';
    },
    /does not exist/,
  ],
  [
    'unknown fragment',
    (nav) => {
      nav.items[0].href = '/#does-not-exist';
    },
    /fragment/,
  ],
  [
    'javascript URLs',
    (nav) => {
      nav.items[0].href = 'javascript:alert(1)';
    },
    /site path/,
  ],
  [
    'encoded schemes',
    (nav) => {
      nav.items[0].href = 'java%73cript:alert(1)';
    },
    /site path/,
  ],
  [
    'data URLs',
    (nav) => {
      nav.items[0].href = 'data:text/html,test';
    },
    /site path/,
  ],
  [
    'protocol relative URLs',
    (nav) => {
      nav.items[0].href = '//example.org';
    },
    /site path/,
  ],
  [
    'backslash URLs',
    (nav) => {
      nav.items[0].href = '/\\example.org';
    },
    /unsafe characters/,
  ],
  [
    'path traversal',
    (nav) => {
      nav.items[0].href = '/about/../';
    },
    /unsafe or ambiguous/,
  ],
  [
    'encoded traversal',
    (nav) => {
      nav.items[0].href = '/%2e%2e/';
    },
    /unsafe or ambiguous/,
  ],
  [
    'encoded backslashes',
    (nav) => {
      nav.items[0].href = '/%5cexample.org';
    },
    /unsafe or ambiguous/,
  ],
  [
    'private templates',
    (nav) => {
      nav.items[0].href = '/_program-detail/';
    },
    /public route/,
  ],
  [
    'HTML injection',
    (nav) => {
      nav.items[0].label = '<img src=x onerror=alert(1)>';
    },
    /plain text/,
  ],
  [
    'attribute injection',
    (nav) => {
      nav.items[0].href = '/" onclick="alert(1)';
    },
    /unsafe characters/,
  ],
  [
    'external flag mismatch',
    (nav) => {
      nav.items[0].href = 'https://example.org';
    },
    /External link/,
  ],
  [
    'unknown fields',
    (nav) => {
      nav.items[0].onclick = 'alert(1)';
    },
    /unsupported field/,
  ],
  [
    'invalid booleans',
    (nav) => {
      nav.items[0].visible = 'false';
    },
    /true or false/,
  ],
  [
    'hidden unsafe links',
    (nav) => {
      nav.items[0].visible = false;
      nav.items[0].href = 'javascript:alert(1)';
    },
    /site path/,
  ],
  [
    'fully hidden navigation',
    (nav) => {
      nav.items.forEach((item) => {
        item.visible = false;
      });
    },
    /at least one item visible/,
  ],
];
for (const [name, mutate, error] of invalid)
  test(`rejects ${name} with an actionable error`, () => {
    const nav = data();
    mutate(nav);
    assert.throws(() => validateNavigation(nav), error);
  });

test('existing redirects, clean URLs without trailing slashes and fragments validate', () => {
  for (const href of [
    '/cfp',
    '/#recent-events',
    '/stem-fair/',
    '/conference/2026/speaker?slug=example',
  ]) {
    assert.doesNotThrow(() =>
      validateNavigation({ items: [{ id: 'link', label: 'Destination', type: 'link', href }] }),
    );
  }
});

test('every extracted ID is unique and the source has no presentation settings', () => {
  const items = flat(data().items);
  assert.equal(items.length, 43);
  assert.equal(new Set(items.map((item) => item.id)).size, 43);
  for (const item of items) assert.ok(!('class' in item) && !('mobileKey' in item));
});
