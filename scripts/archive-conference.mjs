import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { parseArgs, isDeepStrictEqual } from 'node:util';
import { importYear } from './import-conference-archive.mjs';
import { loadEdition } from './conference-archive.mjs';

const flag = { type: 'boolean' };
const { values: args } = parseArgs({
  options: { year: { type: 'string' }, resume: flag, 'dry-run': flag, import: flag, verify: flag },
});
const { year } = args;
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
assert(
  /^20\d\d$/.test(year) && Object.values(args).filter((v) => v === true).length <= 1,
  'Use --year YYYY [--resume | --dry-run | --import | --verify]',
);
assert(read('scripts/meetinghand-fields.json')[year], 'Configure fields and workshop date first');
const dir = 'content/editions/' + year;
if (args['dry-run'] || args.verify) {
  const { archive, pending } = importYear(year, process.cwd(), true);
  const { edition, speakers, presentations, notes } = archive;
  console.log({
    people: speakers.length,
    talks: presentations.length,
    newAssets: pending.size,
    notes,
  });
  if (args.verify) {
    const program = loadEdition('content', year, 'src');
    const changes = [];
    function checkExtras(folder, expected) {
      for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
        if ((entry.isDirectory() || entry.name.endsWith('.json')) && !expected.has(entry.name))
          changes.push(folder + '/' + entry.name);
      }
    }
    checkExtras(dir + '/bios', new Set(speakers.map((s) => s.slug + '.json')));
    checkExtras('content/' + year, new Set(presentations.map((t) => t.slug)));
    function compare(file, expected) {
      if (
        !fs.existsSync(file) ||
        !isDeepStrictEqual(read(file), JSON.parse(JSON.stringify(expected)))
      )
        changes.push(file);
    }
    compare(dir + '/about.json', edition);
    for (const s of speakers) compare(dir + '/bios/' + s.slug + '.json', s);
    for (const t of presentations) compare('content/' + year + '/' + t.slug + '/about.json', t);
    compare('dist/data/archive/' + year + '/program.json', program);
    console.log('Published counts', program.speakers.length, program.presentations.length);
    assert(
      !changes.length && !pending.size,
      'Review differences from capture or build: ' + changes.join(', '),
    );
    console.log('Captured records and generated program verified.');
  }
} else if (args.import) importYear(year);
else {
  assert(!fs.existsSync(dir) && !fs.existsSync('content/' + year), 'Existing edition protected');
  execFileSync(
    process.execPath,
    ['scripts/export-meetinghand.mjs', year, ...(args.resume ? ['--resume'] : [])],
    { stdio: 'inherit' },
  );
}
