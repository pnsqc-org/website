import fs from 'node:fs';
import path from 'node:path';
import { loadPages } from '../scripts/pages.mjs';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright-browsers');
const { chromium } = await import('playwright');
const { default: AxeBuilder } = await import('@axe-core/playwright');
const browser = await chromium.launch();
const results = [];
const selectedRoutes = process.argv.slice(2);
fs.mkdirSync('.cache/informational-migration', { recursive: true });
try {
  for (const record of loadPages().filter(
    (page) =>
      page.status === 'published' && (!selectedRoutes.length || selectedRoutes.includes(page.path)),
  ))
    for (const width of [320, 375, 390, 768, 1024, 1440])
      for (const theme of ['light', 'dark']) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          reducedMotion: 'reduce',
        });
        const page = await context.newPage();
        await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
        await page.route('**/*', (request) => {
          const url = new URL(request.request().url());
          if (url.origin !== 'https://preview.test') return request.abort();
          const file = path.resolve(
            'dist',
            '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''),
          );
          if (!file.startsWith(path.resolve('dist') + path.sep) || !fs.existsSync(file))
            return request.abort();
          return request.fulfill({ path: file });
        });
        await page.goto('https://preview.test' + record.path);
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        );
        const controls = await page
          .locator('.cms-page a, .cms-table-scroll')
          .evaluateAll((elements) =>
            elements.map((element) => {
              element.focus();
              const style = getComputedStyle(element),
                rect = element.getBoundingClientRect();
              const inline = style.display === 'inline';
              return {
                label: element.textContent.trim().slice(0, 80),
                focused: document.activeElement === element,
                small: !inline && rect.height < 44,
                focusVisible:
                  style.outlineStyle !== 'none' ||
                  style.boxShadow !== 'none' ||
                  style.borderStyle !== 'none',
              };
            }),
          );
        await page.evaluate(() => {
          document.activeElement?.blur();
          window.scrollTo(0, 0);
        });
        const result = {
          route: record.path,
          width,
          theme,
          overflow,
          controlFailures: controls.filter((c) => !c.focused || c.small || !c.focusVisible),
        };
        if ([390, 1440].includes(width)) {
          result.screenshot =
            record.path.slice(1, -1).replaceAll('/', '--') + `-after-${width}-${theme}.png`;
          await page.screenshot({
            path: '.cache/informational-migration/' + result.screenshot,
            fullPage: true,
          });
          const audit = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
            .analyze();
          result.violations = audit.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
          }));
        }
        results.push(result);
        await context.close();
      }
} finally {
  await browser.close();
  fs.writeFileSync(
    `.cache/informational-migration/${selectedRoutes.length ? 'targeted' : 'after'}-checks.json`,
    JSON.stringify(results, null, 2),
  );
}
const failures = results.filter(
  (r) => r.overflow || r.violations?.length || r.controlFailures.length,
);
console.log(JSON.stringify({ checks: results.length, failures }, null, 2));
if (failures.length) process.exitCode = 1;
