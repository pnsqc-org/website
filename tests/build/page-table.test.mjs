import { test } from 'vitest';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { JSDOM } from 'jsdom';
import { tableBlock } from '../../scripts/page-table.mjs';
import { richText } from '../../scripts/content-validation.mjs';
const context = () => ({ ids: new Set(), srcDir: new URL('../../src/', import.meta.url).pathname });
function example() {
  const columns = [
    { id: randomUUID(), label: 'Benefit' },
    { id: randomUUID(), label: 'Gold' },
  ];
  return {
    id: randomUUID(),
    visible: true,
    accessibleLabel: 'Sponsor benefits',
    presentation: 'comparison',
    showColumnHeadings: true,
    firstColumnIsRowHeader: true,
    columns,
    rows: [
      {
        id: randomUUID(),
        visible: true,
        cells: [
          { columnId: columns[0].id, body: 'Recognition' },
          { columnId: columns[1].id, body: '**Included**' },
        ],
      },
    ],
  };
}
test('tables retain associations when columns and cells reorder', () => {
  const block = example();
  block.columns.reverse();
  tableBlock.validate(block, context());
  const dom = new JSDOM(tableBlock.render(block, context()));
  assert.deepEqual(
    [...dom.window.document.querySelectorAll('thead th')].map((el) => el.textContent),
    ['Gold', 'Benefit'],
  );
  assert.deepEqual(
    [...dom.window.document.querySelectorAll('tbody tr > *')].map((el) => el.textContent),
    ['Included', 'Recognition'],
  );
  assert.equal(dom.window.document.querySelector('[role=region]').getAttribute('tabindex'), '0');
  assert.equal(dom.window.document.querySelectorAll('th[scope=col]').length, 2);
  dom.window.close();
});
test('tables allow empty cells, row removal, visibility and caption', () => {
  const block = example();
  block.caption = 'Existing caption';
  block.rows[0].cells[0].body = '';
  tableBlock.validate(block, context());
  assert.match(tableBlock.render(block, context()), /<caption>Existing caption<\/caption>/);
  delete block.rows[0].cells[0].body;
  tableBlock.validate(block, context());
  assert.doesNotThrow(() => tableBlock.render(block, context()));
  block.rows[0].visible = false;
  assert.doesNotMatch(tableBlock.render(block, context()), /Included/);
  block.rows = [];
  tableBlock.validate(block, context());
});

test('adding or deleting columns requires matching changes to every row', () => {
  const block = example(),
    column = { id: randomUUID(), label: 'Silver' };
  block.columns.push(column);
  assert.throws(() => tableBlock.validate(block, context()), /every column/);
  block.rows[0].cells.push({ columnId: column.id, body: 'Included' });
  tableBlock.validate(block, context());
  block.columns.pop();
  assert.throws(() => tableBlock.validate(block, context()), /every column/);
  block.rows[0].cells.pop();
  tableBlock.validate(block, context());
});
for (const [name, mutate] of [
  ['missing cell', (b) => b.rows[0].cells.pop()],
  ['missing column', (b) => (b.rows[0].cells[0].columnId = randomUUID())],
  ['duplicate column', (b) => (b.columns[1].id = b.columns[0].id)],
  ['duplicate cell', (b) => (b.rows[0].cells[1].columnId = b.columns[0].id)],
  ['invalid visibility', (b) => (b.rows[0].visible = 'yes')],
  ['unsafe content', (b) => (b.rows[0].cells[0].body = '<script>alert(1)</script>')],
  ['unsafe URL', (b) => (b.rows[0].cells[0].body = '[click](javascript:alert%281%29)')],
  ['injected heading', (b) => (b.columns[0].label = '<img src=x>')],
  ['unknown layout', (b) => (b.presentation = 'arbitrary-css')],
])
  test(`table rejects ${name}`, () => {
    const b = example();
    mutate(b);
    assert.throws(() => tableBlock.validate(b, context()));
  });
test('formatted text preserves ordered clause starts, strikeout and quotations', () => {
  const html = richText('4. Fourth clause\n5. Fifth clause\n\n~~Old date~~\n\n> A quotation.');
  assert.match(html, /<ol start="4">/);
  assert.match(html, /<s>Old date<\/s>/);
  assert.match(html, /<blockquote>/);
});
