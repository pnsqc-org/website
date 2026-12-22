import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml, loadNavigation } from './navigation.mjs';
import { plain, resolveReferences, validateConference } from './conference.mjs';
import { validateUrl } from './homepage.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const partials = path.join(root, 'src/_partials/footer');
export const footerPlatforms = ['linkedin', 'youtube', 'meetup', 'slack', 'substack'];
const componentNames = [
  'identity',
  'conference',
  'involved',
  'about',
  'social',
  'newsletter',
  'copyright',
];
const template = (name) => readFileSync(path.join(partials, `${name}.html`), 'utf8').trim();
function fields(value, names, location, optional = []) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    names.some((name) => !optional.includes(name) && !Object.hasOwn(value, name)) ||
    Object.keys(value).some((name) => !names.includes(name))
  )
    throw new Error(`footer.json: ${location}: missing or unsupported fields.`);
}
export function loadFooter(file = path.join(root, 'footer.json')) {
  return JSON.parse(readFileSync(file, 'utf8'));
}
export function footerDestination(link, options = {}) {
  if (link.destination === 'custom') return link.url;
  const flatten = (items) => items.flatMap((item) => [item, ...flatten(item.children || [])]);
  const navigation = options.navigation || loadNavigation(undefined, options);
  const item = flatten(navigation.items).find((entry) => entry.id === link.destination);
  if (!item?.href)
    throw new Error(
      `footer.json: missing navigation destination ${link.destination}. Select another destination or Custom URL.`,
    );
  return item.href;
}
export function validateFooter(data, conference, options = {}) {
  options = { ...options, navigation: options.navigation || loadNavigation(undefined, options) };
  validateConference(conference);
  fields(data, ['schemaVersion', ...componentNames], 'root', componentNames);
  if (data.schemaVersion !== 1) throw new Error('footer.json: unsupported schema version.');
  const ids = new Set();
  const identity = (item, location) => {
    if (
      typeof item.id !== 'string' ||
      !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(item.id) ||
      ids.has(item.id)
    )
      throw new Error(`footer.json: ${location}: unique stable ID required.`);
    ids.add(item.id);
    if (typeof item.visible !== 'boolean')
      throw new Error(`footer.json: ${location}.visible: boolean required.`);
  };
  const text = (value, location) => {
    plain(value, `footer.json: ${location}`);
    resolveReferences(value, conference);
  };
  const url = (value, location, visible = true) => {
    text(value, location);
    validateUrl(resolveReferences(value, conference), `Footer ${location}`, {
      ...options,
      visible,
    });
  };
  const group = (key, keys) => {
    if (data[key] === undefined) return;
    const optional =
      data[key]?.visible === false
        ? keys
        : ['mission', 'description', 'placeholder', 'attribution', 'links'];
    fields(data[key], ['id', 'visible', ...keys], key, optional);
    identity(data[key], key);
    return data[key];
  };
  const brand = group('identity', ['logo', 'logoAlt', 'logoUrl', 'mission']);
  if (brand) {
    if (brand.visible || brand.logoAlt) text(brand.logoAlt, 'identity.logoAlt');
    if (brand.mission !== undefined && brand.mission !== '')
      text(brand.mission, 'identity.mission');
    if (brand.visible || brand.logo) {
      if (
        typeof brand.logo !== 'string' ||
        !/^\/images\/.+\.(jpg|jpeg|png|webp|gif)$/i.test(brand.logo)
      )
        throw new Error('footer.json: identity.logo: select an image from the media library.');
      url(brand.logo, 'identity.logo', brand.visible);
    }
    if (brand.visible || brand.logoUrl) url(brand.logoUrl, 'identity.logoUrl', brand.visible);
  }
  const links = (items, location, visible, social = false) => {
    if (!Array.isArray(items))
      throw new Error(`footer.json: ${location}: expected a list of links.`);
    for (const item of items) {
      fields(
        item,
        [
          'id',
          'visible',
          'label',
          'url',
          'newTab',
          ...(social ? ['platform', 'accessibleLabel'] : ['condition', 'destination']),
        ],
        location,
        social ? [] : ['url'],
      );
      identity(item, location);
      text(item.label, `${location}.label`);
      if (social) {
        text(item.accessibleLabel, `${location}.accessibleLabel`);
        url(item.url, `${location}.url`);
      } else {
        if (typeof item.destination !== 'string' || !item.destination)
          throw new Error(`footer.json: ${location}: destination and URL fields required.`);
        if (item.destination !== 'custom' && item.url != null && item.url !== '')
          throw new Error(`footer.json: ${location}: leave URL empty for a shared destination.`);
        url(footerDestination(item, options), `${location}.url`, visible && item.visible);
      }
      if (typeof item.newTab !== 'boolean')
        throw new Error(`footer.json: ${location}.newTab: boolean required.`);
      if (
        social
          ? !footerPlatforms.includes(item.platform)
          : !['always', 'poster-open', 'cfp-open', 'registration-open'].includes(item.condition)
      )
        throw new Error(
          `footer.json: ${location}: unsupported ${social ? 'platform' : 'visibility condition'}.`,
        );
      if (social && !/^https:\/\//.test(item.url))
        throw new Error('footer.json: social links require https URLs.');
    }
  };
  for (const key of ['conference', 'involved', 'about']) {
    const heading = key === 'conference' ? 'headingSuffix' : 'heading';
    const column = group(key, [heading, 'links']);
    if (!column) continue;
    if (column.visible || column[heading]) text(column[heading], `${key}.${heading}`);
    if (column.links !== undefined) links(column.links, `${key}.links`, column.visible);
    if (key === 'conference' && /\d{4}|\{conference\.year\}/.test(column.headingSuffix))
      throw new Error(
        'footer.json: conference heading suffix must not include a year; it is added automatically.',
      );
  }
  const social = group('social', ['label', 'links']);
  if (social?.visible || social?.label) text(social.label, 'social.label');
  if (social?.links !== undefined) links(social.links, 'social.links', social.visible, true);
  const newsletter = group('newsletter', [
    'provider',
    'publicationUrl',
    'heading',
    'description',
    'emailLabel',
    'placeholder',
    'buttonLabel',
    'attribution',
    'successMessage',
    'failureMessage',
  ]);
  if (
    (newsletter &&
      (newsletter.visible || newsletter.provider !== undefined) &&
      newsletter.provider !== 'substack') ||
    (newsletter &&
      (newsletter.visible || newsletter.publicationUrl !== undefined) &&
      newsletter.publicationUrl !== 'https://newsletter.pnsqc.org')
  )
    throw new Error(
      'footer.json: newsletter integration is maintained by the website team; keep the existing Substack provider and publication URL.',
    );
  for (const key of [
    'heading',
    'description',
    'emailLabel',
    'placeholder',
    'buttonLabel',
    'attribution',
    'successMessage',
    'failureMessage',
  ])
    if (
      newsletter?.[key] ||
      (newsletter?.visible && !['description', 'placeholder', 'attribution'].includes(key))
    )
      text(newsletter[key], `newsletter.${key}`);
  const copyright = group('copyright', ['year', 'organization', 'rights']);
  if (
    copyright &&
    (copyright.visible || copyright.year !== undefined) &&
    (!Number.isInteger(copyright.year) || copyright.year < 1980 || copyright.year > 2200)
  )
    throw new Error('footer.json: copyright.year: enter a year between 1980 and 2200.');
  if (copyright?.visible || copyright?.organization)
    text(copyright.organization, 'copyright.organization');
  if (copyright?.visible || copyright?.rights) text(copyright.rights, 'copyright.rights');
  return data;
}
export function footerLinkVisible(link, conference) {
  if (!link.visible) return false;
  if (link.condition === 'always') return true;
  const key = { 'poster-open': 'poster', 'cfp-open': 'cfp', 'registration-open': 'registration' }[
    link.condition
  ];
  return ['open', 'promoted'].includes(conference[key]?.status);
}
export function renderFooter(data, conference, options = {}) {
  options = { ...options, navigation: options.navigation || loadNavigation(undefined, options) };
  validateFooter(data, conference, options);
  const text = (value) => escapeHtml(resolveReferences(String(value), conference));
  const multiline = (value) => value.split(/\r?\n/).map(text).join('<br />');
  const render = (source, values, raw = {}) =>
    source.replace(/\{\{(\w+)\}\}/g, (_, key) => {
      if (Object.hasOwn(raw, key)) return raw[key];
      if (!Object.hasOwn(values, key)) throw new Error(`Footer template: missing ${key}`);
      return text(values[key]);
    });
  const target = (link) => (link.newTab ? ' target="_blank" rel="noopener noreferrer"' : '');
  const columns = [];
  if (data.identity?.visible)
    columns.push(
      render(template('identity'), data.identity, {
        mission: multiline(data.identity.mission ?? ''),
      }),
    );
  for (const key of ['conference', 'involved', 'about']) {
    const column = data[key];
    if (!column?.visible) continue;
    const heading =
      key === 'conference' ? `${conference.year} ${column.headingSuffix}` : column.heading;
    const list = (column.links ?? [])
      .filter((link) => footerLinkVisible(link, conference))
      .map(
        (link) =>
          `<li>${render(template('link'), { ...link, url: footerDestination(link, options) }, { target: target(link) })}</li>`,
      )
      .join('\n');
    columns.push(
      render(template('links'), { column: key, heading }).replace(
        '<!-- FOOTER_LINKS -->',
        () => list,
      ),
    );
  }
  const social = data.social?.visible
    ? render(template('social'), data.social).replace('<!-- FOOTER_SOCIAL_LINKS -->', () =>
        (data.social.links ?? [])
          .filter((link) => link.visible)
          .map((link) =>
            render(template('social-link'), link, { target: target(link) }).replace(
              '<!-- FOOTER_ICON -->',
              () =>
                readFileSync(path.join(partials, 'icons', `${link.platform}.svg`), 'utf8').trim(),
            ),
          )
          .join('\n'),
      )
    : '';
  const newsletter = data.newsletter?.visible
    ? render(
        template('newsletter'),
        {
          placeholder: '',
          attribution: '',
          ...data.newsletter,
          action: `${data.newsletter.publicationUrl}/api/v1/free?nojs=true`,
        },
        { description: multiline(data.newsletter.description ?? '') },
      )
    : '';
  const copyright = data.copyright?.visible ? render(template('copyright'), data.copyright) : '';
  return readFileSync(path.join(root, 'src/_partials/footer.html'), 'utf8')
    .replace(
      '{{gridClasses}}',
      [
        'hidden',
        'grid-cols-1',
        'grid-cols-2',
        'grid-cols-2 lg:grid-cols-3',
        'grid-cols-2 lg:grid-cols-4',
      ][columns.length],
    )
    .replace('<!-- FOOTER_COLUMNS -->', () => columns.join('\n'))
    .replace('<!-- FOOTER_SOCIAL -->', () => social)
    .replace('<!-- FOOTER_NEWSLETTER -->', () => newsletter)
    .replace('<!-- FOOTER_COPYRIGHT -->', () => copyright);
}
