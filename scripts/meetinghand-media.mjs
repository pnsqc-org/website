import fs from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { hash, pool, read, request, save } from './meetinghand-capture.mjs';

export function imageType(b) {
  if (!b.length || b.length > 20 * 1024 * 1024) throw Error('Invalid image size');
  const sig = b.subarray(0, 12).toString('hex');
  if (sig.startsWith('89504e470d0a1a0a') && b.subarray(-8).toString('hex') === '49454e44ae426082')
    return 'png';
  if (sig.startsWith('ffd8ff') && b.subarray(-2).toString('hex') === 'ffd9') return 'jpeg';
  if (/^47494638(37|39)61/.test(sig) && b.at(-1) === 59) return 'gif';
  if (/^52494646.{8}57454250/.test(sig)) return 'webp';
  if (/^.{8}6674797061766966/.test(sig)) return 'avif';
  throw Error('Unrecognized or incomplete image');
}
function local(source) {
  if (!/^\/images\/[a-z0-9_./ -]+$/i.test(source) || source.includes('..'))
    throw Error('Unsafe local image');
  for (const base of ['src', 'dist']) {
    const file = join(base, source);
    if (!fs.existsSync(file)) continue;
    if (
      !fs.realpathSync(file).startsWith(resolve(base, 'images') + sep) ||
      fs.statSync(file).size > 20 * 1024 * 1024
    )
      throw Error('Invalid local image');
    return fs.readFileSync(file);
  }
  throw Error('Local image unavailable');
}
export async function collect(dir, sources, manifest) {
  process.env.PLAYWRIGHT_BROWSERS_PATH ||= resolve('.playwright-browsers');
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const files = join(dir, 'review', 'assets');
  fs.mkdirSync(files, { recursive: true });
  const index = join(dir, 'raw', 'media.json');
  const cache = fs.existsSync(index) ? read(index) : {};
  try {
    await pool([...sources], async (source) => {
      let page;
      try {
        let bytes, mime;
        const known = cache[hash(source)];
        if (source.startsWith('/')) bytes = local(source);
        else if (
          known &&
          /^[a-f0-9]{64}\.(png|jpeg|webp|gif|avif)$/.test(known) &&
          fs.existsSync(join(files, known))
        ) {
          bytes = fs.readFileSync(join(files, known));
          if (!known.startsWith(hash(bytes) + '.')) bytes = null;
        }
        if (!bytes) ({ bytes, mime } = await request(source, true));
        const ext = imageType(bytes);
        if (mime && mime !== 'image/' + ext) throw Error('Image MIME mismatch');
        page = await browser.newPage();
        const dimensions = await page.evaluate(
          async (url) => {
            const image = new Image();
            image.src = url;
            await image.decode();
            if (!image.naturalWidth || image.naturalWidth * image.naturalHeight > 50000000)
              throw Error('Invalid dimensions');
            return [image.naturalWidth, image.naturalHeight];
          },
          'data:image/' + ext + ';base64,' + bytes.toString('base64'),
        );
        const sha256 = hash(bytes),
          name = sha256 + '.' + ext;
        const file = join(files, name);
        if (!fs.existsSync(file) || hash(fs.readFileSync(file)) !== sha256) save(file, bytes);
        cache[hash(source)] = name;
        save(index, cache);
        manifest.assets.push({
          source,
          path: 'assets/' + name,
          sha256,
          bytes: bytes.length,
          dimensions,
        });
      } catch (e) {
        manifest.failedAssets.push({ source, error: e.message.slice(0, 180) });
      } finally {
        await page?.close();
      }
    });
  } finally {
    await browser.close();
  }
}
