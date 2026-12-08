import { escapeHtml as escape } from './navigation.mjs';
import {
  requireValue as check,
  knownFields,
  plain,
  richText,
  uuidPattern,
} from './content-validation.mjs';

function identifier(value, context) {
  check(
    uuidPattern.test(value) && !context.ids.has(value),
    'invalid or duplicate table identifier',
  );
  context.ids.add(value);
}

export const tableBlock = {
  fields: [
    'caption',
    'accessibleLabel',
    'presentation',
    'columns',
    'rows',
    'firstColumnIsRowHeader',
    'showColumnHeadings',
  ],
  validate(block, context) {
    plain(block.caption, 'table caption', true);
    plain(block.accessibleLabel, 'table accessible label', Boolean(block.caption || block.heading));
    check(['prose', 'comparison'].includes(block.presentation), 'invalid table presentation');
    check(
      typeof block.firstColumnIsRowHeader === 'boolean',
      'table row-header setting must be boolean',
    );
    check(
      typeof block.showColumnHeadings === 'boolean',
      'table column-heading setting must be boolean',
    );
    check(Array.isArray(block.columns) && block.columns.length > 0, 'table requires columns');
    const columns = new Set();
    for (const column of block.columns) {
      knownFields(column, ['id', 'label'], 'table column');
      identifier(column.id, context);
      columns.add(column.id);
      plain(column.label, 'column label', !block.showColumnHeadings);
    }
    check(Array.isArray(block.rows), 'table requires an ordered row list');
    for (const row of block.rows) {
      knownFields(row, ['id', 'visible', 'cells'], 'table row');
      identifier(row.id, context);
      check(typeof row.visible === 'boolean', 'table row visibility must be boolean');
      check(
        Array.isArray(row.cells) && row.cells.length === columns.size,
        'table row must cover every column',
      );
      const seen = new Set();
      for (const cell of row.cells) {
        knownFields(cell, ['columnId', 'body'], 'table cell');
        check(
          columns.has(cell.columnId) && !seen.has(cell.columnId),
          'invalid or duplicate table column reference',
        );
        seen.add(cell.columnId);
        check(
          cell.body === undefined || typeof cell.body === 'string',
          'table cell text must be a string',
        );
        if (cell.body?.trim()) richText(cell.body, { ...context, inlineOnly: true });
      }
    }
  },
  render(block, context) {
    const name = block.caption || block.accessibleLabel || block.heading;
    const header = block.showColumnHeadings
      ? `<thead><tr>${block.columns.map((column) => `<th scope="col">${escape(column.label || '')}</th>`).join('')}</tr></thead>`
      : '';
    const rows = block.rows
      .filter((row) => row.visible)
      .map(
        (row) =>
          `<tr>${block.columns
            .map((column, index) => {
              const cell = row.cells.find((value) => value.columnId === column.id);
              const tag = index === 0 && block.firstColumnIsRowHeader ? 'th' : 'td';
              const body = cell.body?.trim()
                ? richText(cell.body, { ...context, inlineOnly: true }).replace(
                    /^<p>([\s\S]*)<\/p>$/,
                    '$1',
                  )
                : '';
              return `<${tag}${tag === 'th' ? ' scope="row"' : ''}>${body}</${tag}>`;
            })
            .join('')}</tr>`,
      )
      .join('');
    return `${block.heading ? `<h${block.headingLevel || 2} id="${escape(block.anchor || `heading-${block.id}`)}">${escape(block.heading)}</h${block.headingLevel || 2}>` : ''}<div class="cms-table-scroll" role="region" aria-label="${escape(name)}" tabindex="0"><table class="cms-table cms-table--${block.presentation}"${block.caption ? '' : ` aria-label="${escape(name)}"`}>${block.caption ? `<caption>${escape(block.caption)}</caption>` : ''}${header}<tbody>${rows}</tbody></table></div>`;
  },
};
