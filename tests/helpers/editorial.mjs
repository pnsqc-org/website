// Independent sample records. Each call returns fresh, mutable data.
export function conference(year = 2026) {
  const deadline = (day) => year + '-' + day + 'T23:59:59-07:00';
  const feature = { pageUrl: '/', url: 'https://example.org/apply', status: 'promoted' };
  return {
    schemaVersion: 1,
    year,
    annualNumber: 12,
    status: 'upcoming',
    timezone: 'America/Los_Angeles',
    startDate: year + '-10-12',
    endDate: year + '-10-14',
    venue: {
      name: 'Hall',
      address: '1 Main',
      city: 'City',
      region: 'OR',
      postalCode: '97000',
      mapUrl: 'https://example.org/map',
    },
    cfp: { ...feature, status: 'closed' },
    poster: { ...feature, deadline: year + '-09-22', rollingUntilFull: true },
    registration: {
      ...feature,
      superEarlyBirdDeadline: deadline('06-30'),
      earlyBirdDeadline: deadline('09-15'),
      salesEndDate: year + '-10-11',
    },
    countdown: {
      visible: true,
      target: deadline('10-12'),
      initialLabel: 'Next',
      expiredText: 'Done',
      stages: [
        'registration.superEarlyBirdDeadline',
        'registration.earlyBirdDeadline',
        'countdown.target',
      ].map((target, i) => ({ target, id: 'stage-' + i, label: 'Stage ' + i + ':' })),
    },
  };
}
const image = '/images/brand/pnsqc-logo.jpg';
const group = (id) => ({ id, visible: true });
export function homepage() {
  const section = (type) => ({ ...group(type), type, heading: type });
  return {
    schemaVersion: 1,
    sections: [
      {
        ...group('hero'),
        type: 'hero',
        intro: 'Welcome',
        image,
        imageAlt: 'Logo',
        buttons: [
          {
            id: 'aa94aa40-06de-4b86-8181-39eb5c46117b',
            visible: true,
            label: 'Join',
            url: '/',
            style: 'cyan',
            newTab: false,
          },
        ],
      },
      {
        ...section('explore'),
        cards: ['One', 'Two', 'Three'].map((heading) => ({
          ...group(heading),
          heading,
          variant: 'gold',
          url: '/',
        })),
      },
      {
        ...section('recent-events'),
        fallbackImage: image,
        fallbackAlt: 'Event',
        contactText: 'Questions?',
        contactLabel: 'Contact',
        contactUrl: 'mailto:test@example.org',
      },
      { ...section('sponsors'), emptyText: 'Coming soon' },
      {
        ...section('newsletter'),
        archiveLabel: 'Archive',
        emailLabel: 'Email',
        buttonLabel: 'Join',
        message: 'Newsletter information',
      },
    ],
  };
}
export function navigation() {
  const link = (id, label, href = '/') => ({ id, label, type: 'link', href });
  const menu = (id, label, children) => ({ id, label, children, type: 'dropdown' });
  return {
    items: [
      link('home', 'Home'),
      menu('event', 'Event', [
        { ...link('hidden', 'Hidden', '/register/'), visible: false },
        link('partner', 'Sponsors'),
        menu('program', 'Program', [
          link('agenda', 'Schedule'),
          link('tracks', 'Track Descriptions'),
        ]),
        link('write', 'Contribute'),
      ]),
      menu('help', 'Participate', [link('join', 'Join')]),
      {
        ...menu('about', 'About', [
          link('board', 'Board & Organization'),
          menu('governance', 'Governance', [link('policy', 'Financial Policy')]),
        ]),
        href: '/about/',
      },
      link('news', 'News'),
      { ...link('cta', 'Register Now', '/register/'), type: 'cta', style: 'gold' },
    ],
  };
}
export const routes = { '/about/': '', '/about/contact/': '', '/register/': '' };
export function footer() {
  const link = (id, label = id) => ({
    ...group(id),
    label,
    destination: 'custom',
    url: '/',
    newTab: false,
    condition: 'always',
  });
  return {
    schemaVersion: 1,
    identity: {
      ...group('identity'),
      logo: image,
      logoAlt: 'Brand',
      logoUrl: '/',
      mission: 'About us',
    },
    conference: {
      ...group('conference'),
      headingSuffix: 'Conference',
      links: [
        { ...link('shared'), destination: 'home', url: '' },
        link('details'),
        link('topics', 'Track Descriptions'),
      ],
    },
    about: {
      ...group('about'),
      heading: 'Learn',
      links: [link('team'), link('mission'), link('contact')],
    },
    involved: {
      ...group('involved'),
      heading: 'Help',
      links: [{ ...link('posters', 'Submit a Poster Paper'), condition: 'poster-open' }],
    },
    social: {
      ...group('social'),
      label: 'Social',
      links: ['youtube', 'slack', 'meetup', 'linkedin', 'substack'].map((platform) => ({
        ...group(platform),
        platform,
        label: platform,
        accessibleLabel: 'Follow ' + platform,
        url: 'https://example.org/',
        newTab: true,
      })),
    },
    newsletter: {
      ...group('newsletter'),
      provider: 'substack',
      publicationUrl: 'https://newsletter.pnsqc.org',
      heading: 'Subscribe',
      description: 'News',
      buttonLabel: 'Subscribe',
      emailLabel: 'Email',
      placeholder: 'Email address',
      attribution: 'Newsletter',
      successMessage: 'Thanks!',
      failureMessage: 'Failed',
    },
    copyright: {
      ...group('copyright'),
      year: 2026,
      organization: 'Example Society',
      rights: 'All rights reserved',
    },
  };
}
