// Archive routes own the structured program. Website Pages owns the editorial copy.
const sections = {
  'at-a-glance': 'Schedule',
  keynotes: 'Keynotes and invited speakers',
  workshops: 'Workshops',
  'paper-presenters': 'Paper presenters',
};

export function archiveSection(path, routes) {
  const match = /^\/archive\/(\d{4})\/([a-z-]+)\/$/.exec(path);
  if (!match || !Object.hasOwn(sections, match[2])) return null;
  const [, year, section] = match;
  const schedule = section === 'at-a-glance';
  const links = Object.entries(sections)
    .filter(([slug]) => !routes || Object.hasOwn(routes, '/archive/' + year + '/' + slug + '/'))
    .map(([slug, label]) =>
      slug === section
        ? `<span aria-current="page" class="font-semibold text-white">${label}</span>`
        : `<a class="inline-text-link" href="/archive/${year}/${slug}/">${label}</a>`,
    )
    .join('');
  const controls = schedule
    ? `
    <div data-program-schedule data-program-source="archive" data-program-year="${year}">
      <p class="text-center text-pnsqc-cyan" data-schedule-event-meta></p>
      <nav class="my-6 flex flex-wrap justify-center gap-3" aria-label="Jump to day" data-schedule-day-nav></nav>
      <div class="flex flex-wrap justify-center gap-2" role="group" aria-label="Time zone" data-schedule-timezone-toggle>
        <button type="button" data-timezone-option="local">My time zone</button>
        <button type="button" data-timezone-option="event">Pacific time</button>
      </div>
      <p class="mt-2 mb-6 text-center text-sm text-pnsqc-slate" data-schedule-timezone-label></p>
      ${year === '2026' ? '<details class="mx-auto mb-8 max-w-3xl"><summary class="cursor-pointer text-center">Conference room map</summary><img src="/images/events/conference/2026/university-place-map.jpg" alt="University Place conference room map" class="mt-4 w-full rounded-lg"></details>' : ''}
      <div class="space-y-12" data-schedule-root><p role="status">Loading schedule...</p></div>
      <div hidden data-schedule-templates></div>
    </div>`
    : `
    <div data-program-directory>
      <label class="mx-auto block max-w-xl text-sm font-semibold">Search this directory
        <input type="search" class="mt-2 w-full rounded-lg border border-pnsqc-slate bg-pnsqc-navy px-4 py-3 text-base text-white" data-archive-search>
      </label>
      <p class="mt-3 text-center text-pnsqc-slate" role="status" data-program-status>Loading program...</p>
      <div class="mt-10 space-y-16 [overflow-wrap:anywhere] md:max-lg:[&_.grid]:grid-cols-1" data-program-sections></div>
      <div hidden data-program-templates></div>
    </div>`;
  return {
    scripts: [
      'program-slugs',
      'program-data',
      'program-renderer',
      schedule ? 'program-schedule' : 'program-directory',
      'details-modal',
    ],
    html: `<section aria-label="${year} archived program" class="page-shell--wide gold-readable-surface pb-16"><nav class="mb-10 flex flex-wrap justify-center gap-x-6 gap-y-3" aria-label="${year} conference archive">${links}</nav>${controls}</section>`,
  };
}
