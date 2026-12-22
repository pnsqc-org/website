import { escapeHtml as e } from './navigation.mjs';
import {
  requireValue as check,
  knownFields,
  plain,
  validateImage,
  richText,
  safeUrl,
} from './content-validation.mjs';

// An unselected optional media group can round-trip through Pages CMS as {}.
function hasImage(image) {
  return (
    image !== undefined &&
    !(
      image &&
      typeof image === 'object' &&
      !Array.isArray(image) &&
      Object.keys(image).length === 0
    )
  );
}

export function validatePageHeader(header, context) {
  knownFields(
    header,
    ['style', 'eyebrow', 'subtitle', 'description', 'image', 'buttons', 'titlePrefix', 'details'],
    'page header',
  );
  check(
    ['split-logo', 'centered', 'plain', 'photo', 'campaign'].includes(header.style),
    'invalid page header style',
  );
  for (const key of ['eyebrow', 'subtitle', 'titlePrefix'])
    plain(header[key], `header ${key}`, true);
  if (header.details !== undefined) {
    check(Array.isArray(header.details), 'header details must be a list');
    header.details.forEach((detail) => plain(detail, 'header detail'));
  }
  if (header.description) richText(header.description, context);
  if (hasImage(header.image)) validateImage(header.image, context);
  if (header.buttons !== undefined) {
    check(Array.isArray(header.buttons), 'header buttons must be a list');
    for (const button of header.buttons) {
      knownFields(button, ['label', 'url', 'newTab'], 'header button');
      plain(button.label, 'header button label');
      safeUrl(button.url, context);
      check(typeof button.newTab === 'boolean', 'header button newTab must be boolean');
    }
  }
}
export function renderPageHeader(page, context) {
  const header = page.header;
  const picture = (cls) =>
    hasImage(header.image)
      ? `<img src="${e(header.image.src)}" alt="${e(header.image.alt)}" class="${cls}">`
      : '';
  let title = header.titlePrefix
    ? `<h1${page.titleAnchor ? ` id="${e(page.titleAnchor)}"` : ''} class="font-bold leading-tight mb-4"><span class="block text-2xl sm:text-3xl text-white tracking-wider mb-2">${e(header.titlePrefix)}</span> <span class="block text-4xl sm:text-5xl bg-gradient-to-r from-pnsqc-gold to-pnsqc-gold-light bg-clip-text text-transparent glow-text-gold pb-[0.14em]">${e(page.title.slice(header.titlePrefix.length).trim())}</span></h1>`
    : `<h1${page.titleAnchor ? ` id="${e(page.titleAnchor)}"` : ''} class="${header.style === 'centered' ? 'mt-3 text-3xl sm:text-4xl font-bold text-white' : header.style === 'campaign' ? 'text-4xl sm:text-6xl font-bold bg-gradient-to-r from-pnsqc-gold to-pnsqc-gold-light bg-clip-text text-transparent glow-text-gold' : 'mt-5 text-4xl sm:text-5xl font-bold bg-gradient-to-r from-pnsqc-gold to-pnsqc-gold-light bg-clip-text text-transparent'}">${e(page.title)}</h1>`;
  if (header.style === 'campaign' && header.titlePrefix)
    title = `<h1${page.titleAnchor ? ` id="${e(page.titleAnchor)}"` : ''} class="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight"><span class="bg-gradient-to-r from-pnsqc-gold to-pnsqc-gold-light bg-clip-text text-transparent">${e(header.titlePrefix)}</span> <br><span class="text-white">${e(page.title.slice(header.titlePrefix.length).trim())}</span></h1>`;
  const eyebrow = header.eyebrow
    ? `<p class="${header.style === 'split-logo' ? 'inline-flex items-center rounded-full border border-pnsqc-gold/20 bg-pnsqc-gold/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] gold-readable--strong' : 'text-pnsqc-gold text-sm font-semibold uppercase tracking-widest'}">${e(header.eyebrow)}</p>`
    : '';
  const subtitle = header.subtitle
    ? `<p class="mt-4 text-2xl font-semibold text-white">${e(header.subtitle)}</p>`
    : '';
  const description = header.description
    ? richText(header.description, context).replaceAll(
        '<p>',
        `<p class="mt-5 max-w-3xl ${['centered', 'campaign'].includes(header.style) ? 'mx-auto' : ''} text-lg leading-relaxed text-pnsqc-slate">`,
      )
    : '';
  const buttons = header.buttons?.length
    ? `<div class="mt-7 flex flex-wrap gap-4 ${['centered', 'campaign'].includes(header.style) ? 'justify-center' : ''}">${header.buttons.map((b, i) => `<a href="${e(b.url)}"${b.newTab ? ' target="_blank" rel="noopener noreferrer"' : ''} class="inline-flex items-center justify-center rounded-lg border ${i ? 'border-pnsqc-cyan/40 bg-pnsqc-cyan/10 text-white hover:bg-pnsqc-cyan/20' : 'border-pnsqc-gold/40 bg-pnsqc-gold/10 gold-readable--strong hover:bg-pnsqc-gold/20'} px-5 py-3 text-sm font-semibold transition-colors">${e(b.label)}</a>`).join('')}</div>`
    : '';
  if (header.style === 'split-logo')
    return `<div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-center"><div>${eyebrow}${title}${picture('mt-6 w-full max-w-xs rounded-lg border border-pnsqc-gold/20 bg-white/5 object-cover lg:hidden')}${subtitle}${description}${buttons}</div><div class="hidden overflow-hidden rounded-lg border border-pnsqc-gold/20 bg-white/5 lg:block">${picture('h-full w-full object-cover')}</div></div>`;
  return `<div class="${['centered', 'campaign'].includes(header.style) ? 'max-w-6xl mx-auto text-center' : ''}">${eyebrow}${title}${header.style === 'centered' ? '<div class="mt-4 mx-auto w-24 h-1 bg-gradient-to-r from-pnsqc-gold to-pnsqc-cyan rounded-full"></div>' : ''}${header.details?.length ? `<div class="mt-4 text-center text-pnsqc-cyan text-lg font-medium">${header.details.map((detail) => `<div>${e(detail)}</div>`).join('')}</div>` : ''}${subtitle}${description}${buttons}${picture('mt-8 w-full h-auto rounded-lg')}</div>`;
}
