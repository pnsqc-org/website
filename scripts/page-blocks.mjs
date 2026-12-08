import { readFileSync } from 'node:fs';
import { escapeHtml as e } from './navigation.mjs';
import {
  requireValue as check,
  plain,
  safeUrl,
  validateImage,
  richText,
  uuidPattern,
  knownFields,
} from './content-validation.mjs';

export const payments = JSON.parse(
  readFileSync(new URL('./payment-links.json', import.meta.url), 'utf8'),
);
const icons = {
  none: '',
  document:
    'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  email:
    'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
};
const styles = {
  text: 'inline-flex items-center gap-2 text-pnsqc-gold hover:text-pnsqc-gold-light transition-colors text-lg font-medium',
  inline: 'inline-text-link mt-4 inline-flex',
  gold: 'button-gold inline-flex items-center justify-center rounded-lg px-4 py-3 font-bold',
  outline:
    'button-gold-ghost inline-flex items-center justify-center rounded-lg border px-4 py-3 font-bold',
};
const icon = (name) =>
  icons[name]
    ? `<svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${icons[name]}"></path></svg>`
    : '';
const image = (value) =>
  value
    ? `<img class="w-full h-auto rounded-lg" src="${e(value.src)}" alt="${e(value.alt)}" loading="lazy">`
    : '';
const heading = (b, cls = 'text-2xl font-bold text-white mb-3') =>
  b.heading
    ? `<h2 id="${e(b.anchor || `heading-${b.id}`)}" class="${cls}">${e(b.heading)}</h2>`
    : '';
const intro = (b) =>
  `<div class="mb-6 max-w-3xl">${heading(b)}${b.introduction ? `<p class="text-pnsqc-slate text-lg leading-relaxed">${e(b.introduction)}</p>` : ''}</div>`;
const button = (b) =>
  b.visible
    ? `<a href="${e(b.url)}" class="${styles[b.style]}"${b.newTab ? ' target="_blank" rel="noopener noreferrer"' : ''}>${icon(b.icon)}${e(b.label)}</a>`
    : '';
const buttons = (list) => (list || []).map(button).join('');
const paragraph = (body, cls, options) =>
  richText(body, options).replaceAll('<p>', `<p class="${cls}">`);
const optionalLink = (link) => (link ? button(link) : '');

function identity(value, context) {
  check(value && uuidPattern.test(value.id), 'invalid permanent UUID');
  check(!context.ids.has(value.id), `duplicate identifier ${value.id}`);
  context.ids.add(value.id);
  check(typeof value.visible === 'boolean', `${value.id}: visibility must be boolean`);
}
function approved(value, values, label) {
  check(values.includes(value), `unsupported ${label}: ${value}`);
}
function validateButton(b, c) {
  knownFields(b, ['id', 'visible', 'label', 'url', 'style', 'icon', 'newTab'], 'button');
  identity(b, c);
  plain(b.label, 'button label');
  safeUrl(b.url, c);
  approved(b.style, Object.keys(styles), 'button style');
  check(typeof b.newTab === 'boolean', 'newTab must be boolean');
  if (b.icon) approved(b.icon, Object.keys(icons), 'icon');
}
function validateButtons(list, c) {
  if (list === undefined) return;
  check(Array.isArray(list), 'buttons must be an ordered list');
  list.forEach((b) => validateButton(b, c));
}
function validateItem(item, c, isCard) {
  knownFields(
    item,
    isCard
      ? [
          'id',
          'visible',
          'title',
          'description',
          'category',
          'categoryRef',
          'icon',
          'image',
          'link',
        ]
      : ['id', 'visible', 'label', 'description', 'icon', 'link'],
    'entry',
  );
  identity(item, c);
  plain(item[isCard ? 'title' : 'label'], 'entry title');
  plain(item.description, 'entry description', false, true);
  if (item.icon) approved(item.icon, Object.keys(icons), 'icon');
  if (item.image) validateImage(item.image, c);
  if (item.link) validateButton(item.link, c);
  if (item.category) plain(item.category, 'category');
  if (item.categoryRef) {
    check(!item.category, 'choose a category label or reference, not both');
    check(c.entries.has(item.categoryRef), `missing category reference ${item.categoryRef}`);
  }
}

export const blockRegistry = {
  'rich-text': {
    fields: ['body', 'presentation', 'links'],
    validate(b, c) {
      approved(
        b.presentation,
        ['intro', 'intro-constrained', 'panel', 'prose'],
        'text presentation',
      );
      richText(b.body, c);
      validateButtons(b.links, c);
    },
    render(b, c) {
      if (b.presentation.startsWith('intro'))
        return `<div class="${b.presentation === 'intro' ? 'mb-12 mt-4' : 'mt-5 max-w-3xl'}">${heading(b)}${paragraph(b.body, 'text-pnsqc-slate text-lg leading-relaxed', c)}${buttons(b.links)}</div>`;
      if (b.presentation === 'panel')
        return `<section class="mb-12 content-panel">${heading(b, 'text-2xl font-bold text-white mb-4')}${paragraph(b.body, 'text-pnsqc-slate text-lg leading-relaxed', c)}${buttons(b.links)}</section>`;
      return `${b.heading ? `<h2 id="${e(b.anchor || `heading-${b.id}`)}">${e(b.heading)}</h2>` : ''}${richText(b.body, c)}${buttons(b.links)}`;
    },
  },
  'call-to-action': {
    fields: ['description', 'buttons'],
    validate(b, c) {
      richText(b.description, c);
      check(Array.isArray(b.buttons), 'buttons required');
      validateButtons(b.buttons, c);
    },
    render(b, c) {
      return `<section class="mb-12 p-6 bg-pnsqc-blue/10 border border-pnsqc-gold/30 rounded-lg">${heading(b, 'text-2xl font-bold text-white mb-2')}${paragraph(b.description, 'text-pnsqc-slate text-lg leading-relaxed mb-4', c)}<div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap">${buttons(b.buttons)}</div></section>`;
    },
  },
  'card-grid': {
    fields: ['introduction', 'layout', 'cards'],
    validate(b, c) {
      approved(b.layout, ['grouped', 'panels'], 'card layout');
      plain(b.introduction, 'introduction', true, true);
      check(Array.isArray(b.cards), 'cards required');
      b.cards.forEach((i) => validateItem(i, c, true));
    },
    render(b, c) {
      const grouped = b.layout === 'grouped';
      const cards = b.cards
        .filter((i) => i.visible)
        .map((i) => {
          const category = i.categoryRef ? c.entries.get(i.categoryRef).label : i.category;
          return `<article class="${grouped ? '' : 'content-panel'} min-w-0">${image(i.image)}${icon(i.icon)}${category ? `<p class="text-pnsqc-cyan text-sm font-medium mb-2">${e(category)}</p>` : ''}<h3 class="${grouped ? 'text-lg font-semibold text-white mb-2' : 'text-xl font-semibold text-pnsqc-gold mb-3'}">${e(i.title)}</h3><p class="${grouped ? '' : 'text-pnsqc-slate leading-relaxed'}">${e(i.description)}</p>${optionalLink(i.link)}</article>`;
        })
        .join('');
      return `<section class="mb-12 last:mb-0">${intro(b)}${grouped ? '<div class="content-panel">' : ''}<div class="${grouped ? 'grid gap-x-8 gap-y-6 text-pnsqc-slate md:grid-cols-2' : 'grid gap-6 lg:grid-cols-2'}">${cards}</div>${grouped ? '</div>' : ''}</section>`;
    },
  },
  'information-list': {
    fields: ['introduction', 'presentation', 'entries'],
    validate(b, c) {
      approved(b.presentation, ['columns', 'facts'], 'list presentation');
      plain(b.introduction, 'introduction', true, true);
      check(Array.isArray(b.entries), 'entries required');
      b.entries.forEach((i) => validateItem(i, c, false));
    },
    render(b) {
      const entries = b.entries.filter((i) => i.visible);
      if (b.presentation === 'facts')
        return `<section class="content-panel mt-6"><div class="grid gap-6 md:grid-cols-[minmax(0,1fr)_14rem] md:items-center"><div>${heading(b, 'text-2xl font-bold text-white')}${b.introduction ? `<p class="mt-3 leading-relaxed text-pnsqc-slate">${e(b.introduction)}</p>` : ''}</div><dl class="rounded-lg border border-pnsqc-gold/20 bg-pnsqc-gold/10 p-4">${entries.map((i) => `<div>${icon(i.icon)}<dt class="text-xs font-semibold uppercase tracking-widest text-white">${e(i.label)}</dt><dd class="mt-2 text-lg font-bold text-white">${e(i.description)}${optionalLink(i.link)}</dd></div>`).join('')}</dl></div></section>`;
      return `<section class="mb-12">${intro(b)}<div class="content-panel"><ul class="grid gap-x-8 gap-y-5 text-pnsqc-slate md:grid-cols-2">${entries.map((i) => `<li>${icon(i.icon)}<span class="block font-semibold text-pnsqc-gold">${e(i.label)}</span>${e(i.description)}${optionalLink(i.link)}</li>`).join('')}</ul></div></section>`;
    },
  },
  'image-and-text': {
    fields: ['description', 'image', 'placement', 'buttons'],
    validate(b, c) {
      validateImage(b.image, c);
      richText(b.description, c);
      approved(b.placement, ['left', 'right'], 'image placement');
      validateButtons(b.buttons, c);
    },
    render(b, c) {
      return `<section class="my-12 grid gap-8 md:grid-cols-2 items-center"><div class="${b.placement === 'right' ? 'md:order-2' : ''}">${image(b.image)}</div><div>${heading(b)}<div class="page-content">${richText(b.description, c)}</div>${buttons(b.buttons)}</div></section>`;
    },
  },
  'payment-links': {
    fields: ['description', 'paymentGroup', 'explanation'],
    validate(b) {
      check(Object.hasOwn(payments, b.paymentGroup), 'invalid payment group');
      plain(b.description, 'description', true, true);
      plain(b.explanation, 'explanation', false, true);
    },
    render(b) {
      return `<section class="content-panel mt-12">${heading(b, 'text-2xl font-bold text-white')}${b.description ? `<p>${e(b.description)}</p>` : ''}<div class="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="group" aria-label="${e(b.heading)}">${payments[b.paymentGroup].map((p) => `<a href="${e(p.url)}" target="_blank" rel="noopener noreferrer" class="button-gold-ghost inline-flex min-h-12 items-center justify-center rounded-lg border border-pnsqc-gold/35 px-4 py-3 text-center text-base font-bold leading-tight hover:border-pnsqc-gold/55 focus-visible:border-pnsqc-gold/55" aria-label="${e(p.accessibleLabel)}">${e(p.label)}</a>`).join('')}</div><p class="mt-4 text-sm leading-relaxed text-pnsqc-slate">${e(b.explanation)}</p></section>`;
    },
  },
};

export function validateBlocks(blocks, context) {
  check(Array.isArray(blocks), 'blocks must be an ordered list');
  for (const b of blocks) {
    identity(b, context);
    check(Object.hasOwn(blockRegistry, b.type), `unknown block type ${b.type}`);
    knownFields(
      b,
      ['id', 'type', 'visible', 'heading', 'anchor', ...blockRegistry[b.type].fields],
      b.type,
    );
    plain(b.heading, 'heading', b.type === 'rich-text');
    if (b.anchor) {
      check(/^[a-z][a-z0-9-]*$/.test(b.anchor), 'invalid anchor');
      check(
        !/^(?:main-content$|footer-|desktop-|mobile-|theme-)/.test(b.anchor),
        'reserved shared anchor',
      );
    }
    if (b.heading) {
      const anchor = b.anchor || `heading-${b.id}`;
      check(!context.anchors.has(anchor), 'duplicate anchor');
      context.anchors.add(anchor);
    }
    blockRegistry[b.type].validate(b, context);
  }
}
export function renderBlocks(blocks, context) {
  let prose = false;
  let html = '';
  for (const b of blocks.filter((b) => b.visible)) {
    const nextProse = b.type === 'rich-text' && b.presentation === 'prose';
    if (prose && !nextProse) html += '</article>\n';
    if (!prose && nextProse) html += '<article class="page-content mt-12">\n';
    html += blockRegistry[b.type].render(b, context) + '\n';
    prose = nextProse;
  }
  return html + (prose ? '</article>' : '');
}
