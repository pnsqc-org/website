import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, '.playwright-browsers');
const { chromium } = await import('playwright');
const { default: AxeBuilder } = await import('@axe-core/playwright');

const out = path.join(root, '.cache/navigation');
mkdirSync(out, { recursive: true });
const built = readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const header = built.match(/<header\b[\s\S]*?<\/header>/)[0];
const browser = await chromium.launch({ headless: true });

const audits = [];
try {
  for (const [device, width] of [
    ['desktop', 1440],
    ['tablet', 768],
    ['mobile', 390],
  ]) {
    for (const theme of ['dark', 'light']) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      await page.route('https://navigation.test/**', async (route) => {
        const url = new URL(route.request().url());
        if (url.pathname === '/') {
          return route.fulfill({
            contentType: 'text/html',
            body: `<!doctype html><html lang="en" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Navigation regression</title><link rel="stylesheet" href="/css/site.css"></head><body class="bg-pnsqc-navy text-white">${header}<main style="padding-top: 150px"><h1>Navigation regression</h1></main></body></html>`,
          });
        }
        const target = path.resolve(root, 'dist', '.' + url.pathname);
        if (!target.startsWith(path.join(root, 'dist') + path.sep) || !existsSync(target))
          return route.abort();
        const ext = path.extname(target);
        return route.fulfill({
          body: readFileSync(target),
          contentType:
            {
              '.css': 'text/css',
              '.js': 'text/javascript',
              '.jpg': 'image/jpeg',
              '.png': 'image/png',
            }[ext] || 'application/octet-stream',
        });
      });
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
      await page.goto('https://navigation.test/');
      await page.evaluate(() => document.fonts.ready);
      const desktop = device === 'desktop';
      const trigger = page
        .locator(desktop ? '[data-dropdown-root] > [data-nav-toggle]' : '#mobile-menu-btn')
        .first();
      const capture = async (state) => {
        const name = `${device}-${theme}-${state}`;
        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          name + ' overflow',
        );
        await page.screenshot({ path: path.join(out, name + '.png'), animations: 'disabled' });
        const audit = await new AxeBuilder({ page }).include('#main-header').analyze();
        writeFileSync(path.join(out, `${name}-axe.json`), JSON.stringify(audit, null, 2));
        audits.push({
          name,
          violations: audit.violations.map((violation) => ({
            id: violation.id,
            targets: violation.nodes.map((node) => node.target),
          })),
        });
      };
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
      await capture('closed');
      if (await trigger.count()) {
        await trigger.focus();
        await page.keyboard.press(desktop ? 'ArrowDown' : 'Enter');
        assert.equal(await trigger.getAttribute('aria-expanded'), 'true');
        const menu = page.locator('#' + (await trigger.getAttribute('aria-controls')));
        if (desktop) assert.ok(await menu.evaluate((el) => el.contains(document.activeElement)));
        await capture('open');
        const child = menu.locator('[data-nav-toggle]:visible').first();
        if (await child.count()) {
          await child.focus();
          await page.keyboard.press(desktop ? 'ArrowRight' : 'Space');
          assert.equal(await child.getAttribute('aria-expanded'), 'true');
          await capture('nested');
          await page.keyboard.press('Escape');
          assert.equal(await child.getAttribute('aria-expanded'), 'false');
        }
        await trigger.focus();
        await page.keyboard.press('Escape');
        assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
        assert.ok(await trigger.evaluate((el) => document.activeElement === el));
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
}
writeFileSync(path.join(out, 'open-menu-audits.json'), JSON.stringify(audits, null, 2));
assert.deepEqual(
  audits.filter((a) => a.violations.length),
  [],
);
console.log('Navigation layout, keyboard and axe checks passed.');
