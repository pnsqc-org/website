import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml } from './navigation.mjs';
import {
  plain,
  resolveReferences,
  renderConferenceReferences,
  countdownStages,
} from './conference.mjs';

import {
  validateUrl,
  richText,
  knownFields,
  requireValue as check,
} from './content-validation.mjs';
import { buttons, validateButtons, identity } from './page-buttons.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
export const homepageFields = JSON.parse(
  readFileSync(new URL('./homepage-fields.json', import.meta.url), 'utf8'),
);
const template = (name) =>
  readFileSync(path.join(root, 'src/_partials/homepage', `${name}.html`), 'utf8').trimEnd();
const render = (html, values, raw = {}) =>
  html.replace(/\{\{([\w.]+)\}\}/g, (match, key) => {
    if (key.startsWith('conference.')) return match;
    if (Object.hasOwn(raw, key)) return raw[key];
    if (!Object.hasOwn(values, key)) throw new Error(`Template field missing: ${key}`);
    return escapeHtml(values[key]);
  });
// Source selection stays developer-owned and independent of the active conference.
const sponsorFeeds = new Map([[2026, 'https://api.meetinghand.com/api/events/pnsqc-2026']]);
const directory = (b) => b.type === 'sponsors' && b.presentation === 'directory';

function validateTiers(section, c) {
  check(Array.isArray(section.tiers ?? []), 'expected a list of sponsor tiers');
  const names = new Set();
  for (const tier of section.tiers ?? []) {
    knownFields(tier, ['id', 'visible', 'name', 'heading', 'size'], 'sponsor tier');
    identity(tier, c);
    const active = section.visible && tier.visible;
    if (active || tier.name) plain(tier.name, 'sponsor tier name');
    if (active || tier.heading) plain(tier.heading, 'sponsor tier heading');
    if (tier.size !== undefined) check(['S', 'M', 'L'].includes(tier.size), 'invalid sponsor size');
    if (active) {
      const key = tier.name.trim().replace(/\s+/g, ' ').toLowerCase();
      check(!names.has(key), 'duplicate sponsor tier');
      names.add(key);
    }
  }
}

export function validateTemplate(section, c, options) {
  const ids = options.ids;
  const id = (item, location) => {
    if (
      typeof item.id !== 'string' ||
      !/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(item.id) ||
      ids.has(item.id)
    )
      throw new Error(`${location}: unique stable ID required.`);
    ids.add(item.id);
  };
  const field = (value, rule, location, visible) => {
    if ((!visible || rule.required === false) && (value == null || value === '')) return;
    plain(value, location);
    if (!visible && rule.kind === 'text') return;
    const resolved = resolveReferences(value, c);
    if (rule.kind === 'emailUrl') {
      if (!/^mailto:[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(resolved))
        throw new Error(`${location}: enter a mailto email URL.`);
    } else if (['url', 'image'].includes(rule.kind)) {
      if (
        rule.kind === 'image' &&
        (!resolved.startsWith('/images/') || !/\.(jpg|jpeg|png|webp|gif)$/i.test(resolved))
      )
        throw new Error(`${location}: select a local image.`);
      validateUrl(resolved, location, { ...options, visible });
    }
  };
  const location = section.type;
  if (section.type === 'hero' && section.visible && section.image)
    plain(section.imageAlt, 'hero.imageAlt');
  if (typeof section.visible !== 'boolean')
    throw new Error(`${location}.visible: boolean required.`);
  const schema = homepageFields[section.type];
  for (const key of Object.keys(section))
    if (!['id', 'type', 'visible', ...Object.keys(schema)].includes(key))
      throw new Error(`${location}: unsupported field ${key}.`);
  for (const [key, rule] of Object.entries(schema)) {
    const value = section[key];
    if (rule.kind === 'sponsorMode')
      check(
        value === undefined || ['featured', 'directory'].includes(value),
        'invalid sponsor presentation',
      );
    else if (rule.kind === 'sponsorSource')
      check(sponsorFeeds.has(value ?? 2026), 'unsupported sponsor source year');
    else if (rule.kind === 'tiers') validateTiers(section, options);
    else if (directory(section) && key === 'heading' && !value) continue;
    else if (directory(section) && key === 'emptyText') {
      if (section.visible || value) richText(resolveReferences(value || '', c), options);
    } else if (rule.kind === 'buttons')
      validateButtons(resolveButtons(value, c), { ...options, visible: section.visible });
    else if (['cards', 'benefits'].includes(rule.kind)) {
      if (value === undefined) continue;
      if (!Array.isArray(value)) throw new Error(`${location}.${key}: expected a list.`);
      for (const item of value) {
        id(item, `${location}.${key}`);
        const keys =
          rule.kind === 'cards'
            ? ['id', 'visible', 'variant', 'url', 'eyebrow', 'heading', 'description', 'label']
            : ['id', 'text'];
        if (Object.keys(item).some((k) => !keys.includes(k)))
          throw new Error(`${location}.${key}: unsupported item field.`);
        if (rule.kind === 'cards') {
          if (
            !['gold', 'cyan', 'emerald', 'purple'].includes(item.variant) ||
            typeof item.visible !== 'boolean'
          )
            throw new Error('Card: supported variant and boolean visibility required.');
          for (const k of ['url', 'eyebrow', 'heading', 'description', 'label'])
            field(
              item[k],
              { kind: k === 'url' ? 'url' : 'text', required: k === 'url' || k === 'heading' },
              `${location}.${key}.${k}`,
              section.visible && item.visible,
            );
        } else field(item.text, { kind: 'text' }, `${location}.${key}.text`, section.visible);
      }
    } else field(value, rule, `${location}.${key}`, section.visible);
  }
}
export function renderTemplate(section, c, primary = false, context = {}) {
  const resolveValues = (values) =>
    Object.fromEntries(
      Object.entries(values)
        .filter(([, v]) => typeof v === 'string')
        .map(([k, v]) => [k, resolveReferences(v, c)]),
    );
  const countdown =
    section.type === 'hero' && primary && c.countdown.visible
      ? render(template('countdown'), {
          stages: JSON.stringify(countdownStages(c)),
          expiredText: resolveReferences(c.countdown.expiredText, c),
          initialLabel: c.countdown.initialLabel,
        })
      : '';
  const colors = ['bg-pnsqc-cyan', 'bg-purple-400', 'bg-emerald-400', 'bg-pnsqc-gold'];
  const raw = { buttons: buttons(resolveButtons(section.buttons, c)) };
  let source = template(section.type);
  if (section.type === 'sponsors') {
    const full = directory(section);
    raw.endpoint = escapeHtml(sponsorFeeds.get(section.sourceYear ?? 2026));
    raw.statusClass = full
      ? 'mx-auto mb-10 max-w-2xl text-center text-xl font-semibold text-white sm:text-2xl'
      : 'sr-only';
    raw.status = full ? 'Loading sponsors...' : '';
    if (full) {
      const empty = richText(resolveReferences(section.emptyText, c), context);
      raw.tiers = (section.tiers ?? [])
        .filter((t) => t.visible)
        .map((t) =>
          render(
            template('sponsor-tier'),
            { name: t.name, heading: resolveReferences(t.heading, c), size: t.size || 'M' },
            { empty },
          ),
        )
        .join('\n');
      const intro =
        (section.eyebrow ? '<p class="text-pnsqc-cyan">{{eyebrow}}</p>' : '') +
        (section.heading ? '<h2 class="text-2xl font-bold">{{heading}}</h2>' : '') +
        (section.description ? '<p>{{description}}</p>' : '');
      const help = section.helpText ? '<p>{{helpText}}</p>' : '';
      source = source.replace(
        '{{sponsorContent}}',
        '<div class="space-y-8" data-sponsor-tier-list>' +
          intro +
          '{{tiers}}' +
          help +
          (raw.buttons ? '<div class="flex flex-wrap gap-4">{{buttons}}</div>' : '') +
          '</div><div class="hidden" aria-hidden="true" data-sponsor-templates></div>',
      );
    } else source = source.replace('{{sponsorContent}}', () => template('sponsor-featured'));
  }
  if (['recent-events', 'sponsors', 'newsletter'].includes(section.type))
    source = source.replace(
      '{{heading}}',
      '<span id="heading-' + escapeHtml(section.id) + '">{{heading}}</span>',
    );
  if (section.type === 'hero' && !primary)
    source = source.replaceAll('<h1 ', '<h2 ').replaceAll('</h1>', '</h2>');
  if (section.type === 'newsletter' && !primary)
    source = source
      .replaceAll('for="email"', 'for="email-' + escapeHtml(section.id) + '"')
      .replaceAll('id="email"', 'id="email-' + escapeHtml(section.id) + '"');
  if (section.type === 'hero') {
    raw.countdown = countdown;
    raw.columns = section.image ? 'lg:grid-cols-2' : 'max-w-3xl mx-auto';
    raw.heroImage = section.image ? render(template('hero-image'), resolveValues(section)) : '';
  }
  if (section.type === 'explore')
    raw.cards = (section.cards ?? [])
      .filter((card) => card.visible)
      .map((card) =>
        render(template(`card-${card.variant}`), {
          eyebrow: '',
          description: '',
          label: '',
          ...resolveValues(card),
        }),
      )
      .join('\n');
  if (section.type === 'poster')
    raw.benefits = (section.benefits ?? [])
      .map((item, i) =>
        render(template('benefit'), {
          text: resolveReferences(item.text, c),
          color: colors[i % colors.length],
        }),
      )
      .join('\n');
  return renderConferenceReferences(
    render(
      source,
      {
        ...Object.fromEntries(
          Object.entries(homepageFields[section.type])
            .filter(([, rule]) => rule.required === false)
            .map(([key]) => [key, '']),
        ),
        ...resolveValues(section),
      },
      raw,
    ),
    c,
  );
}

function resolveButtons(list, c) {
  if (!Array.isArray(list)) return list;
  return list.map((b) => ({
    ...b,
    ...Object.fromEntries(
      ['label', 'url']
        .filter((k) => typeof b[k] === 'string')
        .map((k) => [k, resolveReferences(b[k], c)]),
    ),
  }));
}
