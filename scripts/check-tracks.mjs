import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sampleTrack } from '../tests/helpers/track-blocks.mjs';
import { JSDOM } from 'jsdom';
import { renderTracks } from './tracks.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, '.playwright-browsers');
const { chromium } = await import('playwright');
const { default: AxeBuilder } = await import('@axe-core/playwright');
const baseline = process.argv.includes('--baseline');
const out = path.join(root, '.cache/tracks');
mkdirSync(out, { recursive: true });
const html = readFileSync(
  path.join(
    root,
    baseline ? '.cache/tracks/before.html' : 'dist/conference/2026/tracks/index.html',
  ),
  'utf8',
);
const browser = await chromium.launch();
const results = [];
const variants = (count) => {
  const tracks = Array.from({ length: count }, () => sampleTrack());
  if (count) {
    tracks[0].name = 'Long track name '.repeat(8) + 'Quality'.repeat(15);
    tracks[0].topics = ['Long topic '.repeat(12), 'Automation'.repeat(25)];
  }
  const generated = renderTracks(tracks, 2026, { references: [] });
  const d = new JSDOM(html).window.document;
  d.querySelector('[data-track-grid],[data-tracks-empty]').outerHTML = generated.cards;
  d.querySelectorAll('template[id^="details-modal-template-"]').forEach((el) => el.remove());
  d.body.insertAdjacentHTML('beforeend', generated.details);
  return d.documentElement.outerHTML;
};
try {
  for (const width of [320, 375, 390, 768, 1024, 1440])
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      let current = html;
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
      await page.route('**/*', (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== 'https://tracks.test') return route.abort();
        if (url.pathname === '/conference/2026/tracks/')
          return route.fulfill({ contentType: 'text/html', body: current });
        const file = path.resolve(root, 'dist', '.' + url.pathname);
        if (!file.startsWith(path.join(root, 'dist') + path.sep) || !existsSync(file))
          return route.abort();
        return route.fulfill({ path: file });
      });
      await page.goto('https://tracks.test/conference/2026/tracks/');
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: path.join(out, `${width}-${theme}-${baseline ? 'before' : 'after'}.png`),
        fullPage: true,
        animations: 'disabled',
      });
      const geometry = await page
        .locator('[data-track-id]')
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
      assert.equal(
        new Set(geometry.map((r) => Math.round(r.x))).size,
        Math.min(geometry.length, width >= 768 ? 2 : 1),
      );
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
      );
      if (!baseline) {
        const audit = await new AxeBuilder({ page }).analyze();
        assert.deepEqual(audit.violations, [], `${width}/${theme} page accessibility`);
      }
      const buttons = page.locator('[data-details-modal-open]');
      for (let i = 0; i < (await buttons.count()); i++) {
        const button = buttons.nth(i);
        await button.focus();
        await page.keyboard.press('Enter');
        const modal = page.locator('[data-details-modal]');
        assert.ok(await modal.isVisible());
        assert.ok(
          await modal
            .locator('[data-details-modal-body]')
            .evaluate((el) => Boolean(el.innerText.trim() || el.querySelector('img'))),
        );
        if (!baseline) {
          const audit = await new AxeBuilder({ page }).include('[data-details-modal]').analyze();
          assert.deepEqual(audit.violations, [], `${width}/${theme} expanded track ${i}`);
          await page.keyboard.press('Tab');
          const body = modal.locator('[data-details-modal-body]');
          assert.ok(
            await body.evaluate((el) => el === document.activeElement),
            'Expanded description must be keyboard focusable',
          );
          if (await body.evaluate((el) => el.scrollHeight > el.clientHeight)) {
            await page.keyboard.press('End');
            await page.waitForFunction(
              () => document.querySelector('[data-details-modal-body]').scrollTop > 0,
            );
            await body.evaluate((el) => {
              el.scrollTop = 0;
            });
          }
        }
        if (width === 390 || width === 1440)
          await modal.screenshot({
            path: path.join(
              out,
              `${width}-${theme}-track-${i + 1}-${baseline ? 'before' : 'after'}.png`,
            ),
          });
        await page.keyboard.press('Escape');
        assert.equal(await modal.isVisible(), false);
        assert.ok(await button.evaluate((el) => el === document.activeElement));
      }
      if (!baseline)
        for (const count of [0, 1, 3, 5, 6]) {
          current = variants(count);
          await page.reload();
          assert.equal(await page.locator('[data-track-id]').count(), count);
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
            false,
            `${count} tracks overflow at ${width}/${theme}`,
          );
          if (count === 1) {
            const trigger = page.locator('[data-details-modal-open]');
            await trigger.click();
            const modal = page.locator('[data-details-modal]');
            const body = modal.locator('[data-details-modal-body]');
            assert.ok(await body.evaluate((el) => el.scrollWidth <= el.clientWidth));
            assert.ok(
              await page.evaluate(() => {
                const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
                return ids.length === new Set(ids).size;
              }),
            );
            const table = body.locator('.cms-table-scroll');
            await table.focus();
            assert.ok(await table.evaluate((el) => el === document.activeElement));
            if (await table.evaluate((el) => el.scrollWidth > el.clientWidth)) {
              await page.keyboard.press('ArrowRight');
              await page.waitForFunction(
                () => document.querySelector('.cms-table-scroll').scrollLeft > 0,
                null,
                { timeout: 3000 },
              );
            }
            await page.keyboard.press('Tab');
            assert.ok(
              await modal
                .locator('[data-details-modal-close]')
                .evaluate((el) => el === document.activeElement),
            );
            await page.keyboard.press('Shift+Tab');
            assert.ok(await table.evaluate((el) => el === document.activeElement));
            const audit = await new AxeBuilder({ page }).include('[data-details-modal]').analyze();
            assert.deepEqual(
              audit.violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]),
              [],
              width + '/' + theme + ' shared blocks',
            );
            await page.keyboard.press('Escape');
            assert.ok(await trigger.evaluate((el) => el === document.activeElement));
          }
          if (count) {
            const boxes = await page.locator('[data-track-id]').evaluateAll((els) =>
              els.map((el) => {
                const r = el.getBoundingClientRect();
                return { x: r.x, y: r.y, right: r.right, bottom: r.bottom };
              }),
            );
            for (let i = 0; i < boxes.length; i++)
              for (let j = i + 1; j < boxes.length; j++)
                assert.ok(
                  boxes[i].right <= boxes[j].x ||
                    boxes[j].right <= boxes[i].x ||
                    boxes[i].bottom <= boxes[j].y ||
                    boxes[j].bottom <= boxes[i].y,
                  'Cards must not overlap',
                );
          } else assert.ok(await page.locator('[data-tracks-empty]').isVisible());
        }
      results.push({ width, theme, geometry });
      await context.close();
    }
  writeFileSync(
    path.join(out, baseline ? 'before.json' : 'after.json'),
    JSON.stringify(results, null, 2) + '\n',
  );
  console.log(
    `${baseline ? 'Captured baseline' : 'Verified tracks'}: six widths, both themes, all expanded descriptions${baseline ? '' : ', 0/1/3/5/6 tracks and long content'}.`,
  );
} finally {
  await browser.close();
}
