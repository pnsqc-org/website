import { test } from 'vitest';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { conference as loadConference } from '../helpers/editorial.mjs';
import { resolvePageReferences } from '../../scripts/page-references.mjs';

test('page references use centralized dates and leave stored content untouched', () => {
  const conference = loadConference();
  const page = {
    conferenceYear: conference.year,
    title: '[[conference.year]]',
    blocks: [{ body: '[[conference.dateRangeHyphen]]' }],
  };
  const resolved = resolvePageReferences(page, { conference });
  assert.equal(resolved.title, String(conference.year));
  assert.equal(resolved.blocks[0].body, 'October 12-14, 2026');
  assert.equal(page.title, '[[conference.year]]');
});

test('historical pages require their archived settings after annual rollover', () => {
  const historyDir = mkdtempSync(path.join(tmpdir(), 'pnsqc-page-history-'));
  try {
    const archived = loadConference();
    const active = { ...archived, year: 2027 };
    const page = { conferenceYear: 2026, title: '[[conference.year]]' };
    assert.throws(
      () => resolvePageReferences(page, { conference: active, historyDir }),
      /missing historical/,
    );
    writeFileSync(path.join(historyDir, '2026.json'), JSON.stringify(archived));
    assert.equal(resolvePageReferences(page, { conference: active, historyDir }).title, '2026');
  } finally {
    rmSync(historyDir, { recursive: true, force: true });
  }
});

for (const reference of [
  '[[conference.secret]]',
  '[[conference.pricingJson]]',
  '[[conference.year]',
]) {
  test(`rejects unsupported or malformed reference ${reference}`, () => {
    assert.throws(
      () =>
        resolvePageReferences(
          { conferenceYear: 2026, title: reference },
          { conference: loadConference() },
        ),
      /reference/,
    );
  });
}
test('conference references cannot silently follow the current year', () => {
  assert.throws(() => resolvePageReferences({ title: '[[conference.year]]' }), /conferenceYear/);
});
