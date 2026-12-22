import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const keys = new Set([
  'id',
  'label',
  'type',
  'href',
  'visible',
  'external',
  'newTab',
  'style',
  'children',
]);
const types = new Set(['link', 'dropdown', 'cta']);

function fail(location, message) {
  throw new Error(`navigation.json: ${location}: ${message}`);
}

function sourceFile(srcDir, route) {
  const target = path.resolve(srcDir, `.${route}`);
  if (!target.startsWith(path.resolve(srcDir) + path.sep) && target !== path.resolve(srcDir))
    return null;
  return [target, path.join(target, 'index.html'), `${target}.html`].find((file) => {
    if (!existsSync(file) || !statSync(file).isFile()) return false;
    // Windows accepts case mismatches that production URLs do not.
    let directory = path.resolve(srcDir);
    for (const part of path.relative(srcDir, file).split(path.sep)) {
      if (!readdirSync(directory).includes(part)) return false;
      directory = path.join(directory, part);
    }
    return true;
  });
}

function resolveInternal(srcDir, route, seen = new Set(), renderedPages = {}) {
  if (Object.hasOwn(renderedPages, route)) return { html: renderedPages[route] };
  if (!route.endsWith('/') && Object.hasOwn(renderedPages, `${route}/`))
    return { html: renderedPages[`${route}/`] };
  const file = sourceFile(srcDir, route);
  if (file) return { file };
  if (seen.has(route)) return null;
  seen.add(route);
  const redirects = path.join(srcDir, '_redirects');
  if (!existsSync(redirects)) return null;
  for (const line of readFileSync(redirects, 'utf8').split(/\r?\n/)) {
    const [from, to] = line.trim().split(/\s+/);
    if (!from?.startsWith('/') || !to?.startsWith('/')) continue;
    const names = [];
    const pattern = from
      .split('/')
      .map((segment) => {
        if (segment === '*') {
          names.push('splat');
          return '(.*)';
        }
        if (segment.startsWith(':')) {
          names.push(segment.slice(1));
          return '([^/]+)';
        }
        return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      })
      .join('/');
    const match = route.match(new RegExp(`^${pattern}$`));
    if (!match) continue;
    let destination = to;
    names.forEach((name, i) => {
      destination = destination.replaceAll(`:${name}`, match[i + 1]);
    });
    return resolveInternal(srcDir, destination, seen, renderedPages);
  }
  return null;
}

export function validateHref(item, location, srcDir, renderedPages = {}, visible = true) {
  const href = item.href;
  if (href === undefined || href === '') {
    if (!visible) return;
    if (item.type !== 'dropdown') fail(location, 'enter a destination URL for this link.');
    if (item.external || item.newTab)
      fail(location, 'a destination is required for external/new-tab behavior.');
    return;
  }
  if (typeof href !== 'string' || /[\s<>"\\\u0000-\u001f\u007f]/.test(href)) {
    fail(location, 'URL contains unsafe characters; use an encoded, valid URL.');
  }
  const internal = href.startsWith('/') && !href.startsWith('//');
  if (!internal && !/^https?:\/\//i.test(href))
    fail(location, 'use a site path beginning with / or an http(s) URL.');
  let url;
  try {
    url = new URL(href, 'https://navigation.invalid');
  } catch {
    fail(location, 'enter a valid URL.');
  }
  if (url.username || url.password) fail(location, 'URLs must not include credentials.');
  if (Boolean(item.external) !== !internal)
    fail(
      location,
      'External link must match the destination (off for site paths, on for http(s) URLs).',
    );
  if (!internal) return;
  let route;
  let fragment;
  try {
    // Validate before URL normalization can discard dot segments.
    route = decodeURIComponent(href.split(/[?#]/)[0]);
    fragment = decodeURIComponent(url.hash.slice(1));
  } catch {
    fail(location, 'URL contains invalid percent encoding.');
  }
  if (
    /[\\\u0000-\u001f\u007f]/.test(route) ||
    route.startsWith('//') ||
    route.split('/').some((part) => part === '..' || part === '.' || part.startsWith('.')) ||
    /%[0-9a-f]{2}/i.test(route)
  )
    fail(location, 'unsafe or ambiguous internal path.');
  if (route.startsWith('/_') || route.includes('/_'))
    fail(location, 'link to a public route, not a private template.');
  if (!visible) return;
  const destination = resolveInternal(srcDir, route, new Set(), renderedPages);
  if (!destination)
    fail(
      location,
      `internal destination "${href}" does not exist in src/ or generated pages or _redirects.`,
    );
  if (fragment && (destination.html !== undefined || destination.file?.endsWith('.html'))) {
    const ids = [
      ...(destination.html ?? readFileSync(destination.file, 'utf8')).matchAll(
        /\bid\s*=\s*["']([^"']+)["']/g,
      ),
    ].map((match) => match[1]);
    if (!ids.includes(fragment))
      fail(location, `fragment "#${fragment}" does not exist in the destination page.`);
  }
}

export function validateNavigation(
  data,
  { srcDir = path.join(ROOT, 'src'), renderedPages = {} } = {},
) {
  if (
    !data ||
    typeof data !== 'object' ||
    Array.isArray(data) ||
    Object.keys(data).some((key) => key !== 'items')
  )
    fail('root', 'expected an object containing only items.');
  if (!Array.isArray(data.items) || !data.items.length)
    fail('items', 'add at least one navigation item.');
  const ids = new Set();
  function visit(items, depth, parent, ancestorVisible) {
    if (depth > 3) fail(parent, 'at most three navigation levels are supported.');
    items.forEach((item, index) => {
      const location = `${parent}[${index}]${typeof item?.label === 'string' ? ` (${item.label})` : ''}`;
      if (!item || typeof item !== 'object' || Array.isArray(item))
        fail(location, 'expected a menu item object.');
      for (const key of Object.keys(item))
        if (!keys.has(key)) fail(location, `unsupported field "${key}".`);
      if (typeof item.id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(item.id))
        fail(
          location,
          'a stable identifier using letters, numbers, hyphens or underscores is required.',
        );
      if (ids.has(item.id))
        fail(
          location,
          `duplicate identifier "${item.id}"; recreate the duplicate item in the CMS.`,
        );
      ids.add(item.id);
      if (typeof item.label !== 'string' || !item.label.trim())
        fail(location, 'enter a nonblank label.');
      if (/[<>\u0000-\u001f\u007f]/.test(item.label))
        fail(location, 'labels must be plain text, without HTML or control characters.');
      if (!types.has(item.type)) fail(location, 'type must be link, dropdown or cta.');
      for (const key of ['visible', 'external', 'newTab'])
        if (item[key] !== undefined && typeof item[key] !== 'boolean')
          fail(location, `${key} must be true or false.`);
      if (item.style !== undefined && item.style !== '' && item.style !== 'gold')
        fail(location, 'the only approved CTA style is gold.');
      if (item.type === 'cta' && item.style !== 'gold')
        fail(location, 'choose the gold CTA style.');
      const visible = ancestorVisible && item.visible !== false;
      validateHref(item, location, srcDir, renderedPages, visible);
      if (item.children !== undefined && !Array.isArray(item.children))
        fail(location, 'children must be a list.');
      const children = item.children || [];
      if (item.type === 'dropdown') {
        if (visible && !children.length) fail(location, 'dropdowns need at least one child.');
        if (visible && !children.some((child) => child?.visible !== false))
          fail(
            location,
            'a visible dropdown needs a visible child; hide the parent or show a child.',
          );
      } else if (children.length) fail(location, 'only dropdowns may contain children.');
      if (children.length) visit(children, depth + 1, `${location}.children`, visible);
    });
  }
  visit(data.items, 1, 'items', true);
  if (!data.items.some((item) => item.visible !== false))
    fail('items', 'keep at least one item visible.');
  return data;
}

export function loadNavigation(file = path.join(ROOT, 'navigation.json'), options = {}) {
  let data;
  try {
    data = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    fail('file', `cannot read JSON: ${error.message}`);
  }
  return validateNavigation(data, options);
}

export function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character],
  );
}

// Presentation compatibility for existing controls. Labels and URLs live only in JSON.
const legacy = {
  '8cbf0000-0000-4000-8000-000000000002': ['conference-2026', 'w-64'],
  '8cbf0000-0000-4000-8000-000000000005': ['conference-2026-program', 'w-56'],
  '8cbf0000-0000-4000-8000-000000000011': ['conference-2026-speakers', 'w-56'],
  '8cbf0000-0000-4000-8000-000000000017': ['involved', 'w-64'],
  '8cbf0000-0000-4000-8000-000000000020': ['innovation-day', 'w-64'],
  '8cbf0000-0000-4000-8000-000000000026': ['archive', 'w-56'],
  '8cbf0000-0000-4000-8000-000000000027': ['archive-2025', 'w-56'],
  '8cbf0000-0000-4000-8000-000000000030': ['about', 'w-64'],
  '8cbf0000-0000-4000-8000-000000000032': ['governance', 'w-64'],
};
const desktopTop =
  'header-nav-item-desktop px-2.5 py-2 text-pnsqc-slate hover:text-white transition-colors rounded-lg';
const desktopChild =
  'block px-4 py-2 text-sm text-pnsqc-slate hover:text-white hover:bg-pnsqc-gold/10 transition-colors';
const mobileTop =
  'header-nav-item-mobile px-3 py-2 text-pnsqc-slate hover:text-white transition-colors rounded-lg';
const mobileChild =
  'px-3 py-2 text-sm text-pnsqc-slate hover:text-white transition-colors rounded-lg hover:bg-white/5';

function chevron(sideways, id = '') {
  return `<svg${id ? ` id="${id}"` : ''} class="w-4 h-4${id ? ' transition-transform' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${sideways ? 'M9 5l7 7-7 7' : 'M19 9l-7 7-7-7'}" /></svg>`;
}

function anchor(item, classes, inner = escapeHtml(item.label), attributes = '') {
  return `<a href="${escapeHtml(item.href)}"${item.newTab ? ' target="_blank" rel="noopener noreferrer"' : ''} class="${classes}"${attributes}>${inner}</a>`;
}

function renderItem(item, mobile, depth) {
  if (item.visible === false) return '';
  const top = depth === 1;
  if (item.type === 'cta') {
    const classes = mobile
      ? 'header-cta-link mt-2 px-4 py-2 text-sm font-medium rounded-lg text-center transition-colors'
      : 'header-cta-link ml-2 px-4 py-2 text-sm font-semibold bg-pnsqc-gold text-pnsqc-navy rounded-lg hover:bg-pnsqc-gold-light transition-colors';
    return anchor(item, classes);
  }
  if (item.type === 'link')
    return anchor(item, mobile ? (top ? mobileTop : mobileChild) : top ? desktopTop : desktopChild);
  const [key, width] = legacy[item.id] || [`nav-${item.id}`, 'w-64'];
  const prefix = `${mobile ? 'mobile' : 'desktop'}-${key}`;
  const menuId = `${prefix}-submenu`;
  const attributes = ` id="${prefix}-toggle" data-nav-toggle aria-controls="${menuId}" aria-expanded="false"`;
  const label = escapeHtml(item.label);
  const children = item.children.map((child) => renderItem(child, mobile, depth + 1)).join('\n');
  if (mobile) {
    let trigger;
    if (item.href) {
      trigger = `<div class="${top ? 'header-nav-item-mobile ' : 'text-sm '}w-full flex items-center justify-between rounded-lg text-pnsqc-slate transition-colors">${anchor(item, 'flex-1 px-3 py-2 hover:text-white transition-colors rounded-l-lg hover:bg-white/5')}<button${attributes} class="px-3 py-2 hover:text-white transition-colors rounded-r-lg hover:bg-white/5" type="button" aria-label="Toggle ${label} menu">${chevron(false, `${prefix}-chevron`)}</button></div>`;
    } else {
      const classes = top
        ? 'header-nav-item-mobile w-full flex items-center justify-between px-3 py-2 text-pnsqc-slate hover:text-white transition-colors rounded-lg'
        : 'w-full flex items-center justify-between px-3 py-2 text-sm text-pnsqc-slate hover:text-white transition-colors rounded-lg hover:bg-white/5';
      trigger = `<button${attributes} type="button" class="${classes}"><span>${label}</span>${chevron(false, `${prefix}-chevron`)}</button>`;
    }
    return `<div data-nav-mobile-root>${trigger}<div id="${menuId}" data-nav-mobile-menu class="hidden ml-4 flex flex-col gap-1 mt-1">${children}</div></div>`;
  }
  const classes = top
    ? `${desktopTop} flex items-center gap-1`
    : 'w-full flex items-center justify-between px-4 py-2 text-sm text-pnsqc-slate hover:text-white hover:bg-pnsqc-gold/10 transition-colors';
  const inner = `${label}${chevron(!top)}`;
  const trigger = item.href
    ? anchor(item, classes, inner, attributes)
    : `<button type="button" class="${classes}"${attributes}>${inner}</button>`;
  const position = top ? 'absolute left-0 mt-0' : 'absolute left-full top-0 ml-1';
  const panelClasses = `${position} ${width} max-w-[calc(100vw-1rem)] opacity-0 invisible transition-all duration-200${top ? ' z-50' : ''}`;
  return `<div class="relative" ${top ? 'data-dropdown-root' : 'data-submenu-root'} data-nav-open="false">${trigger}<div id="${menuId}" class="${panelClasses}" ${top ? 'data-dropdown-menu' : 'data-submenu-menu'}><div class="${top ? 'mt-2 ' : ''}py-2 bg-pnsqc-blue border border-pnsqc-gold/20 rounded-lg shadow-xl">${children}</div></div></div>`;
}

export function renderNavigation(data, options) {
  validateNavigation(data, options);
  return {
    desktop: data.items.map((item) => renderItem(item, false, 1)).join('\n'),
    mobile: data.items.map((item) => renderItem(item, true, 1)).join('\n'),
  };
}
