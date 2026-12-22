import { test } from 'vitest';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path, { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CONTENT = join(ROOT, 'content');
const BIOS = join(CONTENT, 'bios');
const ARCHIVE_2025 = join(CONTENT, '2025');
const PRESENTATION_SLUG_MAX_LENGTH = 50;

function listFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

function listDirs(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

function relativePath(filePath) {
  return relative(ROOT, filePath).split(path.sep).join('/');
}

function assertString(value, label, filePath) {
  assert.equal(typeof value, 'string', `${relativePath(filePath)} ${label} must be a string`);
}

function assertNonEmptyString(value, label, filePath) {
  assertString(value, label, filePath);
  assert.notEqual(value.trim(), '', `${relativePath(filePath)} ${label} must not be empty`);
}

function assertSource(value, filePath) {
  assert.ok(value && typeof value === 'object', `${relativePath(filePath)} source is required`);
  assert.equal(
    value.proceedings,
    'pnsqc2025.pdf',
    `${relativePath(filePath)} source.proceedings must be pnsqc2025.pdf`,
  );
  assert.equal(
    typeof value.page,
    'number',
    `${relativePath(filePath)} source.page must be a number`,
  );
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

test('archive source files use about.json or edition collection filenames', () => {
  // Track collections have their own UUID-file schema and validation tests.
  const archiveRoots = listDirs(CONTENT).filter((name) => name === 'bios' || /^\d{4}$/.test(name));
  const unexpectedFiles = archiveRoots
    .flatMap((name) => listFiles(join(CONTENT, name)))
    .filter((filePath) => {
       const [year,file,...nested]=path.relative(CONTENT,filePath).split(path.sep);
       if(!nested.length && /^\d{4}$/.test(year) && existsSync(path.join(CONTENT,'editions',year,'about.json')) && /^[a-z0-9-]+\.json$/.test(file))return false;
       return path.basename(filePath)!=='about.json'
    })
    .map(relativePath);

  assert.deepEqual(unexpectedFiles, []);
});

test('legacy content/speakers folder is removed', () => {
  assert.equal(existsSync(join(CONTENT, 'speakers')), false);
});

test('author bios use the common speaker schema and presentation references', () => {
  const bioSlugs = listDirs(BIOS);
  const presentationSlugs = new Set(listDirs(ARCHIVE_2025));
  assert.ok(bioSlugs.length > 0, 'shared author bios should exist');

  for (const slug of bioSlugs) {
    const filePath = join(BIOS, slug, 'about.json');
    const profile = readJson(filePath);
    const hasArchivePresentationRefs =
      Array.isArray(profile.presentationRefs) && profile.presentationRefs.length > 0;

    assertNonEmptyString(profile.name, 'name', filePath);
    assert.equal(profile.slug, slug, `${relativePath(filePath)} slug must match its folder`);
    assertString(profile.profession, 'profession', filePath);
    assertString(profile.organization, 'organization', filePath);
    if (Object.hasOwn(profile, 'avatar')) {
      assertString(profile.avatar, 'avatar', filePath);
      if (profile.avatar.trim()) {
        if (!isHttpUrl(profile.avatar)) {
          assert.ok(
            profile.avatar.startsWith('/'),
            `${relativePath(filePath)} avatar must be an absolute site path or http(s) URL`,
          );
          const assetPath = join(ROOT, 'src', profile.avatar.slice(1).replace(/\//g, path.sep));
          assert.ok(existsSync(assetPath), `${relativePath(filePath)} references a missing avatar`);
        }
      } else {
        assert.ok(
          !hasArchivePresentationRefs,
          `${relativePath(filePath)} avatar must not be empty for archived author bios`,
        );
      }
    }
    assertString(profile.linkedin, 'linkedin', filePath);
    assertString(profile.homepage, 'homepage', filePath);
    assertString(profile.email, 'email', filePath);
    assertString(profile.bio, 'bio', filePath);
    assert.equal(
      Object.hasOwn(profile, 'description'),
      false,
      `${relativePath(filePath)} must not use description`,
    );
    assert.equal(
      Array.isArray(profile.presentationRefs),
      true,
      `${relativePath(filePath)} presentationRefs must be an array`,
    );
    assert.ok(
      profile.source && typeof profile.source === 'object' && !Array.isArray(profile.source),
      `${relativePath(filePath)} source must be an object`,
    );
    if (hasArchivePresentationRefs) {
      assertSource(profile.source, filePath);
    }

    profile.presentationRefs.forEach((presentation, index) => {
      assert.ok(
        presentation && typeof presentation === 'object',
        `${relativePath(filePath)} presentationRefs[${index}] must be an object`,
      );
      assertNonEmptyString(presentation.slug, `presentationRefs[${index}].slug`, filePath);
      assert.equal(
        presentation.year,
        '2025',
        `${relativePath(filePath)} presentationRefs[${index}].year must be 2025`,
      );
      assert.ok(
        presentationSlugs.has(presentation.slug),
        `${relativePath(filePath)} references missing presentation ${presentation.slug}`,
      );

      const presentationPath = join(ARCHIVE_2025, presentation.slug, 'about.json');
      const presentationData = readJson(presentationPath);
      assert.ok(
        Array.isArray(presentationData.speakerSlugs) &&
          presentationData.speakerSlugs.includes(slug),
        `${relativePath(presentationPath)} must reference ${slug}`,
      );
    });
  }
});

test('2025 presentations are title folders that reference author bios', () => {
  const bioSlugs = new Set(listDirs(BIOS));
  const presentationSlugs = listDirs(ARCHIVE_2025);
  assert.equal(presentationSlugs.length, 41);

  for (const slug of presentationSlugs) {
    assert.ok(
      slug.length <= PRESENTATION_SLUG_MAX_LENGTH,
      `${slug} must be ${PRESENTATION_SLUG_MAX_LENGTH} characters or fewer`,
    );

    const filePath = join(ARCHIVE_2025, slug, 'about.json');
    const presentation = readJson(filePath);
    assert.equal(presentation.slug, slug, `${relativePath(filePath)} slug must match its folder`);
    assertNonEmptyString(presentation.title, 'title', filePath);
    assertNonEmptyString(presentation.abstract, 'abstract', filePath);
    assert.equal(presentation.presentationType, 'paper');
    assert.equal(presentation.categorySlug, 'paper-presenters');
    assert.equal(Object.hasOwn(presentation, 'label'), false);
    assert.equal(
      Array.isArray(presentation.speakerSlugs),
      true,
      `${relativePath(filePath)} speakerSlugs must be an array`,
    );
    assert.ok(
      presentation.speakerSlugs.length > 0,
      `${relativePath(filePath)} must include at least one author`,
    );
    assertSource(presentation.source, filePath);

    presentation.speakerSlugs.forEach((authorSlug, index) => {
      assertNonEmptyString(authorSlug, `speakerSlugs[${index}]`, filePath);
      assert.ok(
        bioSlugs.has(authorSlug),
        `${relativePath(filePath)} references missing author bio ${authorSlug}`,
      );
    });
  }
});
