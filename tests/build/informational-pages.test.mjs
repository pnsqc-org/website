import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { loadPages, preparePages } from '../../scripts/pages.mjs';
import { loadConference, renderConferenceReferences } from '../../scripts/conference.mjs';
const records = loadPages();
const output = preparePages(records).pages;
const fixtures = {
  '/about/': 'about',
  '/about/contact/': 'contact',
  '/become-a-sponsor/': 'sponsor',
  '/conference/2026/author-resources/': 'author-resources',
  '/cfp/': 'cfp',
  '/conference/2026/poster/': 'poster',
  '/innovation-day/': 'innovation',
  '/innovation-day/sponsors/': 'innovation-sponsors',
  '/innovation-day/donations/': 'innovation-donations',
};
for (const record of records.filter(
  (page) => fixtures[page.path] || page.path.startsWith('/about/governance/'),
)) {
  test(`${record.path} preserves built SEO and canonical URL`, () => {
    const name = fixtures[record.path] || record.path.split('/').at(-2);
    const source = renderConferenceReferences(
      readFileSync(
        new URL(`../fixtures/pages/informational/${name}.html`, import.meta.url),
        'utf8',
      ),
      loadConference(),
    );
    const values = Object.fromEntries(
      [...source.matchAll(/^\s*(title|description|og_image|og_image_alt):\s*(.+)$/gm)].map(
        (match) => [match[1], match[2].trim()],
      ),
    );
    const dom = new JSDOM(readFileSync(`dist${record.path}index.html`, 'utf8'));
    try {
      assert.equal(dom.window.document.title, values.title);
      assert.equal(
        dom.window.document.querySelector('meta[name=description]').content,
        values.description,
      );
      assert.equal(
        dom.window.document.querySelector('link[rel=canonical]').href,
        `https://pnsqc.org${record.path}`,
      );
      if (values.og_image)
        assert.equal(
          dom.window.document.querySelector('meta[property="og:image"]').content,
          new URL(values.og_image, 'https://pnsqc.org').href,
        );
      if (values.og_image_alt)
        assert.equal(
          dom.window.document.querySelector('meta[property="og:image:alt"]').content,
          values.og_image_alt,
        );
    } finally {
      dom.window.close();
    }
  });
}
for (const record of records.filter((page) => fixtures[page.path])) {
  test(`${record.path} preserves content, links, images and bookmarks`, () => {
    const source = readFileSync(
      new URL(`../fixtures/pages/informational/${fixtures[record.path]}.html`, import.meta.url),
      'utf8',
    );
    const before = new JSDOM(renderConferenceReferences(source, loadConference()));
    const after = new JSDOM(output.get(record.path.slice(1) + 'index.html'));
    try {
      if (fixtures[record.path] === 'author-resources')
        before.window.document.querySelector('tbody tr:last-child td:last-child').textContent =
          'October 12-14, 2026';
      const normalized = (node) => {
        const copy = node.cloneNode(true);
        copy
          .querySelectorAll(
            'p,li,h1,h2,h3,h4,h5,h6,td,th,div,section,article,dt,dd,address,br,a,span,figcaption',
          )
          .forEach((el) => el.after(' '));
        return copy.textContent.replace(/\s+/g, ' ').trim();
      };
      const original = before.window.document.body;
      const rendered = after.window.document.body;
      assert.equal(normalized(rendered), normalized(original));
      const links = (root) =>
        [...root.querySelectorAll('a')].map((el) => [el.getAttribute('href'), el.target, el.rel]);
      assert.deepEqual(links(rendered), links(original));
      const images = (root) =>
        [...root.querySelectorAll('img')].map((el) => [el.getAttribute('src'), el.alt]);
      assert.deepEqual(images(rendered), images(original));
      const headings = (root) =>
        [...root.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((el) => [el.tagName, normalized(el)]);
      assert.deepEqual(headings(rendered), headings(original));
      for (const element of original.querySelectorAll('[id]'))
        assert(after.window.document.getElementById(element.id), `Missing bookmark ${element.id}`);
    } finally {
      before.window.close();
      after.window.close();
    }
  });
}
const normalize = (element) => {
  const copy = element.cloneNode(true);
  copy.querySelectorAll('p,li,h1,h2,h3,h4,h5,h6,td,th,div').forEach((el) => el.after(' '));
  return copy.textContent.replace(/\s+/g, ' ').trim();
};
for (const record of records.filter((page) => page.path.startsWith('/about/governance/'))) {
  test(`${record.path} retains exact policy text and semantics`, () => {
    const slug = record.path.split('/').at(-2);
    const before = new JSDOM(
      readFileSync(
        new URL(`../fixtures/pages/informational/${slug}.html`, import.meta.url),
        'utf8',
      ),
    );
    const after = new JSDOM(output.get(record.path.slice(1) + 'index.html'));
    try {
      const original =
        before.window.document.querySelector('article.page-content') ||
        before.window.document.querySelector('.page-shell--narrow');
      const rendered =
        after.window.document.querySelector('article.page-content') ||
        after.window.document.querySelector('.page-shell--narrow');
      assert.equal(normalize(rendered), normalize(original));
      const signatures = (root) =>
        [...root.querySelectorAll('h1,h2,h3,h4,h5,h6,a,img,ol,ul')].map((el) => ({
          tag: el.tagName,
          text: el.tagName === 'IMG' ? null : normalize(el),
          href: el.getAttribute('href'),
          src: el.getAttribute('src'),
          alt: el.getAttribute('alt'),
          start: el.getAttribute('start'),
          target: el.getAttribute('target'),
        }));
      assert.deepEqual(signatures(rendered), signatures(original));
      assert.equal(
        normalize(after.window.document.querySelector('[aria-label=Breadcrumb]')),
        normalize(before.window.document.querySelector('[aria-label=Breadcrumb]')),
      );
    } finally {
      before.window.close();
      after.window.close();
    }
  });
}
