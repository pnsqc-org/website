import { randomUUID } from 'node:crypto';

export const block = (type, fields) => ({ id: randomUUID(), visible: true, type, ...fields });
export function sampleTrack() {
  const item = (fields) => ({ id: randomUUID(), visible: true, ...fields });
  const columns = Array.from({ length: 8 }, (_, i) => ({
    id: randomUUID(),
    label: 'Column ' + (i + 1),
  }));
  const entries = [item({ label: 'Hands-on testing' }), item({ label: 'Leadership' })];
  return item({
    order: 10,
    style: 'gold',
    name: 'Workshop track',
    summary: 'Overview',
    topics: ['Community'],
    blocks: [
      block('rich-text', { presentation: 'prose', body: 'For **everyone**.' }),
      block('rich-text', { presentation: 'prose', body: 'A second paragraph.' }),
      block('information-list', { heading: 'Topics', presentation: 'bullets', entries }),
      block('image-and-text', {
        heading: 'Location',
        placement: 'left',
        description: 'Meet in the main hall.',
        image: { src: '/images/brand/pnsqc-logo.jpg', alt: 'Conference logo' },
      }),
      block('call-to-action', {
        heading: 'Participate',
        buttons: [
          item({ label: 'Visit the conference website', url: '/', newTab: false, style: 'gold' }),
        ],
      }),
      block('table', {
        heading: 'Schedule',
        presentation: 'comparison',
        columns,
        firstColumnIsRowHeader: false,
        showColumnHeadings: true,
        rows: [
          item({
            cells: columns.map((col, i) => ({ columnId: col.id, body: 'Session ' + (i + 1) })),
          }),
        ],
      }),
      block('card-grid', {
        heading: 'Examples',
        layout: 'three',
        cards: [
          item({ title: 'First example', categoryRef: entries[0].id }),
          item({ title: 'Another example', image: {}, link: {} }),
        ],
      }),
    ],
  });
}
