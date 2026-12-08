import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml, validateNavigation } from './navigation.mjs';
import {
  loadConference,
  validateConference,
  plain,
  resolveReferences,
  renderConferenceReferences,
  countdownStages,
} from './conference.mjs';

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
export function validateUrl(
  value,
  location,
  { srcDir = path.join(root, 'src'), renderedPages = {}, deferHomepageFragments = false } = {},
) {
  if (deferHomepageFragments && value.startsWith('/#')) value = '/';
  validateNavigation(
    {
      items: [
        {
          id: 'validation-link',
          label: location,
          type: 'link',
          href: value,
          external: /^https?:\/\//i.test(value),
        },
      ],
    },
    { srcDir, renderedPages },
  );
}
export function validateHomepage(home, c, options = {}) {
  validateConference(c);
  if (
    !home ||
    home.schemaVersion !== 1 ||
    !Array.isArray(home.sections) ||
    Object.keys(home).some((k) => !['schemaVersion', 'sections'].includes(k))
  )
    throw new Error('homepage: expected schemaVersion 1 and sections.');
  const ids = new Set();
  const types = new Set();
  const id = (item, location) => {
    if (
      typeof item.id !== 'string' ||
      !/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(item.id) ||
      ids.has(item.id)
    )
      throw new Error(`${location}: unique stable ID required.`);
    ids.add(item.id);
  };
  const field = (value, rule, location) => {
    plain(value, location);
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
      validateUrl(resolved, location, options);
    }
  };
  for (const [i, section] of home.sections.entries()) {
    const location = `homepage.sections[${i}]`;
    if (!section || !Object.hasOwn(homepageFields, section.type) || types.has(section.type))
      throw new Error(`${location}: supported section type required, at most one of each.`);
    types.add(section.type);
    id(section, location);
    if (typeof section.visible !== 'boolean')
      throw new Error(`${location}.visible: boolean required.`);
    const schema = homepageFields[section.type];
    for (const key of Object.keys(section))
      if (!['id', 'type', 'visible', ...Object.keys(schema)].includes(key))
        throw new Error(`${location}: unsupported field ${key}.`);
    for (const [key, rule] of Object.entries(schema)) {
      const value = section[key];
      if (['cards', 'benefits'].includes(rule.kind)) {
        if (!Array.isArray(value) || !value.length || value.length > 12)
          throw new Error(`${location}.${key}: include 1–12 items.`);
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
              field(item[k], { kind: k === 'url' ? 'url' : 'text' }, `${location}.${key}.${k}`);
          } else field(item.text, { kind: 'text' }, `${location}.${key}.text`);
        }
      } else field(value, rule, `${location}.${key}`);
    }
  }
  if (home.sections[0]?.type !== 'hero' || home.sections[0].visible !== true)
    throw new Error('homepage: keep one visible hero first for the page heading.');
  for (const [label, url] of [
    ['venue.mapUrl', c.venue.mapUrl],
    ...['registration', 'cfp', 'poster'].flatMap((k) =>
      ['url', 'pageUrl'].map((f) => [`${k}.${f}`, c[k][f]]),
    ),
  ])
    validateUrl(url, label, options);
  return home;
}
export function renderHomepage(home, c) {
  const resolveValues = (values) =>
    Object.fromEntries(
      Object.entries(values)
        .filter(([, v]) => typeof v === 'string')
        .map(([k, v]) => [k, resolveReferences(v, c)]),
    );
  const countdown = c.countdown.visible
    ? render(template('countdown'), {
        stages: JSON.stringify(countdownStages(c)),
        expiredText: resolveReferences(c.countdown.expiredText, c),
        initialLabel: c.countdown.initialLabel,
      })
    : '';
  const colors = ['bg-pnsqc-cyan', 'bg-purple-400', 'bg-emerald-400', 'bg-pnsqc-gold'];
  return home.sections
    .filter((section) => section.visible)
    .map((section) => {
      const raw = {};
      if (section.type === 'hero') raw.countdown = countdown;
      if (section.type === 'explore')
        raw.cards = section.cards
          .filter((card) => card.visible)
          .map((card) => render(template(`card-${card.variant}`), resolveValues(card)))
          .join('\n');
      if (section.type === 'poster')
        raw.benefits = section.benefits
          .map((item, i) =>
            render(template('benefit'), {
              text: resolveReferences(item.text, c),
              color: colors[i % colors.length],
            }),
          )
          .join('\n');
      return renderConferenceReferences(
        render(template(section.type), resolveValues(section), raw),
        c,
      );
    })
    .join('\n\n');
}
export function loadHomepage(file = path.join(root, 'homepage.json')) {
  return JSON.parse(readFileSync(file, 'utf8'));
}
export function prepareHomepage(options = {}) {
  const conference = loadConference();
  const homepage = loadHomepage();
  // Validate before choosing template filenames; validate generated fragments again below.
  validateHomepage(homepage, conference, { ...options, deferHomepageFragments: true });
  const html = renderHomepage(homepage, conference);
  const renderedPages = { '/': html };
  validateHomepage(homepage, conference, {
    renderedPages: { ...options.renderedPages, ...renderedPages },
  });
  return { conference, homepage, html, renderedPages };
}
