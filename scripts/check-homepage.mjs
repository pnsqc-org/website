import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, '.playwright-browsers');
const { chromium } = await import('playwright');
const baseline = process.argv.includes('--baseline');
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
      await page.clock.install({ time: new Date('2026-06-01T12:00:00Z') });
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
      await page.clock.pauseAt(new Date('2026-06-01T12:00:05Z'));
      const shot = await page.screenshot({ fullPage: true, animations: 'disabled' });
      const file = path.join(out, `${width}-${theme}.png`);
      if (baseline) writeFileSync(file, shot);
      else {
        writeFileSync(path.join(out, `${width}-${theme}-after.png`), shot);
        assert.ok(
          shot.equals(readFileSync(file)),
          `Homepage screenshot changed: ${width}/${theme}`,
        );
      }
      await page.close();
    }
  }
  if (baseline)
    writeFileSync(path.join(out, 'before.html'), readFileSync(path.join(root, 'dist/index.html')));
  console.log(
    baseline
      ? 'Homepage baseline captured (external requests blocked).'
      : 'Four homepage screenshots match exactly.',
  );
} finally {
  await browser.close();
}
