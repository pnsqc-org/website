import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { JSDOM } from 'jsdom';
import { preparePages } from './pages.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, '.playwright-browsers');
const { chromium } = await import('playwright');
const { default: AxeBuilder } = await import('@axe-core/playwright');
const baseline = process.argv.includes('--baseline');
const out = path.join(root, '.cache/pages');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const results = [];
try {
  for (const route of ['/volunteer/', '/about/donate/']) {
    const name = route.includes('volunteer') ? 'volunteer' : 'donate';
    const html = readFileSync(path.join(root, 'dist', route, 'index.html'), 'utf8');
    let currentHtml = html;
    if (baseline) writeFileSync(path.join(out, `${name}-before.html`), html);
    for (const width of [320, 375, 390, 768, 1024, 1440]) {
      for (const theme of ['light', 'dark']) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          reducedMotion: 'reduce',
        });
        const page = await context.newPage();
        await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
        await page.route('**/*', (request) => {
          const url = new URL(request.request().url());
          if (url.origin !== 'https://pages.test') return request.abort();
          if (url.pathname === route)
            return request.fulfill({ contentType: 'text/html', body: currentHtml });
          const file = path.resolve(root, 'dist', '.' + url.pathname);
          if (!file.startsWith(path.join(root, 'dist') + path.sep) || !existsSync(file))
            return request.abort();
          return request.fulfill({ path: file });
        });
        await page.goto(`https://pages.test${route}`);
        await page.evaluate(() => document.fonts.ready);
        assert(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          `${name} ${width} overflow`,
        );
        const audit = await new AxeBuilder({ page }).analyze();
        assert.deepEqual(
          audit.violations.map((v) => v.id),
          [],
          `${name} ${width} ${theme} axe`,
        );
        await page.screenshot({
          path: path.join(out, `${name}-${baseline ? 'before' : 'after'}-${width}-${theme}.png`),
          fullPage: true,
        });
        results.push({ name, width, theme, violations: audit.violations.length });
        if (!baseline) {
          const controls = page.locator('.cms-page a');
          for (let i = 0; i < (await controls.count()); i++) {
            const control = controls.nth(i);
            const box = await control.boundingBox();
            assert(box.height >= 44, 'standalone link touch target');
            await control.focus();
            assert(
              await control.evaluate((el) => el === document.activeElement),
              'link accepts keyboard focus',
            );
            assert(
              await control.evaluate((el) => {
                const s = getComputedStyle(el);
                return (
                  s.outlineStyle !== 'none' || s.boxShadow !== 'none' || s.borderStyle !== 'none'
                );
              }),
              'visible focus treatment',
            );
          }
          if (name === 'volunteer')
            for (const count of [0, 1, 3, 8]) {
              const id = () => ({ id: randomUUID(), visible: true });
              const p = {
                schemaVersion: 1,
                id: randomUUID(),
                title: 'Component checks',
                path: '/component-check/',
                status: 'published',
                seo: { title: 'Component checks - PNSQC', description: 'Test only' },
                blocks: [
                  {
                    ...id(),
                    type: 'card-grid',
                    heading: 'Cards',
                    introduction: 'A long introduction '.repeat(12),
                    layout: 'panels',
                    cards: Array.from({ length: count }, (_, i) => ({
                      ...id(),
                      title: `Card ${i} ` + 'LongHeading'.repeat(15),
                      description: 'Long description '.repeat(30),
                    })),
                  },
                  {
                    ...id(),
                    type: 'information-list',
                    heading: 'Information',
                    introduction: '',
                    presentation: 'columns',
                    entries: Array.from({ length: count }, (_, i) => ({
                      ...id(),
                      label: `Entry ${i}`,
                      description: 'Long information '.repeat(15),
                    })),
                  },
                  {
                    ...id(),
                    type: 'image-and-text',
                    heading: 'Image',
                    description: 'A formatted **description**.',
                    image: {
                      src: '/images/events/conference/2025/group_photo.jpg',
                      alt: 'Conference attendees',
                    },
                    placement: 'right',
                    buttons: [],
                  },
                ],
              };
              const generated = new JSDOM([...preparePages([p]).pages.values()][0]).window.document;
              const shell = new JSDOM(html).window.document;
              shell
                .querySelector('.cms-page')
                .replaceWith(shell.importNode(generated.querySelector('.cms-page'), true));
              currentHtml = shell.documentElement.outerHTML;
              await page.reload();
              assert(
                await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
                `variant ${count} overflow`,
              );
              assert.equal(await page.locator('.cms-page article').count(), count);
              assert(
                await page.locator('.cms-page article').evaluateAll((items) =>
                  items.every((a, i) =>
                    items.slice(i + 1).every((b) => {
                      const x = a.getBoundingClientRect(),
                        y = b.getBoundingClientRect();
                      return (
                        x.right <= y.left ||
                        y.right <= x.left ||
                        x.bottom <= y.top ||
                        y.bottom <= x.top
                      );
                    }),
                  ),
                ),
                `variant ${count} overlapping cards`,
              );
              const variantsAudit = await new AxeBuilder({ page }).include('.cms-page').analyze();
              assert.equal(variantsAudit.violations.length, 0, `variant ${count} axe`);
            }
          currentHtml = html;
        }
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
writeFileSync(
  path.join(out, `${baseline ? 'baseline' : 'results'}.json`),
  JSON.stringify(results, null, 2),
);
console.log(`${results.length} page/viewport/theme checks passed`);
