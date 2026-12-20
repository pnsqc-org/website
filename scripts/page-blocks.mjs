import { readFileSync } from 'node:fs';
import { tableBlock } from './page-table.mjs';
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
const decorations = JSON.parse(readFileSync(new URL('./page-icons.json', import.meta.url), 'utf8'));
const icons = {
  none: '',
  document:
    'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  email:
    'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
  check: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  warning: 'M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
};
const styles = {
  text: 'inline-flex items-center gap-2 text-pnsqc-gold hover:text-pnsqc-gold-light transition-colors text-lg font-medium',
  inline: 'inline-text-link mt-4 inline-flex',
  gold: 'button-gold inline-flex items-center justify-center rounded-lg px-4 py-3 font-bold',
  outline:
    'button-gold-ghost inline-flex items-center justify-center rounded-lg border px-4 py-3 font-bold',
  cyan: 'inline-flex items-center justify-center rounded-lg border border-pnsqc-cyan/40 px-4 py-2 text-sm font-semibold text-white hover:bg-pnsqc-cyan/20 transition-colors',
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
    ? `<h${b.headingLevel || 2} id="${e(b.anchor || `heading-${b.id}`)}" class="${b.headingTone === 'gold' ? 'text-3xl font-bold text-pnsqc-gold mb-6' : cls}">${e(b.heading)}</h${b.headingLevel || 2}>`
    : '';
const intro = (b) =>
  `<div class="mb-6 max-w-3xl">${heading(b)}${b.introduction ? `<p class="text-pnsqc-slate text-lg leading-relaxed">${e(b.introduction)}</p>` : ''}</div>`;
const button = (b) =>
  b.visible
    ? `<a href="${e(b.file || b.url)}" class="${styles[b.style]}"${b.newTab ? ' target="_blank" rel="noopener noreferrer"' : ''}>${icon(b.icon)}${e(b.label)}</a>`
    : '';
const buttons = (list) => (list || []).map(button).join('');
const paragraph = (body, cls, options) =>
  !body?.trim()
    ? ''
    : `<div class="cms-formatted">${richText(body, options).replaceAll('<p>', `<p class="${cls}">`)}</div>`;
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
  knownFields(b, ['id', 'visible', 'label', 'url', 'file', 'style', 'icon', 'newTab'], 'button');
  identity(b, c);
  c = { ...c, visible: c.visible !== false && b.visible };
  plain(b.label, 'button label', !c.visible);
  if (c.visible || b.url || b.file)
    check(Boolean(b.url) !== Boolean(b.file), 'choose a link URL or document file');
  if (b.file)
    check(/^\/docs\/[^?#]+\.(?:pdf|docx|pptx)$/i.test(b.file), 'invalid document reference');
  if (c.visible || b.url || b.file) safeUrl(b.file || b.url, c);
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
          'body',
          'tone',
          'anchor',
          'decoration',
          'symbol',
        ]
      : [
          'id',
          'visible',
          'label',
          'description',
          'icon',
          'link',
          'email',
          'addressLines',
          'percentage',
        ],
    'entry',
  );
  identity(item, c);
  c = { ...c, visible: c.visible !== false && item.visible };
  plain(item[isCard ? 'title' : 'label'], 'entry title', isCard && !c.visible);
  plain(item.description, 'entry description', true, true);
  if (item.body) richText(item.body, c);
  if (item.decoration !== undefined)
    check(Object.hasOwn(decorations, item.decoration), 'unsupported decorative icon');
  if (item.symbol !== undefined) {
    plain(item.symbol, 'card symbol');
    check(item.symbol.length <= 16, 'card symbol is too long');
  }
  if (item.tone !== undefined)
    approved(item.tone, ['plain', 'gold', 'cyan', 'white'], 'entry tone');
  if (item.anchor !== undefined) {
    check(
      /^[a-z][a-z0-9-]*$/.test(item.anchor) &&
        !/^(?:main-content$|footer-|desktop-|mobile-|theme-)/.test(item.anchor),
      'invalid card anchor',
    );
    check(!c.anchors.has(item.anchor), 'duplicate anchor');
    c.anchors.add(item.anchor);
  }
  if (item.percentage !== undefined)
    check(
      Number.isFinite(item.percentage) && item.percentage >= 0 && item.percentage <= 100,
      'invalid percentage',
    );
  if (item.email !== undefined) {
    check(
      typeof item.email === 'string' &&
        /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(item.email),
      'invalid contact email',
    );
  }
  if (item.addressLines !== undefined) {
    check(
      Array.isArray(item.addressLines) && item.addressLines.length > 0,
      'postal address lines required',
    );
    item.addressLines.forEach((line) => plain(line, 'postal address line'));
  }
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
  table: tableBlock,
  'rich-text': {
    fields: ['body', 'presentation', 'links'],
    validate(b, c) {
      approved(
        b.presentation,
        [
          'intro',
          'intro-constrained',
          'panel',
          'prose',
          'notice',
          'announcement',
          'context',
          'section',
          'buttons',
          'quote',
        ],
        'text presentation',
      );
      check(
        (b.body === undefined || typeof b.body === 'string') &&
          (c.visible === false || b.body?.trim() || b.heading || b.links?.length),
        'text body, heading or links required',
      );
      if (b.body?.trim()) richText(b.body, c);
      validateButtons(b.links, c);
    },
    render(b, c) {
      b = { ...b, body: b.body || '' };
      if (b.presentation === 'buttons')
        return `${heading(b)}${b.body.trim() ? richText(b.body, c) : ''}<div class="my-8 flex flex-wrap justify-center gap-4">${buttons(b.links)}</div>`;
      if (b.presentation === 'quote')
        return `${heading(b)}${b.body.trim() ? `<div class="page-content p-6 border-l-4 border-pnsqc-gold bg-pnsqc-navy/50 rounded-r-lg">${richText(b.body, c)}</div>` : ''}${buttons(b.links)}`;
      if (b.presentation === 'section')
        return `${heading(b)}${b.body.trim() ? paragraph(b.body, 'text-pnsqc-slate text-lg leading-relaxed mb-6', c) : ''}${buttons(b.links)}`;
      if (b.presentation === 'context')
        return `<div class="mb-8 p-6 bg-pnsqc-blue/20 border border-pnsqc-gold/20 rounded-lg">${heading(b)}${paragraph(b.body, 'text-pnsqc-cyan leading-relaxed', c)}${buttons(b.links)}</div>`;
      if (b.presentation === 'announcement')
        return `<section class="mt-8 mb-8 p-5 bg-pnsqc-gold/10 border border-pnsqc-gold/40 rounded-2xl gold-readable-surface--tinted">${heading(b, 'text-xl sm:text-2xl font-bold text-white mb-3')}${paragraph(b.body, 'text-pnsqc-slate text-lg leading-relaxed mb-3', c)}${buttons(b.links)}</section>`;
      if (b.presentation === 'notice')
        return `<section class="mb-8">${heading(b, 'text-2xl font-bold text-white mb-4')}<div class="p-6 bg-pnsqc-blue/10 border border-pnsqc-gold/30 rounded-lg">${paragraph(b.body, 'text-pnsqc-slate leading-relaxed mb-3', c)}${buttons(b.links)}</div></section>`;
      if (b.presentation.startsWith('intro'))
        return `<div class="${b.presentation === 'intro' ? 'mb-12 mt-4' : 'mt-5 max-w-3xl'}">${heading(b)}${paragraph(b.body, 'text-pnsqc-slate text-lg leading-relaxed', c)}${buttons(b.links)}</div>`;
      if (b.presentation === 'panel')
        return `<section class="mb-12 content-panel">${heading(b, 'text-2xl font-bold text-white mb-4')}${paragraph(b.body, 'text-pnsqc-slate text-lg leading-relaxed', c)}${buttons(b.links)}</section>`;
      return `${b.heading ? `<h${b.headingLevel || 2} id="${e(b.anchor || `heading-${b.id}`)}">${e(b.heading)}</h${b.headingLevel || 2}>` : ''}${b.body.trim() ? richText(b.body, c) : ''}${buttons(b.links)}`;
    },
  },
  'call-to-action': {
    fields: ['description', 'buttons', 'tone'],
    validate(b, c) {
      if (b.description !== undefined && b.description !== '') richText(b.description, c);
      check(Array.isArray(b.buttons), 'buttons required');
      if (b.tone !== undefined) approved(b.tone, ['gold', 'cyan'], 'call to action tone');
      validateButtons(b.buttons, c);
    },
    render(b, c) {
      return `<section class="mb-12 p-6 ${b.tone === 'cyan' ? 'bg-pnsqc-cyan/10 border border-pnsqc-cyan/20' : 'bg-pnsqc-blue/10 border border-pnsqc-gold/30'} rounded-lg">${heading(b, 'text-2xl font-bold text-white mb-2')}${paragraph(b.description, 'text-pnsqc-slate text-lg leading-relaxed mb-4', c)}<div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap">${buttons(b.buttons)}</div></section>`;
    },
  },
  'card-grid': {
    fields: ['introduction', 'layout', 'cards'],
    validate(b, c) {
      approved(
        b.layout,
        ['grouped', 'panels', 'three', 'stacked', 'links', 'facts', 'notices'],
        'card layout',
      );
      plain(b.introduction, 'introduction', true, true);
      check(Array.isArray(b.cards), 'cards required');
      b.cards.forEach((i) => validateItem(i, c, true));
      if (b.layout === 'links')
        b.cards
          .filter((i) => i.visible && c.visible !== false)
          .forEach((i) => check(i.link, 'linked cards require a destination'));
    },
    render(b, c) {
      if (b.layout === 'notices')
        return `<section class="mb-8">${heading(b, 'text-2xl font-bold text-white mb-4')}<div class="space-y-4">${b.cards
          .filter((i) => i.visible)
          .map(
            (i) =>
              `<div class="p-6 bg-pnsqc-blue/10 ${i.tone === 'gold' ? 'border border-pnsqc-gold/30' : 'border'} rounded-lg"><div class="flex items-start gap-4"><div class="shrink-0 ${i.tone === 'gold' ? 'text-pnsqc-gold' : ''}">${icon(i.icon).replace('w-5 h-5', 'w-8 h-8')}</div><div><h3 class="text-xl font-semibold ${i.tone === 'gold' ? 'text-pnsqc-gold' : ''} mb-2">${e(i.title)}</h3>${paragraph(i.body || i.description, 'text-pnsqc-slate', c)}</div></div></div>`,
          )
          .join('')}</div></section>`;
      if (b.layout === 'facts')
        return `<section class="mt-14">${heading(b, 'text-2xl font-bold text-white')}<div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${b.cards
          .filter((i) => i.visible)
          .map(
            (i) =>
              `<div class="content-panel"><p class="text-sm font-semibold uppercase tracking-widest text-pnsqc-gold">${e(i.category || '')}</p><p class="mt-2 text-lg font-semibold text-white">${e(i.title)}</p>${paragraph(i.body || i.description, 'mt-2 text-sm leading-relaxed text-pnsqc-slate', c)}</div>`,
          )
          .join('')}</div></section>`;
      const grouped = b.layout === 'grouped';
      const cards = b.cards
        .filter((i) => i.visible)
        .map((i) => {
          if (b.layout === 'links' && i.link.visible)
            return `<a href="${e(i.link.file || i.link.url)}"${i.link.newTab ? ' target="_blank" rel="noopener noreferrer"' : ''} class="content-panel block hover:border-pnsqc-gold/40 transition-colors"><h3 class="text-lg font-semibold text-pnsqc-gold">${e(i.title)}</h3><p class="mt-2 text-sm leading-relaxed text-pnsqc-slate">${e(i.description || '')}</p></a>`;
          const category = i.categoryRef ? c.entries.get(i.categoryRef).label : i.category;
          return `<article class="${grouped ? '' : 'content-panel'} min-w-0">${image(i.image)}${i.symbol ? `<div class="text-3xl mb-3">${e(i.symbol)}</div>` : i.decoration ? decorations[i.decoration] : icon(i.icon)}${category ? `<p class="text-pnsqc-cyan text-sm font-medium mb-2">${e(category)}</p>` : ''}<h3${i.anchor ? ` id="${e(i.anchor)}"` : ''} class="${grouped ? 'text-lg font-semibold text-white mb-2' : i.tone === 'white' ? 'text-xl font-semibold text-white mb-3' : 'text-xl font-semibold text-pnsqc-gold mb-3'}">${e(i.title)}</h3>${i.body ? paragraph(i.body, 'text-pnsqc-slate leading-relaxed', c) : `<p class="${grouped ? '' : 'text-pnsqc-slate leading-relaxed'}">${e(i.description || '')}</p>`}${optionalLink(i.link)}</article>`;
        })
        .join('');
      return `<section class="mb-12 last:mb-0">${intro(b)}${grouped ? '<div class="content-panel">' : ''}<div class="${b.layout === 'three' ? 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3' : b.layout === 'stacked' ? 'grid gap-6' : grouped ? 'grid gap-x-8 gap-y-6 text-pnsqc-slate md:grid-cols-2' : 'grid gap-6 lg:grid-cols-2'}">${cards}</div>${grouped ? '</div>' : ''}</section>`;
    },
  },
  'information-list': {
    fields: ['introduction', 'presentation', 'entries'],
    validate(b, c) {
      approved(
        b.presentation,
        ['columns', 'facts', 'contacts', 'address', 'percentages', 'opportunities', 'topics'],
        'list presentation',
      );
      plain(b.introduction, 'introduction', true, true);
      check(Array.isArray(b.entries), 'entries required');
      b.entries.forEach((i) => validateItem(i, c, false));
      if (b.presentation === 'percentages')
        b.entries.forEach((i) =>
          check(
            i.percentage !== undefined && i.description === `${i.percentage}%`,
            'percentage and displayed value must agree',
          ),
        );
    },
    render(b) {
      const entries = b.entries.filter((i) => i.visible);
      if (b.presentation === 'topics')
        return `${heading(b)}<ul class="cms-topic-grid mt-5 grid gap-3 md:grid-cols-2">${entries.map((i, index) => `<li class="border-l-2 ${index % 4 === 0 || index % 4 === 3 ? 'border-pnsqc-gold/70' : 'border-pnsqc-cyan/70'} bg-pnsqc-blue/10 px-4 py-3 text-pnsqc-slate">${e(i.label)}</li>`).join('')}</ul>`;
      if (b.presentation === 'opportunities')
        return `${heading(b)}<ul class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">${entries.map((i) => `<li class="p-4 bg-pnsqc-navy border border-pnsqc-gold/20 rounded-lg flex items-center gap-3"><span class="gold-readable text-xl">★</span><span class="text-white font-medium">${e(i.label)}</span></li>`).join('')}</ul>`;
      if (b.presentation === 'percentages')
        return `<div class="mt-12 max-w-2xl mx-auto">${heading(b, 'text-xl font-bold text-white mb-4')}${entries.map((i, index) => `<div class="mb-4"><div class="flex justify-between text-sm mb-2"><span class="text-pnsqc-slate">${e(i.label)}</span><span class="gold-readable--tinted font-semibold">${e(i.description || '')}</span></div><div class="w-full bg-pnsqc-blue/20 rounded-full h-2"><div class="${['bg-pnsqc-gold', 'bg-pnsqc-cyan', 'bg-pnsqc-blue', 'bg-pnsqc-gold-light'][index % 4]} rounded-full h-2" style="width:${i.percentage}%"></div></div></div>`).join('')}</div>`;
      if (b.presentation === 'contacts')
        return `<section class="content-panel">${heading(b, 'text-2xl font-bold text-white mb-4')}<ul class="space-y-4 text-pnsqc-slate leading-relaxed">${entries.map((i) => `<li>${i.email ? `<a class="text-pnsqc-gold hover:text-pnsqc-gold-light transition-colors font-semibold" href="mailto:${e(i.email)}">${e(i.label)}</a>` : `<span class="font-semibold">${e(i.label)}</span>`}<br><span>${e(i.description || '')}</span>${optionalLink(i.link)}</li>`).join('')}</ul></section>`;
      if (b.presentation === 'address')
        return `<section class="content-panel">${heading(b, 'text-2xl font-bold text-white mb-4')}${entries.map((i) => `<address class="not-italic text-pnsqc-slate text-lg leading-relaxed"><div class="text-white font-semibold">${e(i.label)}</div>${(i.addressLines || []).map((line) => `<div>${e(line)}</div>`).join('')}</address>`).join('')}</section>`;
      if (b.presentation === 'facts')
        return `<section class="content-panel mt-6"><div class="grid gap-6 md:grid-cols-[minmax(0,1fr)_14rem] md:items-center"><div>${heading(b, 'text-2xl font-bold text-white')}${b.introduction ? `<p class="mt-3 leading-relaxed text-pnsqc-slate">${e(b.introduction)}</p>` : ''}</div><dl class="rounded-lg border border-pnsqc-gold/20 bg-pnsqc-gold/10 p-4">${entries.map((i) => `<div>${icon(i.icon)}<dt class="text-xs font-semibold uppercase tracking-widest text-white">${e(i.label)}</dt><dd class="mt-2 text-lg font-bold text-white">${e(i.description || '')}${optionalLink(i.link)}</dd></div>`).join('')}</dl></div></section>`;
      return `<section class="mb-12">${intro(b)}<div class="content-panel"><ul class="grid gap-x-8 gap-y-5 text-pnsqc-slate md:grid-cols-2">${entries.map((i) => `<li>${icon(i.icon)}<span class="block font-semibold text-pnsqc-gold">${e(i.label)}</span>${e(i.description || '')}${optionalLink(i.link)}</li>`).join('')}</ul></div></section>`;
    },
  },
  'image-and-text': {
    fields: ['description', 'image', 'placement', 'buttons', 'images', 'imageSize'],
    validate(b, c) {
      if (b.placement === 'gallery') {
        check(Array.isArray(b.images), 'gallery requires an image list');
        b.images.forEach((value) => {
          knownFields(value, ['src', 'alt', 'caption'], 'gallery image');
          validateImage({ src: value.src, alt: value.alt }, c);
          if (value.caption !== undefined) plain(value.caption, 'image caption', true);
        });
      } else if (c.visible !== false || b.image !== undefined) validateImage(b.image, c);
      if (b.imageSize !== undefined)
        approved(b.imageSize, ['full', 'content', 'portrait', 'flags', 'natural'], 'image size');
      if (b.description?.trim()) richText(b.description, c);

      approved(b.placement, ['left', 'right', 'standalone', 'gallery'], 'image placement');
      validateButtons(b.buttons, c);
    },
    render(b, c) {
      if (b.placement === 'gallery')
        return `${heading(b)}<div class="${b.imageSize === 'flags' ? 'flex flex-wrap justify-center gap-6 my-8' : 'grid gap-5 md:grid-cols-2 my-8'}">${b.images.map((value) => (b.imageSize === 'flags' ? `<img src="${e(value.src)}" alt="${e(value.alt)}" class="h-16 w-auto" loading="lazy">` : `<figure>${image(value)}${value.caption ? `<figcaption class="mt-2 text-center text-sm text-pnsqc-slate">${e(value.caption)}</figcaption>` : ''}</figure>`)).join('')}</div>${b.description?.trim() ? richText(b.description, c) : ''}${buttons(b.buttons)}`;
      if (b.placement === 'standalone')
        return `${heading(b)}<div class="${b.imageSize === 'content' ? 'w-full sm:w-3/4 mx-auto py-4' : b.imageSize === 'portrait' ? 'max-w-sm mx-auto' : ''}">${b.imageSize === 'natural' ? `<img src="${e(b.image.src)}" alt="${e(b.image.alt)}" class="max-w-full h-auto mx-auto rounded-lg" loading="lazy">` : image(b.image)}</div>${b.description?.trim() ? richText(b.description, c) : ''}${buttons(b.buttons)}`;
      return `<section class="my-12 grid gap-8 md:grid-cols-2 items-center"><div class="${b.placement === 'right' ? 'md:order-2' : ''}">${image(b.image)}</div><div>${heading(b)}${paragraph(b.description, 'text-pnsqc-slate text-lg leading-relaxed mb-4', c)}${buttons(b.buttons)}</div></section>`;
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
    const activeContext = { ...context, visible: b.visible && context.visible !== false };
    check(Object.hasOwn(blockRegistry, b.type), `unknown block type ${b.type}`);
    knownFields(
      b,
      [
        'id',
        'type',
        'visible',
        'heading',
        'headingLevel',
        'anchor',
        'linkTargets',
        'paired',
        'section',
        'surface',
        'sectionSpacing',
        'spaceBefore',
        'headingTone',
        ...blockRegistry[b.type].fields,
      ],
      b.type,
    );
    plain(
      b.heading,
      'heading',
      !b.visible ||
        context.visible === false ||
        ['rich-text', 'table', 'card-grid', 'information-list', 'image-and-text'].includes(b.type),
    );
    if (b.headingTone !== undefined) approved(b.headingTone, ['gold', 'white'], 'heading tone');
    if (b.paired !== undefined)
      check(typeof b.paired === 'boolean', 'paired layout must be boolean');
    if (b.section !== undefined)
      check(
        Number.isInteger(b.section) && b.section > 0,
        'section group must be a positive integer',
      );
    if (b.surface !== undefined)
      approved(b.surface, ['plain', 'blue', 'gradient-in', 'gradient-out'], 'section surface');
    if (b.sectionSpacing !== undefined)
      approved(b.sectionSpacing, ['compact', 'normal', 'large'], 'section spacing');
    if (b.spaceBefore !== undefined)
      approved(b.spaceBefore, ['compact', 'section'], 'block spacing');
    if (b.linkTargets !== undefined) {
      check(Array.isArray(b.linkTargets), 'link targets must be a list');
      for (const target of b.linkTargets) {
        knownFields(target, ['url', 'newTab'], 'link target');
        safeUrl(target.url, activeContext);
        check(typeof target.newTab === 'boolean', 'link target newTab must be boolean');
      }
    }
    if (b.headingLevel !== undefined) approved(b.headingLevel, [2, 3, 4, 5, 6], 'heading level');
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
    blockRegistry[b.type].validate(b, activeContext);
  }
}
export function renderBlocks(blocks, context) {
  if (context.sections) {
    const groups = [];
    for (const block of blocks.filter((b) => b.visible)) {
      const previous = groups.at(-1);
      if (block.section !== undefined && previous?.[0].section === block.section)
        previous.push(block);
      else groups.push([block]);
    }
    const surfaces = {
      plain: '',
      blue: 'bg-pnsqc-blue/10',
      'gradient-in': 'bg-gradient-to-b from-pnsqc-navy to-pnsqc-blue-dark/30',
      'gradient-out': 'bg-gradient-to-b from-pnsqc-blue-dark/30 to-pnsqc-navy',
    };
    const spacing = { compact: 'py-6', normal: 'py-12', large: 'py-16' };
    return groups
      .map(
        (group) =>
          `<section class="${spacing[group[0].sectionSpacing || 'normal']} ${surfaces[group[0].surface || 'plain']}"><div class="${context.narrow ? 'page-shell--narrow' : 'page-shell'} cms-page gold-readable-surface">${renderBlocks(group, { ...context, sections: false })}</div></section>`,
      )
      .join('\n');
  }
  let prose = false;
  let paired = false;
  let html = '';
  for (const b of blocks.filter((b) => b.visible)) {
    if (prose && paired !== Boolean(b.paired)) {
      html += '</article>\n';
      prose = false;
    }
    if (paired && !b.paired) html += '</div>\n';
    if (!paired && b.paired) html += '<div class="grid gap-6 md:grid-cols-2 my-10">\n';
    paired = Boolean(b.paired);
    const nextProse =
      !context.document &&
      !b.paired &&
      ['rich-text', 'table'].includes(b.type) &&
      b.presentation === 'prose';
    if (prose && !nextProse) html += '</article>\n';
    if (!prose && nextProse) html += '<article class="page-content mt-12">\n';
    const rendered = blockRegistry[b.type].render(b, { ...context, linkTargets: b.linkTargets });
    html +=
      (b.spaceBefore
        ? `<div class="${b.spaceBefore === 'section' ? 'mt-14' : 'mt-6'}">${rendered}</div>`
        : rendered) + '\n';
    prose = nextProse;
  }
  return html + (prose ? '</article>' : '') + (paired ? '</div>' : '');
}
