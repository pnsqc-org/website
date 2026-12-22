import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { escapeHtml } from './navigation.mjs';

const configFile = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../conference.config.json',
);
export const get = (object, key) => key.split('.').reduce((value, part) => value?.[part], object);
function objectFields(value, keys, location, optional = []) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    keys.some((key) => !optional.includes(key) && !Object.hasOwn(value, key)) ||
    Object.keys(value).some((key) => !keys.includes(key))
  )
    throw new Error(`${location}: missing or unsupported fields.`);
}
function webUrl(value, location, internal = false) {
  plain(value, location);
  if (/[\s<>"\\\u0000-\u001f]/.test(value) || !(internal ? /^\/(?!\/)/ : /^https:\/\//).test(value))
    throw new Error(`${location}: use ${internal ? 'a public site path' : 'an https URL'}.`);
  const url = new URL(value, 'https://conference.invalid');
  if (url.username || url.password) throw new Error(`${location}: credentials are not allowed.`);
}
export function plain(value, location, optional = false) {
  if (
    typeof value !== 'string' ||
    (!optional && !value.trim()) ||
    /[<>\u0000-\u0008\u000b-\u001f]/.test(value)
  )
    throw new Error(`${location}: enter plain text, without HTML.`);
}
export function date(value, location, timestamp = false) {
  const pattern = timestamp
    ? /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00)$/
    : /^\d{4}-\d{2}-\d{2}$/;
  if (
    !pattern.test(value) ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(`${value.slice(0, 10)}T00:00:00Z`).toISOString().slice(0, 10) !== value.slice(0, 10)
  )
    throw new Error(
      `${location}: enter a real ISO date${timestamp ? ' and time with timezone offset' : ''}.`,
    );
}
export function validateConference(c) {
  const required = [
    'schemaVersion',
    'year',
    'annualNumber',
    'theme',
    'status',
    'startDate',
    'endDate',
    'timezone',
    'venue',
    'registration',
    'cfp',
    'poster',
    'countdown',
  ];
  if (
    !c ||
    Object.keys(c).some((k) => !required.includes(k)) ||
    required.some((k) => k !== 'theme' && !(k in c))
  )
    throw new Error('conference: unsupported or missing fields.');
  if (c.schemaVersion !== 1) throw new Error('conference.schemaVersion: unsupported version.');
  const venueKeys = ['name', 'address', 'city', 'region', 'postalCode', 'mapUrl'];
  objectFields(c.venue, venueKeys, 'venue', venueKeys);
  const active = (feature) => ['open', 'promoted'].includes(feature?.status);
  const destinations = (feature) => (active(feature) ? [] : ['pageUrl', 'url']);
  objectFields(
    c.registration,
    ['status', 'pageUrl', 'url', 'superEarlyBirdDeadline', 'earlyBirdDeadline', 'salesEndDate'],
    'registration',
    [
      ...destinations(c.registration),
      ...(!active(c.registration)
        ? ['superEarlyBirdDeadline', 'earlyBirdDeadline', 'salesEndDate']
        : []),
    ],
  );
  objectFields(c.cfp, ['status', 'deadline', 'pageUrl', 'url'], 'cfp', [
    'deadline',
    ...destinations(c.cfp),
  ]);
  objectFields(c.poster, ['status', 'deadline', 'rollingUntilFull', 'pageUrl', 'url'], 'poster', [
    ...destinations(c.poster),
    ...(c.poster?.rollingUntilFull || !active(c.poster) ? ['deadline'] : []),
  ]);
  objectFields(
    c.countdown,
    ['visible', 'target', 'initialLabel', 'expiredText', 'stages'],
    'countdown',
    c.countdown?.visible === false ? ['target', 'initialLabel', 'expiredText', 'stages'] : [],
  );
  for (const key of ['year', 'annualNumber'])
    if (!Number.isInteger(c[key]) || c[key] < 1)
      throw new Error(`conference.${key}: positive integer required.`);
  if (c.year < 2000 || c.year > 2200) throw new Error('conference.year: expected 2000–2200.');
  plain(c.theme ?? '', 'conference.theme', true);
  if (!['unspecified', 'upcoming', 'in-progress', 'completed'].includes(c.status))
    throw new Error('conference.status: invalid selection.');
  plain(c.timezone, 'timezone');
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: c.timezone });
  } catch {
    throw new Error('conference.timezone: invalid timezone.');
  }
  for (const key of ['startDate', 'endDate']) {
    date(c[key], key);
    if (!c[key].startsWith(String(c.year))) throw new Error(`${key}: must match conference year.`);
  }
  if (c.endDate < c.startDate) throw new Error('conference.endDate: must follow start date.');
  for (const key of ['name', 'address', 'city', 'region', 'postalCode', 'mapUrl'])
    if (c.venue[key] !== undefined) plain(c.venue[key], `venue.${key}`, true);
  for (const key of ['registration', 'cfp', 'poster']) {
    if (!['unspecified', 'promoted', 'open', 'closed'].includes(c[key]?.status))
      throw new Error(`${key}.status: invalid selection.`);
    if (active(c[key]) || c[key].pageUrl) webUrl(c[key].pageUrl, `${key}.pageUrl`, true);
    if (active(c[key]) || c[key].url) webUrl(c[key].url, `${key}.url`);
  }
  if (c.venue.mapUrl) webUrl(c.venue.mapUrl, 'venue.mapUrl');
  if (c.cfp.deadline) date(c.cfp.deadline, 'cfp.deadline');
  if (c.poster.deadline || (active(c.poster) && !c.poster.rollingUntilFull))
    date(c.poster.deadline, 'poster.deadline');
  if (typeof c.poster.rollingUntilFull !== 'boolean')
    throw new Error('poster.rollingUntilFull: boolean required.');
  for (const key of ['superEarlyBirdDeadline', 'earlyBirdDeadline'])
    if (active(c.registration) || c.registration[key])
      date(c.registration[key], `registration.${key}`, true);
  if (active(c.registration) || c.registration.salesEndDate)
    date(c.registration.salesEndDate, 'registration.salesEndDate');
  if (c.countdown.visible || c.countdown.target) date(c.countdown.target, 'countdown.target', true);
  const {
    superEarlyBirdDeadline: first,
    earlyBirdDeadline: second,
    salesEndDate: end,
  } = c.registration;
  if (
    (first && second && Date.parse(first) >= Date.parse(second)) ||
    (end && [first, second].some((value) => value && value.slice(0, 10) > end))
  )
    throw new Error('registration: deadlines must be chronological.');
  if (typeof c.countdown.visible !== 'boolean')
    throw new Error('countdown.visible: boolean required.');
  if (!c.countdown.visible) {
    for (const key of ['initialLabel', 'expiredText'])
      if (c.countdown[key] !== undefined) plain(c.countdown[key], key, true);
    if (c.countdown.stages === undefined) return c;
  }
  if (c.countdown.visible) plain(c.countdown.initialLabel, 'countdown.initialLabel');
  if (c.countdown.visible) plain(c.countdown.expiredText, 'countdown.expiredText');
  if (!Array.isArray(c.countdown.stages) || (c.countdown.visible && !c.countdown.stages.length))
    throw new Error('countdown.stages: at least one stage required.');
  const ids = new Set();
  let previous = -Infinity;
  for (const stage of c.countdown.stages) {
    objectFields(stage, ['id', 'target', 'label'], 'countdown stage');
    if (!stage.id || ids.has(stage.id))
      throw new Error('countdown.stages: unique stable IDs required.');
    ids.add(stage.id);
    plain(stage.label, 'countdown stage label');
    if (
      ![
        'registration.superEarlyBirdDeadline',
        'registration.earlyBirdDeadline',
        'countdown.target',
      ].includes(stage.target)
    )
      throw new Error('countdown stage: unsupported target.');
    if (!c.countdown.visible) continue;
    const current = Date.parse(get(c, stage.target));
    if (!Number.isFinite(current) || current <= previous)
      throw new Error('countdown stages: targets must be in chronological order.');
    previous = current;
  }
  return c;
}
export function loadConference(file = configFile) {
  return validateConference(JSON.parse(readFileSync(file, 'utf8')));
}
export function conferenceValues(c) {
  const long = (value) =>
    new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(
      new Date(`${value.slice(0, 10)}T12:00:00Z`),
    );
  const sameMonth = c.startDate.slice(0, 7) === c.endDate.slice(0, 7);
  const n = c.annualNumber;
  return {
    year: String(c.year),
    annualNumber: String(n),
    ordinal: n % 100 >= 11 && n % 100 <= 13 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th',
    location: [c.venue.city, c.venue.region].filter(Boolean).join(', '),
    dateRange: `${long(c.startDate)}–${sameMonth ? Number(c.endDate.slice(8)) : long(c.endDate)}, ${c.year}`,
    posterDeadline: c.poster.deadline ? long(c.poster.deadline) : undefined,
    posterUrl: c.poster.pageUrl,
    registrationUrl: c.registration.pageUrl,
    venueName: c.venue.name,
    venueAddress: c.venue.address,
    venuePostalCode: c.venue.postalCode,
    venueMapUrl: c.venue.mapUrl,
    registrationExternalUrl: c.registration.url,
    posterExternalUrl: c.poster.url,
    dateRangeHyphen: `${long(c.startDate)}-${sameMonth ? Number(c.endDate.slice(8)) : long(c.endDate)}, ${c.year}`,
    dateRangeNumeric: `${c.startDate.slice(5, 7)}/${c.startDate.slice(8)}/${c.year} - ${c.endDate.slice(5, 7)}/${c.endDate.slice(8)}/${c.year}`,
    superEarlyBirdDate: c.registration.superEarlyBirdDeadline
      ? long(c.registration.superEarlyBirdDeadline)
      : undefined,
    earlyBirdDate: c.registration.earlyBirdDeadline && long(c.registration.earlyBirdDeadline),
    earlyBirdDateShort:
      c.registration.earlyBirdDeadline &&
      long(c.registration.earlyBirdDeadline).replace('September', 'Sept'),
    pricingJson: JSON.stringify(pricingPeriods(c)),
  };
}
export function pricingPeriods(c) {
  const long = (value) =>
    new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(
      new Date(`${value.slice(0, 10)}T12:00:00Z`),
    );
  if (
    !c.registration.salesEndDate ||
    !c.registration.superEarlyBirdDeadline ||
    !c.registration.earlyBirdDeadline
  )
    return null;
  const periods = [
    [c.registration.superEarlyBirdDeadline, 'Super Early Bird', 320],
    [c.registration.earlyBirdDeadline, 'Early Bird', 160],
  ].map(([date, label, savings], index) => {
    const windowClose = long(date).replace('September', 'Sept');
    return {
      deadline: date,
      month: Number(date.slice(5, 7)) - 1,
      day: Number(date.slice(8, 10)),
      columnIndex: index + 1,
      label,
      ctaSuffix: `${label} pricing ends ${windowClose}`,
      savings,
      windowClose,
    };
  });
  return {
    periods,
    regular: {
      columnIndex: 3,
      label: 'Regular',
      ctaSuffix: `sales end ${long(c.registration.salesEndDate)}`,
      savings: 0,
      windowClose: long(c.registration.salesEndDate),
    },
  };
}
export function resolveReferences(value, c) {
  const values = conferenceValues(c);
  return value.replace(/\{conference\.([^{}]+)\}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw new Error(`Unknown conference reference: ${key}`);
    if (!values[key]) throw new Error(`Missing conference value for published reference: ${key}`);
    return values[key];
  });
}
export function renderConferenceReferences(html, c) {
  // Optional static consumers must not emit empty hrefs or advertise unavailable tiers.
  html = html.replace(
    /<!-- conference-if (registrationUrl|pricing) -->([\s\S]*?)<!-- conference-end -->/g,
    (_, kind, body) => {
      const enabled = kind === 'registrationUrl' ? c.registration.url : pricingPeriods(c);
      return enabled ? body : '';
    },
  );
  return html.replace(/\{\{conference\.([^{}]+)\}\}/g, (_, key) =>
    escapeHtml(resolveReferences(`{conference.${key}}`, c)),
  );
}
export function countdownStages(c) {
  return c.countdown.stages.map((stage) => {
    const deadline = get(c, stage.target);
    const label = resolveReferences(stage.label, c);
    return {
      deadline,
      label,
      timeText: new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(`${deadline.slice(0, 10)}T12:00:00Z`)),
      timeDateTime: deadline.slice(0, 10),
      srLabel: label.replace(/:$/, ''),
    };
  });
}
