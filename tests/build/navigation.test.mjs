import { navigation as data, routes } from '../helpers/editorial.mjs';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';
import { test } from 'vitest';
import {
  escapeHtml,
  renderNavigation as renderNavigationSource,
  validateNavigation as validateNavigationSource,
} from '../../scripts/navigation.mjs';
const options = { renderedPages: { ...routes, '/': '<section id="demo"></section>' } };
const renderNavigation = (data) => renderNavigationSource(data, options);
const validateNavigation = (data) => validateNavigationSource(data, options);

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
test('both menus follow the full visible tree in configuration order', () => {
  const nav = data();
  nav.items.reverse();
  const visible = (items) =>
    items.filter((i) => i.visible !== false).flatMap((i) => [i, ...visible(i.children || [])]);
  for (const html of Object.values(renderNavigation(nav))) {
    const d = new JSDOM(html).window.document;
    assert.deepEqual(
      links(d.body).map((l) => [l.label, l.href]),
      visible(nav.items).map((i) => [i.label, i.href ?? null]),
    );
  }
});
test('both layouts use one tree, including three levels and intentional About/CTA differences', () => {
  const nav = data();
  const rendered = renderNavigation(nav);
  for (const view of ['desktop', 'mobile']) {
    const dom = new JSDOM(rendered[view]);
    const doc = dom.window.document;
    assert.equal(
      doc.querySelectorAll('[data-nav-toggle]').length,
      flat(nav.items).filter((i) => i.type === 'dropdown').length,
    );
    assert.equal(
      doc.querySelectorAll('a[href="/register/"]').length,
      flat(nav.items).filter((item) => item.href === '/register/' && item.visible !== false).length,
    );
    assert.ok(links(doc.body).some((link) => link.label === 'Financial Policy'));
    const about = doc.getElementById(`${view}-nav-about-toggle`);
    assert.equal(about.tagName, view === 'desktop' ? 'A' : 'BUTTON');
    const cta = [...doc.querySelectorAll('a')].find((el) => label(el) === 'Register Now');
    assert.ok(cta.classList.contains('header-cta-link'));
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
    nav.items.findIndex((item) => item.label === 'News'),
    1,
  );
  nav.items.unshift({ id: 'new', label: 'New link', type: 'link', href: '/about/' });
  const conference = nav.items.find((item) => item.label === 'Event');
  const moved = conference.children.pop();
  nav.items.find((item) => item.label === 'Participate').children.push(moved);
  const rendered = renderNavigation(nav);
  for (const view of ['desktop', 'mobile']) {
    const dom = new JSDOM(rendered[view]);
    const entries = links(dom.window.document.body);
    assert.equal(entries[0].label, 'New link');
    assert.equal(entries.at(-1).label, 'Start here');
    assert.ok(!entries.some((entry) => entry.label === 'News'));
    assert.equal(entries.filter((entry) => entry.label === 'Contribute').length, 1);
    dom.window.close();
  }
});

test('hiding a parent omits descendants in both layouts without changing the source tree', () => {
  const nav = data();
  nav.items[1].visible = false;
  const serialized = JSON.stringify(nav);
  const rendered = renderNavigation(nav);
  for (const html of Object.values(rendered)) {
    assert.ok(!html.includes('Event'));
    assert.ok(!html.includes('Track Descriptions'));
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

test('slashless generated destinations and fragments validate', () => {
  for (const href of ['/about', '/#demo'])
    assert.doesNotThrow(() =>
      validateNavigation({ items: [{ id: 'dest', type: 'link', label: 'Link', href }] }),
    );
});
test('hidden menus can be staged without a live destination', () => {
  const nav = data();
  nav.items.push({ id: 'pending', type: 'dropdown', label: 'Draft', visible: false, children: [] });
  assert.doesNotMatch(renderNavigation(nav).desktop, /Draft/);
});
test('every extracted ID is unique and the source has no presentation settings', () => {
  const items = flat(data().items);

  assert.equal(new Set(items.map((item) => item.id)).size, items.length);
  for (const item of items) assert.ok(!('class' in item) && !('mobileKey' in item));
});
