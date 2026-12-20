import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import { escapeHtml } from './navigation.mjs';
import { validateHref } from './navigation.mjs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
export function validateUrl(
  value,
  location,
  {
    srcDir = path.join(root, 'src'),
    renderedPages = {},
    deferHomepageFragments = false,
    visible = true,
  } = {},
) {
  if (deferHomepageFragments && value.startsWith('/#')) value = '/';
  validateHref(
    { type: 'link', href: value, external: /^https?:\/\//i.test(value) },
    location,
    srcDir,
    renderedPages,
    visible,
  );
}

export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function requireValue(condition, message) {
  if (!condition) throw new Error(`Website Pages: ${message}`);
}
export function knownFields(value, allowed, label) {
  requireValue(
    value && typeof value === 'object' && !Array.isArray(value),
    `${label}: expected an object`,
  );
  for (const key of Object.keys(value))
    requireValue(allowed.includes(key), `${label}: unknown field ${key}`);
}
export function plain(value, label, optional = false, multiline = false) {
  if (optional && value === undefined) return;
  requireValue(
    typeof value === 'string' &&
      (optional || value.trim()) &&
      !(multiline ? /[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/ : /[<>\u0000-\u001f]/).test(
        value,
      ) &&
      !value.includes('{{'),
    `${label}: enter plain text`,
  );
}
export function safeUrl(value, options = {}) {
  requireValue(typeof value === 'string' && !/[\s<>"\\\u0000-\u001f]/.test(value), 'unsafe URL');
  if (/^mailto:[^@?]+@[^@?]+\.[^@?]+$/.test(value)) return;
  if (/^https?:\/\//i.test(value)) {
    const hostname = new URL(value).hostname.replace(/\.$/, '');
    requireValue(
      !['buy.stripe.com', 'checkout.stripe.com'].includes(hostname),
      'use an approved Payment Links block for Stripe',
    );
  }
  validateUrl(value, 'page link', options);
}
export function validateImage(image, options) {
  knownFields(image, ['src', 'alt'], 'image');
  requireValue(image && typeof image === 'object', 'image is required');
  plain(image.alt, 'image alternative text', options.visible === false);
  requireValue(
    typeof image.src === 'string' &&
      /^\/images\/[a-zA-Z0-9_./ -]+\.(?:png|jpe?g|webp|gif)$/i.test(image.src) &&
      !image.src.split('/').some((p) => p.startsWith('.')),
    'invalid image reference',
  );
  const file = path.resolve(options.srcDir, '.' + image.src);
  requireValue(
    file.startsWith(path.resolve(options.srcDir) + path.sep) &&
      (options.visible === false || (existsSync(file) && statSync(file).isFile())),
    'image file does not exist',
  );
}

// Render only explicitly supported Markdown tokens. Raw HTML never enters output.
export function richText(value, options = {}) {
  requireValue(
    typeof value === 'string' && Boolean(value.trim()) && !value.includes('{{'),
    'formatted text must be a string without template expressions',
  );
  const render = (tokens) =>
    tokens
      .map((token) => {
        switch (token.type) {
          case 'space':
            return '';
          case 'text':
            return token.tokens ? render(token.tokens) : escapeHtml(token.text);
          case 'escape':
            return escapeHtml(token.text);
          case 'paragraph':
            return `<p>${render(token.tokens)}</p>`;
          case 'strong':
            return `<strong>${render(token.tokens)}</strong>`;
          case 'em':
            return `<em>${render(token.tokens)}</em>`;
          case 'codespan':
            return `<code>${escapeHtml(token.text)}</code>`;
          case 'del':
            return `<s>${render(token.tokens)}</s>`;
          case 'blockquote':
            requireValue(!options.inlineOnly, 'blockquotes are not allowed in table cells');
            return `<blockquote>${render(token.tokens)}</blockquote>`;
          case 'br':
            return '<br>';
          case 'link':
            safeUrl(token.href, options);
            return `<a class="inline-text-link" href="${escapeHtml(token.href)}"${options.linkTargets?.find((target) => target.url === token.href)?.newTab ? ' target="_blank" rel="noopener noreferrer"' : ''}>${render(token.tokens)}</a>`;
          case 'list': {
            const tag = token.ordered ? 'ol' : 'ul';
            requireValue(!options.inlineOnly, 'lists are not allowed in table cells');
            return `<${tag}${token.ordered && token.start !== 1 ? ` start="${Number(token.start)}"` : ''}>${token.items.map((item) => `<li>${render(item.tokens)}</li>`).join('')}</${tag}>`;
          }
          case 'heading':
            requireValue(!options.inlineOnly, 'headings are not allowed in table cells');
            requireValue(
              token.depth >= 3,
              'use the block heading for H2; body headings start at H3',
            );
            return `<h${token.depth}>${render(token.tokens)}</h${token.depth}>`;
          default:
            throw new Error(
              `Website Pages: unsupported Markdown token ${token.type}; HTML and embeds are not allowed`,
            );
        }
      })
      .join('');
  return render(marked.lexer(value));
}
