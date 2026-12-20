import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { escapeHtml } from './navigation.mjs';
import { loadConference, validateConference } from './conference.mjs';
import { validateUrl } from './content-validation.mjs';
import { homepageFields, validateTemplate, renderTemplate } from './template-components.mjs';
import { blockRegistry, validateBlocks, renderBlocks, checkRenderedIds } from './page-blocks.mjs';
import { resolvePageReferences } from './page-references.mjs';
export { validateUrl, homepageFields };
const root = fileURLToPath(new URL('../', import.meta.url));
function components(home, c, options = {}) {
  const sections = resolvePageReferences(
    { conferenceYear: c.year, blocks: home.sections },
    { conference: c },
  ).blocks;
  const entries = new Map();
  for (const b of sections)
    if (b?.type === 'information-list' && Array.isArray(b.entries))
      for (const entry of b.entries) entries.set(entry.id, entry);
  const context = {
    srcDir: path.join(root, 'src'),
    ...options,
    conference: c,
    ids: new Set(),
    anchors: new Set(),
    entries,
    sections: true,
    homepage: true,
  };
  return { sections, context };
}
export function validateHomepage(home, c, options = {}) {
  validateConference(c);
  if (
    !home ||
    home.schemaVersion !== 1 ||
    !Array.isArray(home.sections) ||
    Object.keys(home).some((k) => !['schemaVersion', 'sections'].includes(k))
  )
    throw new Error('homepage: expected schemaVersion 1 and sections.');

  const { sections, context } = components(home, c, options);
  const shared = [];
  for (const section of sections) {
    if (section && Object.hasOwn(blockRegistry, section.type)) {
      shared.push(section);
      continue;
    }
    if (!section || !Object.hasOwn(homepageFields, section.type))
      throw new Error('homepage: supported section type required');
    if (
      typeof section.id !== 'string' ||
      !/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(section.id) ||
      context.ids.has(section.id)
    )
      throw new Error('homepage: unique stable ID required');
    context.ids.add(section.id);
    validateTemplate(section, c, context);
  }
  validateBlocks(shared, context);
  for (const [label, url] of [
    ['venue.mapUrl', c.venue.mapUrl],
    ...['registration', 'cfp', 'poster'].flatMap((k) =>
      ['url', 'pageUrl'].map((f) => [`${k}.${f}`, c[k][f]]),
    ),
  ])
    if (url) validateUrl(url, label, options);
  return home;
}

export function renderHomepage(home, c, options = {}) {
  const { sections, context } = components(home, c, options);
  const hero = sections.find((b) => b.visible && b.type === 'hero');
  context.primaryNewsletter = sections.find((b) => b.visible && b.type === 'newsletter');
  const heading = hero
    ? ''
    : '<h1 class="sr-only">Pacific Northwest Software Quality Conference</h1>';
  const html =
    heading +
    sections
      .filter((b) => b.visible)
      .map((b) => {
        const output = Object.hasOwn(blockRegistry, b.type)
          ? renderBlocks([b], { ...context, sections: !blockRegistry[b.type].integration })
          : renderTemplate(b, c, b === hero);
        return output.replace(/^<(\w+)/, '<$1 data-home-section="' + escapeHtml(b.id) + '"');
      })
      .join('\n\n');
  checkRenderedIds(html);
  return html;
}
export function loadHomepage(file = path.join(root, 'homepage.json')) {
  return JSON.parse(readFileSync(file, 'utf8'));
}
export function prepareHomepage(options = {}) {
  const conference = loadConference();
  const homepage = loadHomepage();
  // Validate before choosing template filenames; validate generated fragments again below.
  validateHomepage(homepage, conference, { ...options, deferHomepageFragments: true });
  const html = renderHomepage(homepage, conference, { ...options, deferHomepageFragments: true });
  const renderedPages = { '/': html };
  validateHomepage(homepage, conference, {
    renderedPages: { ...options.renderedPages, ...renderedPages },
  });
  return { conference, homepage, html, renderedPages };
}
