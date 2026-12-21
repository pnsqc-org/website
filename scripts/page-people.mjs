import { readFileSync, existsSync } from 'node:fs';
import { escapeHtml as e } from './navigation.mjs';
import {
  knownFields,
  plain,
  requireValue as check,
  safeUrl,
  validateImage,
  richText,
} from './content-validation.mjs';
import { identity } from './page-buttons.mjs';

function referencedBio(slug) {
  if (!slug) return '';
  check(
    typeof slug === 'string' && /^[\p{L}0-9]+(?:-[\p{L}0-9]+)*$/u.test(slug),
    'invalid biography reference',
  );
  const file = new URL('../content/bios/' + slug + '/about.json', import.meta.url);
  check(existsSync(file), 'missing biography ' + slug);
  const record = JSON.parse(readFileSync(file, 'utf8'));
  check(record.slug === slug && typeof record.bio === 'string', 'invalid biography record ' + slug);
  return record.bio;
}
const hasPhoto = (p) => p.photo && Object.keys(p.photo).length > 0;

export const peopleCards = {
  fields: ['people', 'presentation', 'introduction', 'closing'],
  validate(b, c) {
    check(
      ['profiles', 'roster'].includes(b.presentation ?? 'profiles'),
      'unknown people presentation',
    );
    check(Array.isArray(b.people ?? []), 'people must be a list');
    for (const k of ['introduction', 'closing']) plain(b[k], k, true, true);
    for (const p of b.people ?? []) {
      knownFields(
        p,
        [
          'id',
          'visible',
          'name',
          'role',
          'title',
          'affiliation',
          'photo',
          'bioRef',
          'biography',
          'url',
          'label',
        ],
        'person',
      );
      identity(p, c);
      const active = { ...c, visible: c.visible !== false && p.visible };
      plain(p.name, 'person name', !active.visible);
      for (const k of ['role', 'title', 'affiliation', 'label', 'bioRef']) plain(p[k], k, true);
      if (p.photo !== undefined) {
        knownFields(p.photo, ['src', 'alt'], 'photo');
        if (hasPhoto(p)) validateImage(p.photo, active);
      }
      referencedBio(p.bioRef);
      if (p.biography !== undefined && p.biography !== '') richText(p.biography, active);
      if (p.url) safeUrl(p.url, active);
    }
  },
  render(b, c) {
    const roster = b.presentation === 'roster';
    const tag = 'h' + Math.min(6, b.heading ? (b.headingLevel || 2) + 1 : 2);
    const people = (b.people ?? [])
      .filter((p) => p.visible)
      .map((p) => {
        const role = [p.role, p.title, p.affiliation].filter(Boolean).map(e).join(', ');
        const name = roster
          ? '<strong class="text-white">' + e(p.name) + '</strong>' + (role ? ', ' + role : '')
          : `<${tag} class="text-xl font-semibold text-pnsqc-gold">${e(p.name)}</${tag}>${role ? '<p class="text-pnsqc-cyan text-sm font-medium mb-4">' + role + '</p>' : ''}`;
        const photo = hasPhoto(p)
          ? `<img class="w-32 h-32 rounded-lg object-cover shrink-0" src="${e(p.photo.src)}" alt="${e(p.photo.alt)}" loading="lazy">`
          : '';
        const bio = p.biography
          ? richText(p.biography, c)
          : e(referencedBio(p.bioRef))
              .split(/\n\s*\n/)
              .filter(Boolean)
              .map((t) => '<p>' + t + '</p>')
              .join('');
        const link = p.url
          ? `<a class="inline-text-link" href="${e(p.url)}">${e(p.label || p.name)}</a>`
          : '';
        const content =
          photo +
          '<div class="min-w-0 [overflow-wrap:anywhere]">' +
          name +
          (bio
            ? '<div class="cms-formatted space-y-4 text-pnsqc-slate leading-relaxed">' +
              bio +
              '</div>'
            : '') +
          link +
          '</div>';
        return roster
          ? '<li>' + content + '</li>'
          : '<article class="content-panel flex flex-col md:flex-row items-start gap-6">' +
              content +
              '</article>';
      })
      .join('');
    const copy = (t) =>
      t ? '<p class="text-pnsqc-slate text-lg leading-relaxed">' + e(t) + '</p>' : '';
    const list = roster
      ? '<ul class="list-disc pl-6 space-y-1 text-pnsqc-slate text-lg">' + people + '</ul>'
      : '<div class="space-y-8">' + people + '</div>';
    return `<section class="mb-12 space-y-6 ${roster ? 'p-6 bg-pnsqc-blue/20 border border-pnsqc-gold/20 rounded-lg' : ''}">${c.heading(b)}${copy(b.introduction)}${people ? list : ''}${copy(b.closing)}</section>`;
  },
};
