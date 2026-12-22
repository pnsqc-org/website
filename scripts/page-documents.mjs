import { escapeHtml as e } from './navigation.mjs';
import { knownFields, plain, requireValue as check, safeUrl } from './content-validation.mjs';
import { identity } from './page-buttons.mjs';

export const documentList = {
  fields: ['documents', 'showCount', 'countLabel', 'introduction'],
  validate(block, context) {
    plain(block.introduction, 'document introduction', true, true);
    plain(block.countLabel, 'count label', true);
    check(
      block.showCount === undefined || typeof block.showCount === 'boolean',
      'invalid count visibility',
    );
    check(Array.isArray(block.documents ?? []), 'documents must be a list');
    for (const d of block.documents ?? []) {
      knownFields(
        d,
        ['id', 'visible', 'title', 'filename', 'description', 'url', 'file', 'label', 'newTab'],
        'document',
      );
      identity(d, context);
      const visible = context.visible !== false && d.visible;
      plain(d.title, 'document title', !visible);
      plain(d.description, 'document description', true, true);
      plain(d.filename, 'displayed filename', true);
      plain(d.label, 'document link label', true);
      check(d.newTab === undefined || typeof d.newTab === 'boolean', 'invalid document newTab');
      if (!visible && !d.url && !d.file) continue;
      check(Boolean(d.url) !== Boolean(d.file), 'choose one document URL or file');
      if (d.file) check(/^\/docs\/[^?#]+\.(pdf|docx|pptx)$/i.test(d.file), 'invalid document file');
      const url = d.file || d.url;
      check(
        typeof url === 'string' && /^(https?:\/\/|\/)/i.test(url),
        'invalid document destination',
      );
      safeUrl(url, { ...context, visible });
    }
  },
  render(b, c) {
    const docs = (b.documents ?? []).filter((d) => d.visible);
    const count =
      b.showCount === false
        ? ''
        : '<p class="mb-6 rounded-xl border border-pnsqc-gold/20 bg-pnsqc-gold/5 px-4 py-3 text-sm text-pnsqc-slate" data-document-count>' +
          docs.length +
          ' ' +
          e(b.countLabel || (docs.length === 1 ? 'document' : 'documents')) +
          '</p>';
    const rows = docs
      .map(
        (d) =>
          `<li class="rounded-lg border border-white/10 bg-white/5 p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div class="min-w-0 [overflow-wrap:anywhere]"><p class="font-semibold text-white">${e(d.title)}</p>${d.description ? '<p class="text-pnsqc-slate">' + e(d.description) + '</p>' : ''}${d.filename ? '<p class="text-sm text-white/60 font-mono">' + e(d.filename) + '</p>' : ''}</div><a class="button-gold-ghost inline-flex min-h-11 items-center justify-center rounded-lg border border-pnsqc-gold/40 px-3 py-2 text-sm font-medium" href="${e(d.file || d.url)}"${d.newTab ? ' target="_blank" rel="noopener noreferrer"' : ''}>${e(d.label || 'Open document')}<span class="sr-only"> — ${e(d.title)}</span></a></li>`,
      )
      .join('');
    return `<section class="mb-12">${c.heading(b)}${b.introduction ? '<p class="mb-6 text-pnsqc-slate">' + e(b.introduction) + '</p>' : ''}${count}${rows ? '<ul class="space-y-3 gold-readable-surface--tinted muted-secondary-surface">' + rows + '</ul>' : ''}</section>`;
  },
};
