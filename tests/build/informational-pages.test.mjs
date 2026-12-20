import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { loadPages, preparePages } from '../../scripts/pages.mjs';
import { payments } from '../../scripts/page-blocks.mjs';
import { resolvePageReferences } from '../../scripts/page-references.mjs';
const config = JSON.parse(readFileSync('site.config.json', 'utf8'));
const records = loadPages();
const output = preparePages(records).pages;
for (const record of records) {
  test(record.path + ' publishes current CMS content and metadata only when enabled', () => {
    const filename = record.path.slice(1) + 'index.html';
    if (record.status === 'unpublished') {
      assert.equal(output.has(filename), false);
      assert.equal(existsSync('dist/' + filename), false);
      return;
    }
    const page = resolvePageReferences(record);
    const dom = new JSDOM(readFileSync('dist/' + filename, 'utf8'));
    try {
      const d = dom.window.document;
      const normalize = (s) => s.replace(/\s+/g, ' ').trim();
      assert.equal(normalize(d.querySelector('main h1').textContent), normalize(page.title));
      assert.equal(d.title, page.seo.title);
      assert.equal(d.querySelector('meta[name=description]').content, page.seo.description);
      assert.equal(
        d.querySelector('link[rel=canonical]').href,
        new URL(page.path, config.baseUrl).href,
      );
      if (page.seo.image) {
        assert.equal(
          d.querySelector('meta[property="og:image"]').content,
          new URL(page.seo.image, config.baseUrl).href,
        );
        assert.equal(d.querySelector('meta[property="og:image:alt"]').content, page.seo.imageAlt);
      }
      const headings = page.blocks.filter((b) => b.visible && b.heading);
      const ids = headings.map((b) => b.anchor || 'heading-' + b.id);
      assert.deepEqual(
        [...d.querySelectorAll('main [id]')]
          .filter((el) => ids.includes(el.id))
          .map((el) => normalize(el.textContent)),
        headings.map((b) => normalize(b.heading)),
      );
      const destinations = page.blocks
        .filter((b) => b.visible && b.type === 'payment-links')
        .flatMap((b) => payments[b.paymentGroup].map((p) => p.url));
      assert.deepEqual(
        [
          ...d.querySelectorAll(
            'main a[href*="buy.stripe.com"], main a[href*="checkout.stripe.com"]',
          ),
        ].map((a) => a.getAttribute('href')),
        destinations,
      );
      for (const anchor of d.querySelectorAll('main a[target="_blank"]'))
        assert.ok(anchor.relList.contains('noopener'));
    } finally {
      dom.window.close();
    }
  });
}
