import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConference, validateConference, conferenceValues } from './conference.mjs';
import { requireValue as check } from './content-validation.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));

// Resolve only the named conference values. Historical pages never fall back to
// the active conference. Preserve the outgoing configuration before annual rollover.
export function resolvePageReferences(page, options = {}) {
  const serialized = JSON.stringify(page);
  if (!serialized.includes('[[conference.')) return page;
  check(
    Number.isInteger(page.conferenceYear) &&
      page.conferenceYear >= 1982 &&
      page.conferenceYear <= 2200,
    'conference references require a valid conferenceYear',
  );
  const active = options.conference || loadConference();
  let conference = active;
  if (page.conferenceYear !== active.year) {
    const file = path.join(
      options.historyDir || path.join(root, 'content/conferences'),
      `${page.conferenceYear}.json`,
    );
    check(
      existsSync(file),
      `missing historical conference settings for ${page.conferenceYear}; archive the outgoing settings before rollover`,
    );
    conference = validateConference(JSON.parse(readFileSync(file, 'utf8')));
    check(conference.year === page.conferenceYear, 'historical conference year mismatch');
  }
  const values = conferenceValues(conference);
  const walk = (value) => {
    if (typeof value === 'string')
      return value.replace(/\[\[conference\.([^\]]+)\]\]/g, (_, key) => {
        check(
          Object.hasOwn(values, key) && key !== 'pricingJson',
          `unsupported page conference reference ${key}`,
        );
        check(Boolean(values[key]), `missing conference value for page reference ${key}`);
        return values[key];
      });
    if (Array.isArray(value)) return value.map(walk);
    if (value && typeof value === 'object')
      return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, walk(child)]));
    return value;
  };
  const result = walk(page);
  check(!JSON.stringify(result).includes('[[conference.'), 'malformed conference reference');
  return result;
}
