import fs from 'node:fs';
import p from 'node:path';
import assert from 'node:assert/strict';
import cp from 'node:child_process';
fs.mkdirSync('.cache', { recursive: true });
const temp = fs.mkdtempSync(p.resolve('.cache') + p.sep + 'archive-isolation-');
assert(
  p.dirname(temp) === p.resolve('.cache') && p.basename(temp).startsWith('archive-isolation-'),
);
const read = (f) => JSON.parse(fs.readFileSync(p.join(temp, f))),
  write = (f, value) => fs.writeFileSync(p.join(temp, f), JSON.stringify(value));
try {
  for (const x of [
    'build.mjs',
    'src',
    'scripts',
    'content',
    'site.config.json',
    'conference.config.json',
    'navigation.json',
    'footer.json',
    'homepage.json',
    'package.json',
  ])
    fs.cpSync(x, p.join(temp, x), { recursive: true });
  const build = () =>
    cp.execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        "globalThis.fetch=()=>{throw Error('Network disabled')};process.argv[1]=process.cwd()+'/build.mjs';await import('./build.mjs')",
      ],
      { cwd: temp, stdio: ['ignore', 'ignore', 'pipe'] },
    );
  build();
  const archive = 'dist/data/archive/2026/program.json',
    before = read(archive);
  const snapshot = () =>
    ['', 'at-a-glance/', 'keynotes/', 'workshops/', 'paper-presenters/'].map((slug) => {
      const html = fs.readFileSync(p.join(temp, 'dist/archive/2026', slug, 'index.html'), 'utf8');
      return html.match(/<main\b[\s\S]*?<\/main>/)[0];
    });
  const pages = snapshot();
  const conf = read('conference.config.json');
  fs.mkdirSync(p.join(temp, 'content/conferences'), { recursive: true });
  write('content/conferences/2026.json', conf);
  const next = JSON.parse(JSON.stringify(conf).replaceAll('2026', '2027'));
  next.annualNumber++;
  write('conference.config.json', next);
  fs.cpSync(p.join(temp, 'src/conference/2026'), p.join(temp, 'src/conference/2027'), {
    recursive: true,
  });
  for (const name of ['poster', 'author-resources', 'sponsors', 'tracks']) {
    const dir = p.join(temp, 'src/conference/2027', name);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      p.join(dir, 'index.html'),
      '<!-- meta\ntitle: Fixture - PNSQC\ndescription: Fixture\n-->\n<!doctype html><html><head></head><body><header></header><main>Fixture</main><footer></footer></body></html>',
    );
  }
  build();
  assert.deepEqual(read(archive), before);
  assert.deepEqual(snapshot(), pages);
  console.log('2027 isolated offline build passed');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
