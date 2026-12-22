// Capture the original before extraction with --baseline. The requested layout
// changes intentionally differ; compare content and assert the new geometry.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { loadFooter, renderFooter } from './footer.mjs';
import { preparePages, pageRouteStubs } from './pages.mjs';
import { footer as sampleFooter } from '../tests/helpers/editorial.mjs';
import { prepareHomepage } from './homepage.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, '.playwright-browsers');
const { chromium } = await import('playwright');
const { default: AxeBuilder } = await import('@axe-core/playwright');
const baseline = process.argv.includes('--baseline');
const out = path.join(root, '.cache/footer');
mkdirSync(out, { recursive: true });
if (baseline && existsSync(path.join(out, 'before.html')))
  throw new Error(
    'The original footer baseline already exists; do not overwrite it with the extracted footer.',
  );
const browser = await chromium.launch();
const metrics = [];
const home = prepareHomepage({ renderedPages: pageRouteStubs() });
const { renderedPages } = preparePages(undefined, { renderedPages: home.renderedPages });
const config = loadFooter();
const render = (data) => renderFooter(data, home.conference, { renderedPages });
if (!baseline) {
  const normalize = (html) => html.replace(/\s+/g, ' ').trim();
  const expected = normalize(render(loadFooter()));
  const pages = readdirSync(path.join(root, 'dist'), { recursive: true }).filter((file) =>
    file.endsWith('.html'),
  );
  for (const file of pages)
    assert.ok(
      normalize(readFileSync(path.join(root, 'dist', file), 'utf8')).includes(expected),
      `Shared footer missing from ${file}`,
    );
  console.log(`Identical shared footer verified in ${pages.length} built pages.`);
}
try {
  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    for (const theme of ['dark', 'light']) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
      await page.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== 'https://footer.test') return route.abort();
        const file = path.resolve(
          root,
          'dist',
          '.' + (url.pathname === '/' ? '/index.html' : url.pathname),
        );
        if (!file.startsWith(path.join(root, 'dist') + path.sep) || !existsSync(file))
          return route.abort();
        return route.fulfill({ path: file });
      });
      await page.goto('https://footer.test/');
      const footer = page.locator('body > footer');
      await footer.scrollIntoViewIfNeeded();
      await page.evaluate(() => document.fonts.ready);
      await footer.screenshot({
        path: path.join(out, `${width}-${theme}-${baseline ? 'before' : 'after'}.png`),
        animations: 'disabled',
        style: 'body > header { visibility: hidden !important; }',
      });
      const result = await footer.evaluate((element) => {
        const rect = (el) => {
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, bottom: r.bottom };
        };
        const grid = element.querySelector('[data-footer-columns]');
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          columns: grid ? [...grid.children].map(rect) : [],
          grid: grid ? rect(grid) : null,
          sections: [...element.querySelectorAll('[data-footer-section]')].map(rect),
          links: [...element.querySelectorAll('a')].map((a) => ({
            label:
              a.textContent.trim().replace(/\s+/g, ' ') ||
              a.getAttribute('aria-label') ||
              a.querySelector('img')?.alt,
            href: a.getAttribute('href'),
          })),
        };
      });
      if (!baseline) {
        const accessibility = await new AxeBuilder({ page }).include('footer').analyze();
        assert.deepEqual(accessibility.violations, [], `Footer accessibility at ${width}/${theme}`);
        assert.equal(result.overflow, false, `Overflow at ${width}/${theme}`);
        const columns = ['identity', 'conference', 'involved', 'about'].filter(
          (key) => config[key]?.visible,
        );
        assert.equal(result.columns.length, columns.length);
        const rows = new Set(result.columns.map((r) => Math.round(r.y)));
        assert.equal(
          rows.size,
          width >= 1024 ? Math.min(1, columns.length) : Math.ceil(columns.length / 2),
        );
        assert.equal(
          result.sections.length,
          ['social', 'newsletter', 'copyright'].filter((k) => config[k]?.visible).length,
        );
        let bottom = result.grid.bottom;
        for (const section of result.sections) {
          assert.ok(section.y >= bottom - 1);
          if (columns.length) assert.ok(Math.abs(section.width - result.grid.width) < 2);
          bottom = section.bottom;
        }
        assert.deepEqual(
          await footer
            .locator('[data-footer-column]')
            .evaluateAll((els) => els.map((el) => el.dataset.footerColumn)),
          columns,
        );
        if (config.newsletter?.visible) {
          const input = await footer.locator('input').boundingBox();
          const button = await footer.locator('button').boundingBox();
          assert.ok(input.height >= 44 && button.height >= 44);
          assert.ok(
            width < 640 ? button.y >= input.y + input.height : button.x >= input.x + input.width,
          );
        }
        const focusable = footer.locator('a, input, button');
        if (await focusable.count()) await focusable.first().focus();
        for (let i = 0; i < (await focusable.count()); i++) {
          assert.ok(
            await focusable.nth(i).evaluate((el) => el === document.activeElement),
            `Keyboard order ${i} at ${width}/${theme}`,
          );
          if (i + 1 < (await focusable.count())) await page.keyboard.press('Tab');
        }
        const targets = await footer
          .locator(
            '[data-footer-column]:not([data-footer-column="identity"]) a, [data-footer-section="social"] a',
          )
          .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
        assert.ok(targets.every((height) => height >= 44));
        // Exercise actual rendering for hidden columns and unusually long editorial text.
        for (const count of [4, 3, 2, 1, 0]) {
          const data = sampleFooter();
          data.conference.links[0].destination = 'custom';
          data.conference.links[0].url = '/';
          ['identity', 'conference', 'involved', 'about'].forEach((key, i) => {
            data[key].visible = i < count;
          });
          data.identity.mission = 'Long community mission '.repeat(30) + 'Quality'.repeat(35);
          data.conference.headingSuffix = 'Conference'.repeat(18);
          data.conference.links[0].label = 'Long link label '.repeat(20) + 'Quality'.repeat(30);
          data.newsletter.heading = 'Newsletter'.repeat(30);
          data.newsletter.description = 'Updates '.repeat(40);
          data.newsletter.buttonLabel = 'Subscribe'.repeat(16);
          await footer.evaluate((el, html) => {
            el.outerHTML = html;
          }, render(data));
          const stress = await footer.evaluate((el) => {
            const grid = el.querySelector('[data-footer-columns]');
            const columns = [...grid.children].map((child) => child.getBoundingClientRect());
            const all = [...el.querySelectorAll('*')].filter((child) => child.tagName !== 'SCRIPT');
            return {
              overflow:
                document.documentElement.scrollWidth > innerWidth ||
                all.some(
                  (child) => child.clientWidth > 0 && child.scrollWidth > child.clientWidth + 1,
                ),
              count: columns.length,
              tracks: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
              order: columns.every(
                (r, i) => !i || r.y > columns[i - 1].y || r.x >= columns[i - 1].right - 1,
              ),
            };
          });
          assert.equal(
            stress.overflow,
            false,
            `Long content overflow with ${count} columns at ${width}/${theme}`,
          );
          assert.equal(stress.count, count);
          assert.ok(stress.order);
          if (count) assert.equal(stress.tracks, width >= 1024 ? count : Math.min(count, 2));
        }
      }
      metrics.push({ width, theme, ...result });
      await context.close();
    }
  }
  writeFileSync(
    path.join(out, baseline ? 'before.json' : 'after.json'),
    JSON.stringify(metrics, null, 2),
  );
  if (baseline)
    writeFileSync(path.join(out, 'before.html'), readFileSync(path.join(root, 'dist/index.html')));
  console.log(
    `${baseline ? 'Captured baseline' : 'Verified footer layout'} at six widths in both themes.`,
  );
} finally {
  await browser.close();
}
