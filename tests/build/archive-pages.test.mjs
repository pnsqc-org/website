import { test, expect } from 'vitest';
import fs from 'node:fs';
import { preparePages, loadPages } from '../../scripts/pages.mjs';
import { loadEdition } from '../../scripts/conference-archive.mjs';
import data from '../../src/js/program-data.js';

const edition = loadEdition('content', '2026', 'src');
const root = '/archive/2026/';
const records = loadPages().filter((x) => x.path.startsWith(root));
const pages = (conference) => preparePages(records, { conference }).pages;
test('the historical body, SEO and controls are independent of the active year', () => {
  const config = JSON.parse(fs.readFileSync('conference.config.json'));
  const before = pages(config);
  expect(pages({ ...config, year: 2027, theme: 'Different active event' })).toEqual(before);
  expect(pages(undefined)).toEqual(before);
  for (const slug of ['at-a-glance', 'keynotes', 'paper-presenters', 'workshops']) {
    const html = before.get('archive/2026/' + slug + '/index.html');
    expect(html).toContain(
      slug === 'at-a-glance' ? 'data-program-source="archive"' : 'data-program-directory',
    );
    expect(html).not.toMatch(
      /(?:api|media)\.meetinghand\.com|href="\/conference\/|data-countdown|register now|submission deadline/i,
    );
    expect(html).toContain('program-data.js');
  }
  expect(before.has('archive/2026/sponsors/index.html')).toBe(false);
});
test('archived directories retain workshop, panel and presenter relationships', async () => {
  data.clearProgramCache();
  const requests = [];
  const program = await data.loadProgram({
    source: 'archive',
    year: '2026',
    categorySlug: 'paper-presenters',
    fetchImpl: async (url) => {
      requests.push(url);
      return { ok: true, json: async () => edition };
    },
  });
  const select = (slug) =>
    data.selectProgramItems(program, data.parseProgramListRoute(root + slug + '/').config);
  const workshops = select('workshops'),
    keynotes = select('keynotes'),
    papers = select('paper-presenters');
  const slugs = (xs) => xs.map((x) => x.slug).sort();
  expect(slugs(workshops)).toEqual(
    slugs(edition.presentations.filter((t) => t.presentationType === 'workshop')),
  );
  for (const t of edition.presentations.filter((t) =>
    ['keynote', 'invited', 'panel'].includes(t.presentationType),
  ))
    expect(slugs(keynotes)).toContain(t.slug);
  expect(keynotes.every((t) => !workshops.includes(t))).toBe(true);
  expect(slugs(papers)).toEqual(
    [
      ...new Set(
        edition.presentations
          .filter((t) => t.presentationType === 'paper')
          .flatMap((t) => t.presenterSpeakerSlugs),
      ),
    ].sort(),
  );
  expect(requests).toEqual(['/data/archive/2026/program.json']);
  expect(data.getProgramEndpoint({ source: 'conference', year: '2026' })).toBe(
    'https://api.meetinghand.com/api/events/pnsqc-2026',
  );
  data.clearProgramCache();
});
test('archive fetch failure never retries a live endpoint', async () => {
  data.clearProgramCache();
  const requests = [];
  await expect(
    data.loadProgram({
      year: '2026',
      source: 'archive',
      fetchImpl: async (url) => {
        requests.push(url);
        return { ok: false };
      },
    }),
  ).rejects.toThrow();
  expect(requests).toEqual(['/data/archive/2026/program.json']);
  data.clearProgramCache();
});
