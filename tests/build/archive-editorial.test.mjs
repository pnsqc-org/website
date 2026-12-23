import { expect, test } from 'vitest';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadEdition } from '../../scripts/conference-archive.mjs';
import { loadPages, preparePages } from '../../scripts/pages.mjs';
import { read, save } from '../../scripts/meetinghand-capture.mjs';
import data from '../../src/js/program-data.js';

test('archive landing cards and editorial introduction use Website Pages', () => {
  const records = loadPages().filter((p) => p.path.startsWith('/archive/2026/'));
  const landing = records.find((p) => p.path === '/archive/2026/');
  const workshops = records.find((p) => p.path.endsWith('/workshops/'));
  workshops.status = 'unpublished';
  expect(() => preparePages(records)).toThrow(/workshops/);
  const draft = preparePages(records.filter((p) => p !== landing)).pages;
  expect(draft.has('archive/2026/workshops/index.html')).toBe(false);
  expect(draft.get('archive/2026/keynotes/index.html')).not.toContain(
    'href="/archive/2026/workshops/"',
  );
  workshops.status = 'published';
  landing.header.description = 'Updated historical context.';
  const html = preparePages(records).pages.get('archive/2026/index.html');
  expect(html).toContain(landing.header.description);
  for (const path of ['at-a-glance', 'workshops', 'keynotes', 'paper-presenters'])
    expect(html).toContain('href="/archive/2026/' + path + '/"');
});

test('historical CMS changes round-trip independently of active records', () => {
  const content = fs.mkdtempSync(join(tmpdir(), 'archive-cms-'));
  const load = () => loadEdition(content, '2026', 'src');
  try {
    for (const dir of ['2025', '2026', 'editions/2026'])
      fs.cpSync(join('content', dir), join(content, dir), { recursive: true });
    const active = fs.readFileSync('conference.config.json', 'utf8');
    const before = load();
    const p = before.presentations.find((t) => t.submissionId && t.authors.length > 1);
    const file = join(content, '2026', p.slug, 'about.json');
    const edited = {
      ...read(file),
      title: 'Corrected title',
      abstract: '<p>A correction</p>',
      objectives: '<p>Objective</p>',
      paperUrl: 'https://example.org/paper.pdf',
      slidesUrl: 'https://example.org/slides',
      recordingUrl: 'https://example.org/video',
    };
    edited.speakerSlugs.reverse();
    edited.presenterSpeakerSlugs = edited.speakerSlugs.slice(0, 1);
    save(file, edited);
    const person = edited.presenterSpeakerSlugs[0];
    const bio = join(content, 'editions/2026/bios', person + '.json');
    const oldPhoto = read(bio).avatar;
    const replacement = {
      ...read(bio),
      name: 'New name',
      organization: 'Historical company',
      profession: 'Manager',
      bio: 'Corrected bio',
      avatar: '/images/brand/pnsqc-logo.jpg',
      displayOrder: -100,
    };
    save(bio, replacement);
    const edition = join(content, 'editions/2026/about.json');
    const info = read(edition),
      session = info.schedule[0].sessions.find((s) => !s.is_break);
    session.description = '<p>Corrected session</p>';
    session.location = 'Room A';
    info.conference.short_name = 'Historical edition';
    save(edition, info);
    const newPerson = join(content, 'editions/2026/bios/added-person.json');
    save(newPerson, { slug: 'added-person', name: 'Added person' });
    const extra = join(content, '2026/added-workshop.json');
    const workshop = {
      slug: 'added-workshop',
      title: 'Additional workshop',
      presentationType: 'workshop',
      sessionId: info.conference.workshopSessionIds[0],
      speakerSlugs: ['added-person'],
      presenterSpeakerSlugs: ['added-person'],
      displayOrder: -500,
    };
    save(extra, workshop);
    const output = data.normalizeProgramPayload(load());
    expect(output.presentationBySlug.get(p.slug)).toMatchObject({
      title: edited.title,
      abstractHtml: edited.abstract,
      objectivesHtml: edited.objectives,
      paperUrl: edited.paperUrl,
      slidesUrl: edited.slidesUrl,
      recordingUrl: edited.recordingUrl,
      presenterSpeakerSlugs: edited.presenterSpeakerSlugs,
    });
    expect(output.speakerBySlug.get(person)).toMatchObject({
      name: replacement.name,
      organization: replacement.organization,
      bio: replacement.bio,
      avatar: replacement.avatar,
    });
    expect(output.schedule[0].sessions.find((s) => s.id === session.id)).toMatchObject({
      description: session.description,
      location: session.location,
    });
    expect(
      data.selectProgramItems(
        output,
        data.parseProgramListRoute('/archive/2026/workshops/').config,
      )[0].slug,
    ).toBe(workshop.slug);
    save(extra, { ...workshop, visible: false });
    save(bio, { ...replacement, visible: false });
    const hidden = load();
    expect(hidden.presentations.some((t) => t.slug === workshop.slug)).toBe(false);
    expect(hidden.speakers.some((s) => s.slug === person)).toBe(false);
    save(extra, workshop);
    save(bio, replacement);
    expect(load().presentations.some((t) => t.slug === workshop.slug)).toBe(true);
    if (oldPhoto) expect(fs.existsSync(join('src', oldPhoto))).toBe(true);
    save(extra, { ...workshop, slidesUrl: 'javascript:alert(1)' });
    expect(load).toThrow();
    save(extra, workshop);
    delete edited.slidesUrl;
    delete edited.recordingUrl;
    save(file, edited);
    expect(load().presentations.find((t) => t.slug === p.slug).slidesUrl).toBeFalsy();
    fs.unlinkSync(newPerson);
    expect(load).toThrow(/speaker relationship/);
    expect(fs.readFileSync('conference.config.json', 'utf8')).toBe(active);
  } finally {
    fs.rmSync(content, { recursive: true, force: true });
  }
}, 20000);
