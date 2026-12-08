import { preparePages } from '../../scripts/pages.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { test } from 'vitest';
import {
  loadNavigation as loadSource,
  renderNavigation as renderSource,
} from '../../scripts/navigation.mjs';
import { prepareHomepage } from '../../scripts/homepage.mjs';
const options = {
  renderedPages: preparePages(undefined, {
    renderedPages: prepareHomepage({ renderedPages: preparePages().renderedPages }).renderedPages,
  }).renderedPages,
};
const loadNavigation = () => loadSource(undefined, options);
const renderNavigation = (data) => renderSource(data, options);

const source = readFileSync(new URL('../../src/js/navigation.js', import.meta.url), 'utf8');
const header = readFileSync(new URL('../../src/_partials/header.html', import.meta.url), 'utf8');
function setup(data = loadNavigation()) {
  const rendered = renderNavigation(data);
  const dom = new JSDOM(
    header
      .replace('<!-- DESKTOP_NAVIGATION -->', () => rendered.desktop)
      .replace('<!-- MOBILE_NAVIGATION -->', () => rendered.mobile),
    {
      url: 'https://pnsqc.org/',
      runScripts: 'outside-only',
      pretendToBeVisual: true,
    },
  );
  const { window } = dom;
  // Also exercise the preserved viewport, scroll and theme code in the partial.
  window.eval(window.document.querySelector('script:not([src])').textContent);
  window.eval(source);
  return dom;
}
function key(window, el, value) {
  el.dispatchEvent(
    new window.KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }),
  );
}

test('new CMS dropdowns receive working desktop and mobile controls automatically', () => {
  const nav = loadNavigation();
  nav.items.push({
    id: 'added-dropdown',
    label: 'Added',
    type: 'dropdown',
    children: [{ id: 'added-link', label: 'Contact', type: 'link', href: '/about/contact/' }],
  });
  const dom = setup(nav);
  const { window } = dom;
  for (const view of ['desktop', 'mobile']) {
    const toggle = window.document.getElementById(`${view}-nav-added-dropdown-toggle`);
    toggle.click();
    assert.equal(toggle.getAttribute('aria-expanded'), 'true');
    assert.ok(
      window.document
        .getElementById(toggle.getAttribute('aria-controls'))
        .textContent.includes('Contact'),
    );
  }
  dom.window.close();
});

test('all mobile dropdowns share generic click/ARIA behavior; Escape returns focus', () => {
  const dom = setup();
  const { window } = dom;
  const doc = window.document;
  doc.getElementById('mobile-menu-btn').click();
  assert.equal(doc.getElementById('mobile-menu-btn').getAttribute('aria-expanded'), 'true');
  for (const toggle of doc.querySelectorAll('[data-nav-mobile-root] [data-nav-toggle]')) {
    toggle.click();
    const panel = doc.getElementById(toggle.getAttribute('aria-controls'));
    assert.equal(toggle.getAttribute('aria-expanded'), 'true');
    assert.equal(panel.classList.contains('hidden'), false);
    assert.equal(toggle.querySelector('svg').classList.contains('rotate-180'), true);
  }
  const governance = doc.getElementById('mobile-governance-toggle');
  const lastLink = doc.getElementById('mobile-governance-submenu').querySelector('a');
  lastLink.focus();
  key(window, lastLink, 'Escape');
  assert.equal(doc.activeElement, governance);
  assert.equal(governance.getAttribute('aria-expanded'), 'false');
  doc.getElementById('mobile-menu-btn').click();
  assert.equal(doc.getElementById('mobile-about-toggle').getAttribute('aria-expanded'), 'false');
  dom.window.close();
});

test('desktop pointer opening and keyboard navigation work through nested menus', () => {
  const dom = setup();
  const { window } = dom;
  const doc = window.document;
  const root = doc.querySelector('[data-dropdown-root]');
  const toggle = root.querySelector('[data-nav-toggle]');
  root.dispatchEvent(new window.MouseEvent('mouseenter'));
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  root.dispatchEvent(new window.MouseEvent('mouseleave'));
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  toggle.focus();
  key(window, toggle, 'ArrowDown');
  assert.equal(root.querySelector('a[href="/register/"]'), null); // CMS-hidden links cannot receive focus.
  assert.equal(doc.activeElement.textContent, 'Sponsors');
  key(window, doc.activeElement, 'ArrowDown');
  assert.equal(doc.activeElement.textContent, 'Program');
  const program = doc.activeElement;
  key(window, program, 'ArrowRight');
  assert.equal(doc.activeElement.textContent, 'Schedule');
  key(window, doc.activeElement, 'End');
  assert.equal(doc.activeElement.textContent, 'Track Descriptions');
  key(window, doc.activeElement, 'ArrowLeft');
  assert.equal(doc.activeElement, program);
  assert.equal(program.getAttribute('aria-expanded'), 'false');
  key(window, program, 'Escape');
  assert.equal(doc.activeElement, toggle);
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  dom.window.close();
});

test('linked dropdown keeps its destination and opens with Space; Tab is not trapped', () => {
  const dom = setup();
  const { window } = dom;
  const doc = window.document;
  const about = doc.getElementById('desktop-about-toggle');
  assert.equal(about.getAttribute('href'), '/about/');
  about.focus();
  key(window, about, ' ');
  assert.equal(doc.activeElement.textContent, 'Board & Organization');
  const event = new window.KeyboardEvent('keydown', {
    key: 'Tab',
    bubbles: true,
    cancelable: true,
  });
  doc.activeElement.dispatchEvent(event);
  assert.equal(event.defaultPrevented, false);
  key(window, doc.activeElement, 'Escape');
  assert.equal(doc.activeElement, about);
  dom.window.close();
});

test('theme controls, header shrinking and viewport fitting remain operational', () => {
  const dom = setup();
  const { window } = dom;
  const doc = window.document;
  const previous = doc.documentElement.getAttribute('data-theme');
  doc.getElementById('theme-toggle').click();
  assert.notEqual(doc.documentElement.getAttribute('data-theme'), previous);
  doc.getElementById('theme-toggle-mobile').click();
  assert.equal(doc.documentElement.getAttribute('data-theme'), previous);
  assert.equal(window.localStorage.getItem('theme'), previous);
  Object.defineProperty(window, 'scrollY', { value: 20 });
  window.dispatchEvent(new window.Event('scroll'));
  assert.equal(doc.getElementById('header-inner').style.height, '64px');
  assert.equal(doc.getElementById('header-logo').style.height, '58px');
  const menu = doc.querySelector('[data-submenu-menu]');
  menu.getBoundingClientRect = () => ({ left: 10, right: window.innerWidth + 100 });
  menu.parentElement.dispatchEvent(new window.MouseEvent('mouseenter'));
  assert.equal(menu.classList.contains('right-full'), true);
  dom.window.close();
});
