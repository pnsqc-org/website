import { archiveSection } from './archive-pages.mjs';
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
  safeUrl,
} from './content-validation.mjs';
import { validateBlocks, renderBlocks, blockRegistry, checkRenderedIds } from './page-blocks.mjs';
import { resolvePageReferences } from './page-references.mjs';
import { validatePageHeader, renderPageHeader } from './page-header.mjs';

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
  check(route !== '/api/recent-events/', 'reserved event feed path');
  return `${route.slice(1)}index.html`;
}
export function pageRouteStubs(records = loadPages()) {
  return Object.fromEntries(
    records
      .filter((p) => p.status === 'published')
      .map((p) => [
        p.path,
        (p.titleAnchor ? `<h1 id="${e(p.titleAnchor)}"></h1>` : '') +
          (p.blocks || [])
            .filter((b) => b.visible)
            .map((b) =>
              b.type === 'recent-events'
                ? '<div id="recent-events"></div>'
                : b.type === 'sponsors'
                  ? '<div id="platinum-sponsors"></div>'
                  : '',
            )
            .join('') +
          (p.blocks || [])
            .filter((b) => b.visible && b.heading)
            .map((b) => `<h2 id="${e(b.anchor || `heading-${b.id}`)}"></h2>`)
            .join('') +
          (p.blocks || [])
            .filter((b) => b.visible)
            .flatMap((b) => b.cards || [])
            .filter((card) => card.visible && card.anchor)
            .map((card) => `<h3 id="${e(card.anchor)}"></h3>`)
            .join(''),
      ]),
  );
}
export function preparePages(records = loadPages(), options = {}) {
  records = records.map((page) => {
    if (page?.status !== 'unpublished') return resolvePageReferences(page, options);
    // Drafts still reserve routes and IDs. Never emit these editing defaults.
    return { blocks: [], seo: {}, ...page };
  });
  const srcDir = options.srcDir || path.join(root, 'src');
  const ids = new Set(),
    routes = new Set(),
    entries = new Map();
  const renderedPages = { ...options.renderedPages };
  for (const p of records) {
    knownFields(
      p,
      [
        'schemaVersion',
        'id',
        'title',
        'path',
        'status',
        'seo',
        'blocks',
        'presentation',
        'titleAnchor',
        'breadcrumbs',
        'returnLink',
        'conferenceYear',
        'category',
        'header',
      ],
      'page',
    );
    check(p && p.schemaVersion === 1, 'unsupported page schema version');
    check(uuidPattern.test(p.id) && !ids.has(p.id), 'invalid or duplicate page UUID');
    ids.add(p.id);
    plain(p.title, 'page title', p.status === 'unpublished');
    if (p.conferenceYear !== undefined)
      check(
        Number.isInteger(p.conferenceYear) && p.conferenceYear >= 1982 && p.conferenceYear <= 2200,
        'invalid page conference year',
      );
    if (p.category !== undefined)
      check(
        [
          'General Information',
          'Conference',
          'Governance',
          'Sponsorship',
          'Author Resources',
          'Innovation Day',
        ].includes(p.category),
        'invalid page category',
      );
    if (p.presentation !== undefined)
      check(
        [
          'standard',
          'standard-narrow',
          'document',
          'document-wide',
          'sections',
          'sections-narrow',
        ].includes(p.presentation),
        'invalid page presentation',
      );
    if (p.titleAnchor !== undefined)
      check(
        /^[a-z][a-z0-9-]*$/.test(p.titleAnchor) &&
          !/^(?:main-content$|footer-|desktop-|mobile-|theme-)/.test(p.titleAnchor),
        'invalid title anchor',
      );
    if (p.breadcrumbs !== undefined) {
      check(Array.isArray(p.breadcrumbs), 'breadcrumbs must be a list');
      for (const crumb of p.breadcrumbs) {
        knownFields(crumb, ['label', 'url'], 'breadcrumb');
        plain(crumb.label, 'breadcrumb label');
      }
    }
    if (p.returnLink) {
      knownFields(p.returnLink, ['label', 'url'], 'return link');
      plain(p.returnLink.label, 'return link label');
    }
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
    plain(p.seo?.title, 'SEO title', p.status === 'unpublished');
    plain(p.seo?.description, 'SEO description', p.status === 'unpublished');
    if (p.seo.image)
      validateImage(
        { src: p.seo.image, alt: p.seo.imageAlt },
        { srcDir, visible: p.status === 'published' },
      );
    check(Array.isArray(p.blocks), 'blocks required');
    const anchors = pageRouteStubs([{ ...p, status: 'published' }])[p.path];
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
    const context = {
      conference: options.conference,
      srcDir,
      renderedPages,
      ids,
      entries,
      visible: p.status === 'published',
      anchors: new Set(p.titleAnchor ? [p.titleAnchor] : []),
      document: p.presentation?.startsWith('document'),
      sections: p.presentation?.startsWith('sections'),
      narrow: p.presentation === 'sections-narrow',
    };
    // Drafts may refer to their own anchors, but published content cannot link to drafts.
    if (p.status === 'unpublished')
      context.renderedPages = {
        ...renderedPages,
        [p.path]: pageRouteStubs([{ ...p, status: 'published' }])[p.path],
      };
    try {
      for (const crumb of p.breadcrumbs || []) safeUrl(crumb.url, context);
      if (p.returnLink) safeUrl(p.returnLink.url, context);
      if (p.header) validatePageHeader(p.header, context);
      if (p.header?.titlePrefix && p.status === 'published')
        check(
          p.title.startsWith(p.header.titlePrefix + ' '),
          'title prefix must match the beginning of the page title',
        );
      validateBlocks(p.blocks, context);
    } catch (error) {
      throw new Error(`${p.path}: ${error.message}`);
    }
    if (p.status !== 'published') continue;
    const body = renderBlocks(p.blocks, context);
    const html = renderPage(p, body, context);
    checkRenderedIds(html);
    pages.set(pageOutput(p.path), html);
    renderedPages[p.path] = html;
  }
  // Validate against the final rendered anchors, independent of discovery order.
  const finalIds = new Set(records.map((p) => p.id));
  for (const p of records.filter((p) => p.status === 'published')) {
    const context = {
      conference: options.conference,
      srcDir,
      renderedPages,
      ids: finalIds,
      entries,
      anchors: new Set(p.titleAnchor ? [p.titleAnchor] : []),
    };
    for (const crumb of p.breadcrumbs || []) safeUrl(crumb.url, context);
    if (p.returnLink) safeUrl(p.returnLink.url, context);
    if (p.header) validatePageHeader(p.header, context);
    validateBlocks(p.blocks, context);
  }
  // Catch stale links in handwritten pages when a managed page is unpublished.
  const unpublished = new Set(records.filter((p) => p.status === 'unpublished').map((p) => p.path));
  const scan = (dir) => {
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, item.name);
      if (item.isDirectory()) scan(file);
      else if (item.name.endsWith('.html')) {
        for (const match of readFileSync(file, 'utf8').matchAll(/href=["']([^"'#?]+)[^"']*["']/g))
          check(
            !unpublished.has(match[1]) && !unpublished.has(`${match[1]}/`),
            `${file} links to unpublished page ${match[1]}`,
          );
      }
    }
  };
  if (unpublished.size) scan(srcDir);
  return { pages, renderedPages };
}
export function renderPage(page, body, context = {}) {
  const archive = archiveSection(page.path, context.renderedPages);
  const scripts = [
    ...new Set([
      ...(archive?.scripts || []),
      ...page.blocks.filter((b) => b.visible).flatMap((b) => blockRegistry[b.type].scripts || []),
    ]),
  ]
    .map((name) => '<script src="/js/' + name + '.js" defer></script>')
    .join('');
  const meta = [`title: ${page.seo.title}`, `description: ${page.seo.description}`];
  if (page.seo.image)
    meta.push(`og_image: ${page.seo.image}`, `og_image_alt: ${page.seo.imageAlt}`);
  const document = page.presentation?.startsWith('document');
  const breadcrumbs = page.breadcrumbs?.length
    ? `<nav class="mb-8 text-sm" aria-label="Breadcrumb"><ol class="flex items-center space-x-2 text-pnsqc-slate">${page.breadcrumbs.map((crumb) => `<li><a href="${e(crumb.url)}" class="hover:text-pnsqc-gold transition-colors">${e(crumb.label)}</a></li><li><span class="mx-2">/</span></li>`).join('')}<li class="text-pnsqc-cyan">${e(page.title)}</li></ol></nav>`
    : '';
  const title = page.header
    ? renderPageHeader(page, context)
    : `<h1${page.titleAnchor ? ` id="${e(page.titleAnchor)}"` : ''}${document ? '' : ' class="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-pnsqc-gold to-pnsqc-gold-light bg-clip-text text-transparent"'}>${e(page.title)}</h1>`;
  const returnLink = page.returnLink
    ? `<div class="mt-12"><a href="${e(page.returnLink.url)}" class="inline-flex items-center gap-2 text-pnsqc-gold hover:text-pnsqc-gold-light transition-colors"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path></svg>${e(page.returnLink.label)}</a></div>`
    : '';
  return `<!-- meta\n${meta.join('\n')}\n-->\n<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><link rel="stylesheet" href="/css/site.css"><link rel="icon" type="image/jpg" href="/images/brand/pnsqc-logo.jpg">
</head>
<body class="bg-pnsqc-navy text-white antialiased has-fixed-header">
<!-- ============================================================
HEADER (from src/_partials/header.html)
============================================================ -->
<header></header>
<section class="page-section${page.presentation === 'sections-narrow' ? ' cms-joined-header' : ''} gold-readable-surface"><div class="${['document', 'standard-narrow', 'sections-narrow'].includes(page.presentation) ? 'page-shell--narrow' : 'page-shell'} cms-page">${breadcrumbs}${document ? '<article class="page-content">' : ''}${title}${page.presentation?.startsWith('sections') ? '' : body}${document ? '</article>' : ''}${returnLink}</div></section>${page.presentation?.startsWith('sections') ? body : ''}${archive?.html || ''}
<!-- ============================================================
FOOTER (from src/_partials/footer.html)
============================================================ -->
<footer></footer>${scripts}</body></html>`;
}
