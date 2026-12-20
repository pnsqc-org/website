import assert from 'node:assert/strict';
import { mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, '.playwright-browsers');
const { chromium } = await import('playwright');
import { loadHomepage } from './homepage.mjs';
const expected = loadHomepage()
  .sections.filter((s) => s.visible)
  .map((s) => s.id);
const out = path.join(root, '.cache/homepage');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
try {
  for (const width of [1440, 390]) {
    for (const theme of ['dark', 'light']) {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        reducedMotion: 'reduce',
      });
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
      await page.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== 'https://homepage.test') return route.abort();
        const file = path.resolve(
          root,
          'dist',
          '.' + (url.pathname === '/' ? '/index.html' : url.pathname),
        );
        if (!file.startsWith(path.join(root, 'dist') + path.sep) || !existsSync(file))
          return route.abort();
        return route.fulfill({ path: file });
      });
      await page.goto('https://homepage.test/');
      await page.evaluate(() => document.fonts.ready);
      assert.deepEqual(
        await page
          .locator('[data-home-section]')
          .evaluateAll((nodes) => nodes.map((n) => n.dataset.homeSection)),
        expected,
      );
      assert.equal(await page.locator('h1').count(), 1);
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `Homepage overflow ${width} ${theme}`,
      );
      await page.screenshot({
        path: path.join(out, `${width}-${theme}.png`),
        fullPage: true,
        animations: 'disabled',
      });
      await page.close();
    }
  }
  console.log('Homepage order and layout passed in both themes.');
} finally {
  await browser.close();
}
