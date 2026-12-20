import {
  footer as loadFooter,
  conference as loadConference,
  homepage,
  navigation as sampleNavigation,
  routes,
} from '../helpers/editorial.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { test } from 'vitest';
import { renderFooter, validateFooter } from '../../scripts/footer.mjs';
import { renderHomepage } from '../../scripts/homepage.mjs';
const options = { renderedPages: routes, navigation: sampleNavigation() };
const render = (f = loadFooter(), c = loadConference()) => renderFooter(f, c, options);
const doc = (html) => new JSDOM(html).window.document;
test('shared navigation destinations follow URL edits independently of navigation visibility', () => {
  const navigation = sampleNavigation();
  const f = loadFooter();
  const flatten = (items) => items.flatMap((item) => [item, ...flatten(item.children || [])]);
  const destination = flatten(navigation.items).find(
    (item) => item.id === f.conference.links[0].destination,
  );
  destination.href = '/about/contact/';
  destination.visible = false;
  const after = doc(renderFooter(f, loadConference(), { ...options, navigation }));
  assert.equal(
    after.querySelector('[data-footer-column="conference"] a').getAttribute('href'),
    '/about/contact/',
  );
  f.conference.links[0].destination = 'deleted-navigation-id';
  assert.throws(
    () => renderFooter(f, loadConference(), { ...options, navigation }),
    /missing navigation destination/,
  );
});

test('optional custom URLs can be omitted for shared destinations but are required for custom links', () => {
  const f = loadFooter();
  delete f.conference.links[0].url;
  assert.doesNotThrow(() => render(f));
  f.conference.links[0].destination = 'custom';
  assert.throws(() => render(f), /plain text/);
});

test('editors can add and remove links and social entries with correct icons and names', () => {
  const f = loadFooter();
  f.about.links.splice(0, 1);
  f.about.links.unshift({
    id: 'new-contact',
    label: 'Ask us',
    destination: 'custom',
    url: '/about/contact/',
    visible: true,
    newTab: true,
    condition: 'always',
  });
  f.social.links.splice(0, 2);
  f.social.links.unshift({
    id: 'new-youtube',
    platform: 'youtube',
    label: 'Videos',
    accessibleLabel: 'Watch PNSQC videos',
    url: 'https://www.youtube.com/@PNSQC',
    visible: true,
    newTab: true,
  });
  const after = doc(render(f));
  const about = after.querySelector('[data-footer-column="about"]');
  assert.equal(about.querySelector('a').textContent, 'Ask us');
  assert.equal(about.querySelectorAll('a').length, 3);
  assert.doesNotMatch(about.textContent, /About PNSQC/);
  const socials = after.querySelectorAll('[data-footer-section="social"] a');
  assert.equal(socials.length, 4);
  assert.equal(socials[0].getAttribute('aria-label'), 'Watch PNSQC videos');
  assert.equal(socials[0].title, 'Videos');
  assert.equal(socials[0].rel, 'noopener noreferrer');
  for (const [i, link] of f.social.links.entries()) {
    const icon = doc(
      readFileSync(
        new URL(`../../src/_partials/footer/icons/${link.platform}.svg`, import.meta.url),
        'utf8',
      ),
    ).querySelector('svg');
    assert.equal(socials[i].querySelector('svg').outerHTML, icon.outerHTML);
  }
});

test('all sections can be omitted and copyright copy can be edited safely', () => {
  const f = loadFooter();
  f.copyright.organization = 'Quality & Community';
  f.copyright.rights = 'Everyone welcome.';
  assert.match(
    doc(render(f)).querySelector('[data-footer-section="copyright"]').textContent,
    /Quality & Community\. Everyone welcome\./,
  );
  for (const value of Object.values(f)) if (typeof value === 'object') value.visible = false;
  const hidden = doc(render(f));
  assert.equal(
    hidden.querySelectorAll('a, input, button, [data-footer-section], [data-footer-column]').length,
    0,
  );
});

test('optional groups and long link collections render only configured content', () => {
  const f = loadFooter();
  delete f.newsletter;
  delete f.identity.mission;
  f.about.heading = 'Community & friends';
  f.about.links = Array.from({ length: 35 }, (_, i) => ({
    ...f.about.links[0],
    id: 'resource-' + i,
    label: 'Resource ' + i,
  }));
  const d = doc(render(f));
  assert.equal(d.querySelector('form'), null);
  assert.equal(
    d.querySelector('[data-footer-column="about"] h3').textContent.trim(),
    f.about.heading,
  );
  assert.deepEqual(
    [...d.querySelectorAll('[data-footer-column="about"] a')].map((a) => a.textContent.trim()),
    f.about.links.map((l) => l.label),
  );
});
test('newsletter is an atomic component with unchanged Substack form contract', () => {
  const after = doc(render());
  const form = after.querySelector('form');
  assert.equal(form.action, 'https://newsletter.pnsqc.org/api/v1/free?nojs=true');
  assert.equal(form.method, 'post');
  assert.equal(form.target, '_blank');
  assert.equal(form.querySelector('input').name, 'email');
  assert.equal(form.querySelector('input').type, 'email');
  assert.equal(form.querySelector('input').id, 'footer-newsletter-email');
  assert.ok(form.querySelector('input').required);
  const f = loadFooter();
  f.newsletter.visible = false;
  const hidden = doc(render(f));
  assert.equal(hidden.querySelector('[data-footer-section="newsletter"]'), null);
  assert.equal(hidden.querySelector('[data-substack-form]'), null);
  assert.equal(hidden.querySelector('[data-substack-msg]'), null);
  assert.equal(hidden.querySelectorAll('script[src="/js/substack-subscribe.js"]').length, 1);
  assert.ok(hidden.querySelector('[data-footer-section="copyright"]'));
});

test('columns, links and social links honor manual visibility and ordering', () => {
  const f = loadFooter();
  f.identity.visible = false;
  f.about.visible = false;
  f.conference.links.reverse();
  f.conference.links[1].visible = false;
  f.social.links.reverse();
  f.social.links[1].visible = false;
  const after = doc(render(f));
  assert.equal(after.querySelectorAll('[data-footer-column]').length, 2);
  assert.equal(
    after.querySelector('[data-footer-column="conference"] a').textContent.trim(),
    'Track Descriptions',
  );
  assert.equal(after.querySelectorAll('[data-footer-column="conference"] a').length, 2);
  assert.equal(
    after.querySelector('[data-footer-section="social"] a').getAttribute('aria-label'),
    'Follow substack',
  );
  assert.equal(after.querySelectorAll('[data-footer-section="social"] a').length, 4);
});

test('poster availability follows conference status, not dates, and manual hiding wins', () => {
  const f = loadFooter();
  const c = loadConference();
  assert.match(render(f, c), /Submit a Poster Paper/);
  c.poster.status = 'closed';
  assert.doesNotMatch(render(f, c), /Submit a Poster Paper/);
  c.poster.status = 'open';
  assert.match(render(f, c), /Submit a Poster Paper/);
  f.involved.links[0].visible = false;
  assert.doesNotMatch(render(f, c), /Submit a Poster Paper/);
  f.involved.links[0].visible = true;
  f.involved.links[0].condition = 'always';
  c.poster.status = 'closed';
  assert.match(render(f, c), /Submit a Poster Paper/);
});

test('conference heading derives its year while copyright remains independent', () => {
  const c = loadConference();
  const f = loadFooter();
  Object.assign(c, loadConference(2027));
  const after = doc(render(f, c));
  assert.equal(
    after.querySelector('[data-footer-column="conference"] h3').textContent.trim(),
    '2027 Conference',
  );
  assert.match(
    after.querySelector('[data-footer-section="copyright"]').textContent,
    /2026 Example Society/,
  );
});

test('escaped multiline copy, reordered links and new-tab attributes render safely', () => {
  const f = loadFooter();
  f.identity.mission = 'Quality & community\nEveryone is welcome';
  f.about.links[0].label = 'About "PNSQC" & friends';
  f.about.links[0].newTab = true;
  const after = doc(render(f));
  assert.equal(after.querySelector('[data-footer-column="identity"] p br').tagName, 'BR');
  const link = after.querySelector('[data-footer-column="about"] a');
  assert.equal(link.textContent, 'About "PNSQC" & friends');
  assert.equal(link.target, '_blank');
  assert.equal(link.rel, 'noopener noreferrer');
});

for (const [name, change] of [
  ['missing accessible name', (f) => delete f.newsletter.emailLabel],
  ['blank alt', (f) => (f.identity.logoAlt = ' ')],
  ['missing logo', (f) => (f.identity.logo = '/images/not-real.jpg')],
  ['unsafe logo destination', (f) => (f.identity.logoUrl = 'javascript:alert(1)')],
  [
    'unsafe link',
    (f) => Object.assign(f.about.links[0], { destination: 'custom', url: 'data:text/html,test' }),
  ],
  [
    'nonexistent link',
    (f) =>
      Object.assign(f.about.links[0], {
        destination: 'custom',
        url: '/missing-footer-destination/',
      }),
  ],
  [
    'bad fragment',
    (f) =>
      Object.assign(f.about.links[0], { destination: 'custom', url: '/#missing-footer-anchor' }),
  ],
  ['HTML injection', (f) => (f.newsletter.description = '<script>alert(1)</script>')],
  ['unknown field', (f) => (f.identity.html = 'test')],
  ['unknown icon', (f) => (f.social.links[0].platform = '../identity')],
  ['blank social accessible label', (f) => (f.social.links[0].accessibleLabel = ' ')],
  [
    'unsafe custom URL',
    (f) => {
      f.about.links[0].destination = 'custom';
      f.about.links[0].url = 'javascript:alert(1)';
    },
  ],
  [
    'injected success message',
    (f) => (f.newsletter.successMessage = '<img src=x onerror=alert(1)>'),
  ],
  ['duplicate ID', (f) => (f.about.id = f.identity.id)],
  ['missing visibility', (f) => delete f.social.visible],
  ['invalid condition', (f) => (f.involved.links[0].condition = 'tomorrow')],
  ['independent conference year', (f) => (f.conference.headingSuffix = '2028 Conference')],
  ['invalid copyright year', (f) => (f.copyright.year = '2026')],
  ['changed provider', (f) => (f.newsletter.provider = 'another')],
  ['changed endpoint', (f) => (f.newsletter.publicationUrl = 'https://example.com')],
  ['unknown shared reference', (f) => (f.about.heading = '{conference.badKey}')],
])
  test(`footer rejects ${name}`, () => {
    const f = loadFooter();
    change(f);
    assert.throws(() => validateFooter(f, loadConference(), options));
  });

test('rendered footer works beside the homepage form without duplicate IDs or real submissions', async () => {
  const dom = new JSDOM(`${renderHomepage(homepage(), loadConference())}${render()}`, {
    url: 'https://pnsqc.org/',
    runScripts: 'outside-only',
  });
  const document = dom.window.document;
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  const requests = [];
  dom.window.fetch = async (url, init) => {
    requests.push({ url, init });
    return {};
  };
  dom.window.eval(
    readFileSync(new URL('../../src/js/substack-subscribe.js', import.meta.url), 'utf8'),
  );
  const forms = [...document.querySelectorAll('[data-substack-form]')];
  assert.equal(forms.length, 2);
  const form = document.querySelector('footer form');
  form.querySelector('input').value = 'volunteer@example.com';
  form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, 'https://newsletter.pnsqc.org/api/v1/free');
  assert.equal(requests[0].init.method, 'POST');
  assert.equal(requests[0].init.body.get('email'), 'volunteer@example.com');
  assert.match(form.parentElement.querySelector('[data-substack-msg]').textContent, /Thanks!/);
  assert.equal(
    forms[0].parentElement.querySelector('[data-substack-msg]').textContent.trim(),
    'Newsletter information',
  );
  assert.equal(form.hasAttribute('target'), false);
  dom.window.close();
});

test('newsletter custom messages preserve loading, validation, failure and retry behavior', async () => {
  const f = loadFooter();
  f.newsletter.successMessage = 'Sent & ready';
  f.newsletter.failureMessage = 'Please try again later';
  const dom = new JSDOM(render(f), { url: 'https://pnsqc.org/', runScripts: 'outside-only' });
  let reject;
  let calls = 0;
  dom.window.fetch = () => {
    calls++;
    return new Promise((_, fail) => {
      reject = fail;
    });
  };
  dom.window.eval(
    readFileSync(new URL('../../src/js/substack-subscribe.js', import.meta.url), 'utf8'),
  );
  const form = dom.window.document.querySelector('form');
  const input = form.querySelector('input');
  const button = form.querySelector('button');
  const message = form.parentElement.querySelector('[data-substack-msg]');
  const submit = () => form.dispatchEvent(new dom.window.Event('submit', { cancelable: true }));
  submit();
  assert.equal(calls, 0);
  assert.match(message.textContent, /invalid/);
  input.value = 'tester@example.com';
  submit();
  assert.ok(input.disabled && button.disabled);
  reject(new Error('mock network failure'));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(message.textContent, f.newsletter.failureMessage);
  assert.equal(button.disabled, false);
  assert.equal(input.disabled, false);
  assert.equal(button.textContent.trim(), f.newsletter.buttonLabel);
  dom.window.fetch = async () => ({});
  submit();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(message.textContent, f.newsletter.successMessage);
  assert.equal(input.value, '');
  dom.window.close();
});
test('disabled groups may omit copy and defer destination lookup without unsafe URLs', () => {
  const f = loadFooter();
  f.newsletter = { id: 'disabled', visible: false };
  delete f.identity;
  f.about.visible = false;
  f.about.links[0].url = '/retired/';
  assert.doesNotMatch(render(f), /retired/);
  f.about.visible = true;
  assert.throws(() => render(f), /does not exist/);
  f.about.visible = false;
  f.about.links[0].url = 'javascript:bad';
  assert.throws(() => render(f));
});
test('empty groups and minimal newsletter render without placeholder content', () => {
  const f = loadFooter();
  delete f.social.links;
  delete f.about.links;
  for (const key of ['placeholder', 'description', 'attribution']) delete f.newsletter[key];
  const html = render(f);
  assert.doesNotMatch(html, /undefined/);
  const d = doc(html);
  assert.equal(d.querySelectorAll('[data-footer-column="about"] a').length, 0);
  assert.ok(d.querySelector('form label'));
});
