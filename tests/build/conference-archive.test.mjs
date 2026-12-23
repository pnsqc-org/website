import { test, expect, vi } from 'vitest';
import { join } from 'node:path';
import fs from 'node:fs';
import { loadEdition, validateEdition, checkedHtml } from '../../scripts/conference-archive.mjs';
import { applyEditorialChanges, publicRecords } from '../../scripts/archive-editorial.mjs';
import { importYear } from '../../scripts/import-conference-archive.mjs';
import program from '../../src/js/program-data.js';

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const dir = 'content/editions/2026';
const source = {
  edition: read(join(dir, 'about.json')),
  speakers: fs
    .readdirSync(join(dir, 'bios'))
    .filter((f) => f.endsWith('.json'))
    .map((file) => read(join(dir, 'bios', file))),
  presentations: fs
    .readdirSync('content/2026', { withFileTypes: true })
    .filter((x) => x.isDirectory() || x.name.endsWith('.json'))
    .map((x) =>
      read(
        x.isDirectory() ? join('content/2026', x.name, 'about.json') : join('content/2026', x.name),
      ),
    ),
};
applyEditorialChanges(source.edition, source.speakers, source.presentations);
const load = () => loadEdition('content', '2026', 'src');
const validate = (x) => validateEdition(x, '2026', 'src');

test('edition builds deterministically offline and survives the archive loader', () => {
  const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
  try {
    const payload = load();
    expect(JSON.stringify(load())).toBe(JSON.stringify(payload));
    expect(fetch).not.toHaveBeenCalled();
    const result = program.normalizeProgramPayload(payload, { year: '2026' });
    const copy = structuredClone(source);
    const published = publicRecords(copy.edition, copy.speakers, copy.presentations);
    expect(result.schedule).toEqual(copy.edition.schedule);
    expect(result.sponsors).toEqual(source.edition.sponsors);
    expect(result.speakers).toHaveLength(published.speakers.length);
    expect(result.presentations).toHaveLength(published.presentations.length);
    for (const t of published.presentations) {
      const record = result.presentationBySlug.get(t.slug);
      expect(record.speakerSlugs).toEqual(t.speakerSlugs);
      expect(record.presenterSpeakerSlugs).toEqual(t.presenterSpeakerSlugs);
      expect(record.abstractHtml).toBe(t.abstract || '');
      if (t.submissionId) {
        expect(record.authors).toEqual(t.authors);
        expect(record.objectivesHtml || '').toBe(t.objectives || '');
        expect(record.submissionBiography || '').toBe(t.submissionBiography || '');
        expect(record.additionalAuthors?.length || 0).toBe(
          t.authors.filter((a) => !a.presenter).length,
        );
      }
    }
  } finally {
    fetch.mockRestore();
  }
});
test('a repeated import refuses to replace editorial files', () => {
  expect(() => importYear('2026')).toThrow(/protected/);
  expect(() => importYear('../2026')).toThrow();
});
test('safe rich text keeps markup and rejects active or encoded attributes', () => {
  const html = '<p><strong>Text</strong> <a href="https://example.org/">Link</a></p>';
  expect(checkedHtml(html)).toBe(html);
  for (const value of [
    '<script>alert(1)</script>',
    '<p onclick="bad()">',
    '<a href="javascript:alert(1)">',
    '<a href="https://example.org/&#10;">',
    '<img src=x>',
  ])
    expect(() => checkedHtml(value)).toThrow();
});
test('optional biographies, images and affiliations can be omitted', () => {
  const copy = structuredClone(source);
  for (const s of copy.speakers) {
    delete s.bio;
    delete s.avatar;
    delete s.organization;
  }
  expect(() => validate(copy)).not.toThrow();
});
test('rejects corrupt relationships, dates, media, private records and duplicate IDs', () => {
  for (const change of [
    (x) => (x.speakers[0].id = x.speakers[1].id),
    (x) => x.presentations[0].speakerSlugs.push('missing-person'),
    (x) => (x.edition.schedule[0].date = '2025-02-29'),
    (x) => (x.edition.schedule[0].sessions[0].start = '24:30'),
    (x) =>
      (x.edition.schedule
        .flatMap((d) => d.sessions.flatMap((s) => s.items))
        .find((i) => i.presentationSlug).presentationSlug = 'missing'),
    (x) => (x.edition.conference.timezone.key = 'Invalid/Zone'),
    (x) => (x.speakers[0].avatar = '/images/../secret.jpg'),
    (x) => (x.speakers[0].homepage = 'javascript:bad'),
    (x) => (x.speakers[0].source.publish = false),
    (x) => (x.edition.conference.email = 'hidden'),
    (x) => (x.presentations.find((t) => t.submissionId).source.status = 'draft'),
  ]) {
    const copy = structuredClone(source);
    change(copy);
    expect(() => validate(copy)).toThrow();
  }
});
