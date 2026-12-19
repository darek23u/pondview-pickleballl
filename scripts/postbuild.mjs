import { navigation, titles, RECLUB, FACEBOOK, INSTAGRAM, LINKEDIN } from '../lib/site.js';
import agreement from '../lib/agreement.js';
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const html = await readFile('dist/index.html', 'utf8');
for (const [route, title] of Object.entries(titles)) {
  const path = route.slice(1);
  await mkdir(`dist/${path}`, { recursive: true });
  await writeFile(
    `dist/${path}/index.html`,
    html.replace(/<title>.*?<\/title>/s, `<title>${title} | Pondview Pickleball</title>`),
  );
}

// A new filename prevents cached confirmation text surviving a script edit.
const script = await readFile('waiver/sign.js');
const version = createHash('sha256').update(script).digest('hex').slice(0, 12);
const filename = `sign-${version}.js`;
const sitekey = process.env.VITE_TURNSTILE_SITE_KEY?.trim();
if (!sitekey || !/^[a-zA-Z0-9_-]+$/.test(sitekey))
  throw Error('Set VITE_TURNSTILE_SITE_KEY before building');
// The standalone waiver uses the same public links as the React pages.
const escapeHtml = (value) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
const nav = navigation
  .map(([route, label]) => {
    const current = route === '/waiver' ? ' aria-current="page"' : '';
    return '<a href="' + escapeHtml(route) + '/"' + current + '>' + escapeHtml(label) + '</a>';
  })
  .join('');
let waiver = (await readFile('waiver/index.html', 'utf8')).replace('<!-- MAIN_NAV -->', () => nav);
for (const [key, url] of Object.entries({ RECLUB, FACEBOOK, INSTAGRAM, LINKEDIN })) {
  waiver = waiver.replaceAll('{{' + key + '}}', () => escapeHtml(url));
}
if (
  !waiver.includes('data-version="' + agreement.version + '"') ||
  !waiver.includes('id="sign"') ||
  waiver.includes('{{') ||
  !waiver.includes(nav)
)
  throw Error('Check waiver form, version, and shared links');
waiver = waiver.replace('id="sign"', `id="sign" data-sitekey="${sitekey}"`);
const source = 'src="/waiver/sign.js"';
if (!waiver.includes(source)) throw new Error('Missing signing script in waiver/index.html');
await writeFile(`dist/waiver/${filename}`, script);
await writeFile('dist/waiver/sign.js', script); // Also support the previous URL.
await writeFile('dist/waiver/index.html', waiver.replace(source, `src="/waiver/${filename}"`));
await mkdir('dist/assets', { recursive: true });
await writeFile('dist/assets/waiver.css', await readFile('waiver/waiver.css'));
