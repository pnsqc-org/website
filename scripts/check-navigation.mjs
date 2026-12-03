// Browser regression check. Run --baseline before changing the header, then run
// without arguments after rebuilding. Artifacts stay in the ignored .cache folder.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, '.playwright-browsers');
const { chromium } = await import('playwright');
const { default: AxeBuilder } = await import('@axe-core/playwright');
const baseline = process.argv.includes('--baseline');
const out = path.join(root, '.cache/navigation');
mkdirSync(out, { recursive: true });
const built = readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const header = built.match(/<header\b[\s\S]*?<\/header>/)[0];
if (baseline) {
  writeFileSync(path.join(out, 'header-before.html'), header);
  writeFileSync(
    path.join(out, 'site-before.css'),
    readFileSync(path.join(root, 'dist/css/site.css')),
  );
}
const browser = await chromium.launch({ headless: true });
const results = [];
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
      for (const state of ['closed', 'program', 'governance']) {
        if (device === 'desktop') {
          await page.mouse.move(width - 1, 899);
          if (state !== 'closed') {
            const label = state === 'program' ? '2026 Conference' : 'About';
            const parent = page.locator('[data-dropdown-root]').filter({
              has: page.locator(':scope > button, :scope > a').filter({ hasText: label }),
            });
            await parent.locator(':scope > button, :scope > a').hover();
            await parent
              .locator('[data-submenu-root]')
              .filter({ hasText: state === 'program' ? 'Program' : 'Governance' })
              .first()
              .hover();
          }
        } else {
          if (state === 'program') {
            await page.locator('#mobile-menu-btn').click();
            await page.locator('#mobile-conference-2026-toggle').click();
            await page.locator('#mobile-conference-2026-program-toggle').click();
          } else if (state === 'governance') {
            await page.locator('#mobile-conference-2026-toggle').click();
            await page.locator('#mobile-about-toggle').click();
            await page.locator('#mobile-governance-toggle').click();
          }
        }
        await page.waitForTimeout(350);
        const name = `${device}-${theme}-${state}`;
        const screenshot = await page.screenshot({ animations: 'disabled', fullPage: true });
        writeFileSync(path.join(out, `${name}-${baseline ? 'before' : 'after'}.png`), screenshot);
        if (!baseline) {
          const before = readFileSync(path.join(out, `${name}-before.png`));
          results.push({ name, identical: before.equals(screenshot) });
          const audit = await new AxeBuilder({ page }).include('#main-header').analyze();
          writeFileSync(path.join(out, `${name}-axe.json`), JSON.stringify(audit, null, 2));
          audits.push({
            name,
            violations: audit.violations.map((violation) => ({
              id: violation.id,
              targets: violation.nodes.map((node) => node.target),
            })),
          });
        }
      }
      if (!baseline) {
        assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
        if (device === 'desktop') {
          await page.mouse.move(width - 1, 899);
          const trigger = page.locator('[data-dropdown-root] > button').first();
          await trigger.focus();
          await page.keyboard.press('ArrowDown');
          assert.equal(await trigger.getAttribute('aria-expanded'), 'true');
          assert.equal(
            await page.evaluate(() => document.activeElement.textContent.trim()),
            'Register',
          );
          await page.keyboard.press('Escape');
          assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
          assert.equal(await trigger.evaluate((el) => el === document.activeElement), true);
        } else {
          await page.locator('#mobile-governance-toggle').focus();
          await page.keyboard.press('Escape');
          assert.equal(
            await page.locator('#mobile-governance-toggle').getAttribute('aria-expanded'),
            'false',
          );
        }
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
}
if (baseline) console.log('Captured 18 navigation baseline screenshots in .cache/navigation.');
else {
  writeFileSync(path.join(out, 'comparison.json'), JSON.stringify(results, null, 2));
  writeFileSync(path.join(out, 'open-menu-audits.json'), JSON.stringify(audits, null, 2));
  console.log(JSON.stringify(results, null, 2));
  assert.ok(
    results.every((result) => result.identical),
    'Review changed screenshots in .cache/navigation',
  );
  assert.ok(
    audits.every((audit) => audit.violations.length === 0),
    `Open-menu accessibility failures: ${JSON.stringify(audits.filter((audit) => audit.violations.length))}`,
  );
}
