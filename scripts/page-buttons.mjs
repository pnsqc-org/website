import { escapeHtml as e } from './navigation.mjs';
import {
  requireValue as check,
  plain,
  safeUrl,
  uuidPattern,
  knownFields,
} from './content-validation.mjs';
const sponsorArrow = `<svg
            class="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 5l7 7-7 7"
            />
          </svg>`;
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
  heroCyan:
    'inline-flex items-center gap-2 px-6 py-3 border border-pnsqc-cyan/50 bg-pnsqc-cyan/10 text-white font-medium rounded-lg hover:bg-pnsqc-cyan/20 transition-colors',
  heroGold:
    'inline-flex items-center gap-2 px-6 py-3 border border-pnsqc-gold/50 bg-pnsqc-gold/10 text-white font-medium rounded-lg hover:bg-pnsqc-gold/20 transition-colors',
  posterGold:
    'w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 border border-pnsqc-gold/50 bg-pnsqc-gold/10 text-white font-medium rounded-lg hover:bg-pnsqc-gold/20 transition-colors text-center',
  sponsorLink: 'inline-text-link inline-flex items-center gap-2 text-sm font-semibold',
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
const button = (b) =>
  b.visible
    ? `<a href="${e(b.file || b.url)}" class="${styles[b.style]}"${b.newTab ? ' target="_blank" rel="noopener noreferrer"' : ''}>${icon(b.icon)}${e(b.label)}${b.style === 'sponsorLink' ? sponsorArrow : ''}</a>`
    : '';
const buttons = (list) => (list || []).map(button).join('');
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

export { icons, icon, button, buttons, identity, approved, validateButton, validateButtons };
