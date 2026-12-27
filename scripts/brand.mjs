/**
 * Draws every brand asset from three sources: APP_NAME and the headline in
 * src/lib, and the petal geometry below. Run it after changing
 * any of them:
 *
 *   npm run brand
 *
 * Writes public/ (favicon.svg, favicon.ico, apple-touch-icon.png, icon-*.png,
 * og.jpg) and brand/ (wordmark for docs and slides). Needs the Playwright
 * browser the end-to-end tests already use.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const write = (path, data) => writeFileSync(new URL(`../${path}`, import.meta.url), data);
const pick = (path, pattern) => {
  const match = read(path).toString().match(pattern);
  if (!match) throw new Error(`${path}: nothing matches ${pattern}`);
  return match[1];
};

const NAME = pick('src/lib/site.ts', /APP_NAME = '([^']+)'/);
const HEADLINE = pick('src/lib/i18n.ts', /en: Record[\s\S]*?'welcome\.headline': '([^']+)'/);

/* sRGB versions of the tokens in global.css, for files that must also work
 * in image viewers without OKLCH. */
const LAWN = '#1d7a4a';
const INK = '#052416';
const PETAL = '#fbfdf9';
const YOLK = '#ffcd1f';

/** Same outline as petalPath() in src/lib/petal.ts. */
const petal = (inner, outer, width) => {
  const r = width / 2;
  const sin = r / (outer - r - inner);
  const x = (r * Math.sqrt(1 - sin * sin)).toFixed(2);
  const y = (r - outer + r * sin).toFixed(2);
  return `M0 ${-inner} L${-x} ${y} A${r} ${r} 0 1 1 ${x} ${y} Z`;
};

/** The mark: twelve petals, with the one at the top struck outward the way a
 *  daisy wheel printer hits a character. Centred on the origin, radius 48. */
function mark({ petalFill = PETAL, struckFill = petalFill } = {}) {
  const outline = petal(9, 41, 16.5);
  const petals = Array.from({ length: 12 }, (_, i) =>
    i === 0
      ? `<path transform="translate(0 -8)" d="${outline}" fill="${struckFill}"/>`
      : `<path transform="rotate(${i * 30})" d="${outline}" fill="${petalFill}"/>`,
  ).join('');
  return `${petals}<circle r="15" fill="${YOLK}"/>`;
}

/** @param scale share of the tile the mark fills; maskable icons need air. */
const tile = (radius, scale) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="${radius}" fill="${INK}"/><g transform="translate(50 54) scale(${scale})">${mark()}</g></svg>`;

const favicon = tile(24, 0.92);
write('public/favicon.svg', `${favicon}\n`);

const font = (path) => `data:font/woff2;base64,${read(`node_modules/${path}`).toString('base64')}`;
const SOLWAY = font('@fontsource/solway/files/solway-latin-800-normal.woff2');
const JAKARTA = font('@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2');
const faces = `@font-face{font-family:Solway;font-weight:800;src:url(${SOLWAY})}@font-face{font-family:Jakarta;font-weight:200 800;src:url(${JAKARTA})}`;

const browser = await chromium.launch();
const page = await browser.newPage();

async function render(html, width, height, options = {}) {
  await page.setViewportSize({ width, height });
  await page.setContent(`<style>${faces}*{box-sizing:border-box}body{margin:0}</style>${html}`);
  await page.evaluate(() => document.fonts.ready);
  return page.screenshot({ omitBackground: true, ...options });
}

const icon = (svg, size) => render(`<div style="width:${size}px;height:${size}px;display:grid">${svg}</div>`, size, size);

/* Home screens round the corners themselves, so those tiles are square. */
write('public/apple-touch-icon.png', await icon(tile(0, 0.84), 180));
write('public/icon-192.png', await icon(favicon, 192));
write('public/icon-512.png', await icon(favicon, 512));
write('public/icon-maskable-512.png', await icon(tile(0, 0.68), 512));

/** An .ico holding PNG images, for browsers that still ask for one. */
async function ico(sizes) {
  const images = [];
  for (const size of sizes) images.push(await icon(favicon, size));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  images.forEach((image, i) => {
    const at = 6 + 16 * i;
    header.writeUInt8(sizes[i], at);
    header.writeUInt8(sizes[i], at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(image.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += image.length;
  });
  return Buffer.concat([header, ...images]);
}
write('public/favicon.ico', await ico([16, 32, 48]));

/* The wordmark embeds its font, so it renders anywhere an <img> does. */
const wordmarkWidth = await page.evaluate(
  async ([css, name]) => {
    document.body.innerHTML = `<style>${css}</style><span style="font:800 60px Solway">${name}</span>`;
    await document.fonts.load('800 60px Solway');
    return Math.ceil(document.querySelector('span').getBoundingClientRect().width);
  },
  [faces, NAME],
);
for (const [suffix, ink] of [['', INK], ['-on-dark', PETAL]]) {
  const width = 100 + 16 + wordmarkWidth + 4;
  write(
    `brand/wordmark${suffix}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 100" role="img" aria-label="${NAME}"><style>@font-face{font-family:Solway;font-weight:800;src:url(${SOLWAY})}</style><g>${favicon.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g><text x="116" y="70" font-family="Solway, Rockwell, serif" font-weight="800" font-size="60" fill="${ink}">${NAME}</text></svg>\n`,
  );
}

/* Social preview: the headline, and a sheet in front of a daisy that is
 * larger than the card. The sheet's bars stand for text; it quotes nobody. */
const bar = (w, h, color, top) => `<i style="display:block;width:${w}%;height:${h}px;margin-top:${top}px;background:${color}"></i>`;
const lines = (...widths) => widths.map((w) => bar(w, 5, '#c9d2cb', 8)).join('');
const og = `
<div style="position:relative;width:1200px;height:675px;overflow:hidden;background:${LAWN};color:${PETAL};font-family:Jakarta">
  <svg viewBox="-50 -50 100 100" style="position:absolute;left:590px;top:-90px;width:860px;height:860px">${mark()}</svg>
  <div style="position:absolute;left:852px;top:150px;width:330px;height:467px;padding:38px 34px;background:#fff;box-shadow:0 40px 70px -20px rgb(5 36 22 / .55);rotate:3deg">
    ${bar(62, 18, INK, 0)}${bar(38, 7, LAWN, 9)}${bar(90, 5, '#c9d2cb', 10)}
    ${bar(28, 7, LAWN, 30)}${lines(100, 94, 60)}
    ${bar(44, 7, LAWN, 28)}${bar(52, 8, INK, 14)}${lines(92, 98)}${bar(46, 8, INK, 18)}${lines(88, 72)}
    ${bar(32, 7, LAWN, 28)}${lines(100, 80)}
  </div>
  <div style="position:absolute;left:64px;top:56px;display:flex;align-items:center;gap:14px;font:800 38px Solway"><div style="width:56px;height:56px">${favicon}</div>${NAME}</div>
  <div style="position:absolute;left:64px;bottom:60px;width:600px">
    <div style="font:800 60px/1.06 Solway;letter-spacing:-.015em;text-wrap:balance">${HEADLINE}</div>
    <div style="margin-top:26px;font-size:24px;font-weight:600">Free, private, and saved as a real A4 PDF.</div>
  </div>
</div>`;
write('public/og.jpg', await render(og, 1200, 675, { type: 'jpeg', quality: 86, omitBackground: false }));

await browser.close();
console.log(`Brand assets for ${NAME} are up to date.`);
