import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml as e } from './navigation.mjs';
import {
  requireValue as check,
  plain,
  uuidPattern,
  validateImage,
  knownFields,
} from './content-validation.mjs';
import { validateBlocks, renderBlocks } from './page-blocks.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
export function loadPages(directory = path.join(root, 'content/pages')) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((file) => {
      try {
        return JSON.parse(readFileSync(path.join(directory, file), 'utf8'));
      } catch (error) {
        throw new Error(`Website Pages: ${file}: ${error.message}`);
      }
    });
}
export function pageOutput(route) {
  check(
    typeof route === 'string' && /^\/(?:[a-z0-9][a-z0-9_-]*\/)+$/.test(route),
    `invalid page path ${route}; use a lowercase /path/`,
  );
  check(!/^\/(?:images|js|css|docs|data|fonts)\//.test(route), `reserved page path ${route}`);
  return `${route.slice(1)}index.html`;
}
export function pageRouteStubs(records = loadPages()) {
  return Object.fromEntries(
    records
      .filter((p) => p.status === 'published')
      .map((p) => [
        p.path,
        (p.blocks || [])
          .filter((b) => b.visible && b.heading)
          .map((b) => `<h2 id="${e(b.anchor || `heading-${b.id}`)}"></h2>`)
          .join(''),
      ]),
  );
}
export function preparePages(records = loadPages(), options = {}) {
  const srcDir = options.srcDir || path.join(root, 'src');
  const ids = new Set(),
    routes = new Set(),
    entries = new Map();
  const renderedPages = { ...options.renderedPages };
  for (const p of records) {
    knownFields(p, ['schemaVersion', 'id', 'title', 'path', 'status', 'seo', 'blocks'], 'page');
    check(p && p.schemaVersion === 1, 'unsupported page schema version');
    check(uuidPattern.test(p.id) && !ids.has(p.id), 'invalid or duplicate page UUID');
    ids.add(p.id);
    plain(p.title, 'page title');
    check(['published', 'unpublished'].includes(p.status), 'invalid publication status');
    const output = pageOutput(p.path);
    let ancestor = path.join(srcDir, p.path.slice(1));
    while (ancestor !== path.resolve(srcDir)) {
      check(
        !existsSync(ancestor) || statSync(ancestor).isDirectory(),
        `output ancestor collision ${p.path}`,
      );
      ancestor = path.dirname(ancestor);
    }
    check(!routes.has(p.path), `duplicate route ${p.path}`);
    routes.add(p.path);
    check(
      !existsSync(path.join(srcDir, output)) &&
        !existsSync(path.join(srcDir, p.path.slice(1, -1) + '.html')),
      `output collision ${p.path}`,
    );
    check(!Object.hasOwn(renderedPages, p.path), `generated output collision ${p.path}`);
    knownFields(p.seo, ['title', 'description', 'image', 'imageAlt'], 'SEO');
    plain(p.seo?.title, 'SEO title');
    plain(p.seo?.description, 'SEO description');
    if (p.seo.image) validateImage({ src: p.seo.image, alt: p.seo.imageAlt }, { srcDir });
    check(Array.isArray(p.blocks), 'blocks required');
    const anchors = p.blocks
      .filter((b) => b.visible && b.heading)
      .map((b) => `<h2 id="${e(b.anchor || `heading-${b.id}`)}"></h2>`)
      .join('');
    if (p.status === 'published') renderedPages[p.path] = anchors;
    for (const b of p.blocks)
      if (b.type === 'information-list' && Array.isArray(b.entries)) {
        for (const entry of b.entries) {
          check(!entries.has(entry.id), 'duplicate information entry ID');
          entries.set(entry.id, entry);
        }
      }
  }
  const pages = new Map();
  for (const p of records) {
    const context = { srcDir, renderedPages, ids, entries, anchors: new Set() };
    // Drafts may refer to their own anchors, but published content cannot link to drafts.
    if (p.status === 'unpublished')
      context.renderedPages = {
        ...renderedPages,
        [p.path]: p.blocks
          .map((b) => `<h2 id="${e(b.anchor || `heading-${b.id}`)}"></h2>`)
          .join(''),
      };
    try {
      validateBlocks(p.blocks, context);
    } catch (error) {
      throw new Error(`${p.path}: ${error.message}`);
    }
    if (p.status !== 'published') continue;
    const body = renderBlocks(p.blocks, context);
    const html = renderPage(p, body);
    pages.set(pageOutput(p.path), html);
    renderedPages[p.path] = html;
  }
  // Validate against the final rendered anchors, independent of discovery order.
  const finalIds = new Set(records.map((p) => p.id));
  for (const p of records.filter((p) => p.status === 'published')) {
    validateBlocks(p.blocks, { srcDir, renderedPages, ids: finalIds, entries, anchors: new Set() });
  }
  // Catch stale links in handwritten pages when a managed page is unpublished.
  const unpublished = new Set(records.filter((p) => p.status === 'unpublished').map((p) => p.path));
  const scan = (dir) => {
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, item.name);
      if (item.isDirectory()) scan(file);
      else if (item.name.endsWith('.html')) {
        for (const match of readFileSync(file, 'utf8').matchAll(/href=["']([^"'#?]+)[^"']*["']/g))
          check(!unpublished.has(match[1]), `${file} links to unpublished page ${match[1]}`);
      }
    }
  };
  if (unpublished.size) scan(srcDir);
  return { pages, renderedPages };
}
export function renderPage(page, body) {
  const meta = [`title: ${page.seo.title}`, `description: ${page.seo.description}`];
  if (page.seo.image)
    meta.push(`og_image: ${page.seo.image}`, `og_image_alt: ${page.seo.imageAlt}`);
  return `<!-- meta\n${meta.join('\n')}\n-->\n<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><link rel="stylesheet" href="/css/site.css"><link rel="icon" type="image/jpg" href="/images/brand/pnsqc-logo.jpg">
</head>
<body class="bg-pnsqc-navy text-white antialiased has-fixed-header">
<!-- ============================================================
HEADER (from src/_partials/header.html)
============================================================ -->
<header></header>
<section class="page-section gold-readable-surface"><div class="page-shell cms-page"><h1 class="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-pnsqc-gold to-pnsqc-gold-light bg-clip-text text-transparent">${e(page.title)}</h1>${body}</div></section>
<!-- ============================================================
FOOTER (from src/_partials/footer.html)
============================================================ -->
<footer></footer></body></html>`;
}
