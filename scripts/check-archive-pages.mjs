import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.resolve('.playwright-browsers');
const { chromium } = await import('playwright');
const browser = await chromium.launch();
const base = 'http://localhost/archive/2026/';
const program = JSON.parse(fs.readFileSync('dist/data/archive/2026/program.json', 'utf8'));
const sessions = program.schedule.flatMap((day) => day.sessions);
const items = sessions.flatMap((s) => s.items);
const redirects = fs.readFileSync('dist/_redirects', 'utf8');
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 800 } });
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(e.message));
  let mode = 'normal';
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') {
      if (url.hostname !== 'www.googletagmanager.com') errors.push(url.hostname);
      return route.abort();
    }
    let file = url.pathname;
    if (file.startsWith('/data/')) {
      assert.equal(file, '/data/archive/2026/program.json');
      if (mode === 'missing') return route.fulfill({ status: 404 });
      if (mode === 'empty')
        return route.fulfill({ json: { schedule: [], speakers: [], presentations: [] } });
    }
    if (/^\/archive\/2026\/(presentation|speaker)$/.test(file)) {
      assert(redirects.includes(file.replace('2026', ':year') + ' /_program-detail/ 200'));
      file = '/_program-detail/';
    }
    const target = path.resolve('dist', '.' + file + (file.endsWith('/') ? 'index.html' : ''));
    if (!target.startsWith(path.resolve('dist') + path.sep) || !fs.existsSync(target)) {
      errors.push(file);
      return route.fulfill({ status: 404 });
    }
    return route.fulfill({ path: target });
  });
  const open = async (slug) => {
    await page.goto(base + slug);
    await page.waitForLoadState('networkidle');
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      slug + ' overflow',
    );
    assert.equal(await page.locator('[href*="/register"],[data-countdown]').count(), 0);
  };
  for (const [layout, width] of [
    ['desktop', 1440],
    ['mobile', 375],
  ]) {
    await page.setViewportSize({ width, height: 880 });
    await open('workshops/');
    if (layout === 'mobile') await page.locator('#mobile-menu-btn').click();
    const toggle = page.locator('#' + layout + '-archive-toggle');
    await toggle.focus();
    await page.keyboard.press(layout === 'desktop' ? 'ArrowDown' : 'Enter');
    const years = page
      .locator('#' + layout + '-archive-submenu [data-nav-toggle]')
      .filter({ hasText: /Speakers by Year/i });
    await years.focus();
    await page.keyboard.press('Enter');
    const submenu = page.locator('#' + (await years.getAttribute('aria-controls')));
    await submenu.locator('a[href="/archive/2025/paper-presenters/"]').waitFor();
    await submenu.locator('a[href="/archive/2026/"]').click();
    await page.waitForURL(base);
    for (const route of ['at-a-glance', 'keynotes', 'workshops', 'paper-presenters'])
      await page.locator('.cms-page a[href="/archive/2026/' + route + '/"]').waitFor();
    console.log(layout, 'archive menu and landing links verified');
  }
  await open('at-a-glance/');
  const rows = page.locator('[data-archive-items]');
  assert.deepEqual(
    (
      await rows.evaluateAll((nodes) => nodes.flatMap((n) => n.dataset.archiveItems.split(' ')))
    ).sort(),
    items.map((i) => String(i.id)).sort(),
  );
  assert.equal(await page.locator('[id^="session-"]').count(), sessions.length);
  await page.locator('[data-timezone-option="event"]').click();
  await page.locator('[data-archive-items] [data-details-modal-open]').first().click();
  await page.locator('[role="dialog"]').waitFor();
  await page.keyboard.press('Escape');
  const links = new Set();
  for (const href of await page
    .locator('[data-schedule-templates] template')
    .evaluateAll((nodes) =>
      nodes.flatMap((t) =>
        [...t.content.querySelectorAll('nav a')].map((a) => a.getAttribute('href')),
      ),
    ))
    links.add(href);
  for (const slug of ['keynotes', 'workshops', 'paper-presenters']) {
    await open(slug + '/');
    const triggers = page.locator('[data-program-sections] [data-details-modal-open]');
    const count = await triggers.count();
    console.log(slug, count);
    assert(count > 0);
    const search = page.locator('[data-archive-search]');
    await search.fill('absent-zzzzzz');
    assert.equal(await triggers.count(), 0);
    await search.fill('');
    assert.equal(await triggers.count(), count);
    const urls = await page
      .locator('[data-program-templates] template')
      .evaluateAll((nodes) =>
        nodes.flatMap((t) =>
          [...t.content.querySelectorAll('nav a')].map((a) => a.getAttribute('href')),
        ),
      );
    for (const url of urls) {
      const u = new URL(url, base),
        type = u.pathname.split('/').at(-1);
      assert(['speaker', 'presentation'].includes(type) && u.pathname === '/archive/2026/' + type);
      assert(program[type + 's'].some((x) => x.slug === u.searchParams.get('name')));
      links.add(url);
    }
    await triggers.first().click();
    await page.locator('[role="dialog"]').waitFor();
    await page.keyboard.press('Escape');
  }
  for (const kind of ['speaker', 'presentation'])
    for (const record of program[kind + 's'])
      assert(links.has('/archive/2026/' + kind + '?name=' + record.slug), record.slug);
  console.log(links.size, 'verified detail targets');
  const paper = program.presentations.find((x) => x.authors?.length > 1 && x.objectivesHtml);
  await open('presentation?name=' + paper.slug);
  const content = page.locator('[data-program-detail-content]');
  assert.match(await content.innerText(), /learning objectives/i);
  for (const a of paper.authors)
    assert(
      (await content.innerText()).includes(program.speakers.find((s) => s.slug === a.slug).name),
    );
  await open('speaker?name=' + paper.presenterSpeakerSlugs[0]);
  assert((await content.innerText()).includes(paper.title));
  for (const s of program.speakers) if (s.avatar) assert(fs.existsSync('dist' + s.avatar));
  for (const theme of ['light', 'dark']) {
    await page.evaluate((value) => localStorage.setItem('theme', value), theme);
    for (const width of [320, 375, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 880 });
      for (const slug of [
        '',
        'at-a-glance/',
        'keynotes/',
        'paper-presenters/',
        'workshops/',
        'speaker?name=' + paper.presenterSpeakerSlugs[0],
        'presentation?name=' + paper.slug,
      ]) {
        await open(slug);
        assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
        await page.evaluate(async () => {
          for (const img of document.images) {
            img.loading = 'eager';
            await img.decode();
          }
          for (const a of document.querySelectorAll('main a[href^="#"]')) {
            if (a.hash && !document.getElementById(decodeURIComponent(a.hash.slice(1))))
              throw Error(a.href);
          }
        });
        if (slug.includes('?')) await content.waitFor();
      }
      console.log(theme, width, 'passed');
    }
  }
  for (mode of ['empty', 'missing']) {
    await open('at-a-glance/');
    assert.match(
      await page.locator('[data-schedule-root]').innerText(),
      mode === 'empty' ? /no schedule/i : /could not be loaded/i,
    );
    await open('workshops/');
    assert.match(
      await page.locator('[data-program-status]').innerText(),
      mode === 'empty' ? /no matching/i : /could not be loaded/i,
    );
  }
  assert.deepEqual(errors, []);
  console.log('Archive pages passed with external requests blocked.');
} finally {
  await browser.close();
}
