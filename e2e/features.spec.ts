import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

/** Journeys through the CV library, checks, and tools, against the built site. */

async function loadSample(page: Page): Promise<void> {
  await page.goto('/daisywheel/');
  await page.getByRole('button', { name: 'Try the sample' }).click();
  await expect(page.locator('.paper .p-name')).toHaveText('Rani Wijaya');
}

const menu = (page: Page) => page.getByRole('button', { name: /^Your CVs/ });

test('a returning visitor gets their CV back with no flash of the welcome screen', async ({ page }) => {
  await loadSample(page);
  await page.getByRole('button', { name: 'Compact' }).click();
  await page.getByRole('button', { name: 'ID', exact: true }).first().click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('daisywheel:resume') ?? '')).toContain('"compact"');
  /* Watch from the first moment the prerendered page has a welcome screen. */
  await page.addInitScript(() => {
    const seen = { welcome: false };
    Object.assign(window, { seen });
    const look = () => {
      const welcome = document.querySelector('.welcome');
      if (welcome && getComputedStyle(welcome).visibility !== 'hidden') seen.welcome = true;
      requestAnimationFrame(look);
    };
    look();
  });
  await page.reload();
  await expect(page.locator('.paper .p-name')).toHaveText('Rani Wijaya');
  await expect(page.locator('.paper')).toHaveClass(/tpl-compact/);
  await expect(page.getByRole('button', { name: 'Simpan PDF' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { seen: { welcome: boolean } }).seen.welcome)).toBe(false);
});

test('the wheel turns toward a check and the fix button lands on its field', async ({ page }) => {
  await page.goto('/daisywheel/');
  await page.getByRole('button', { name: 'Start blank' }).click();
  await page.getByRole('button', { name: '11 to fix' }).click();
  await page.getByRole('button', { name: 'Fix this: Professional title' }).click();
  const title = page.getByLabel('Job title or role');
  await expect(title).toBeFocused();
  await expect(page.locator('.tips-pop')).toHaveCount(0);

  await page.keyboard.type('Product Designer');
  await expect(page.locator('.wheel .petal.open')).toHaveCount(2);
  await expect(page.locator('.wheel .spin')).toHaveAttribute('style', /rotate: -30deg/);

  /* A section with nothing in it yet offers its Add button. */
  await page.getByRole('button', { name: '10 to fix' }).click();
  await page.getByRole('button', { name: 'Fix this: Has experience' }).click();
  await expect(page.getByRole('button', { name: '+ Add experience' })).toBeFocused();
});

test('fixing works from the phone preview: it switches tabs and unfolds the section', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/daisywheel/');
  await page.getByRole('button', { name: 'Start blank' }).click();
  await page.locator('#sec-summary .sec-toggle').click();
  await expect(page.locator('.summary-input')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Preview' }).click();
  await page.getByRole('button', { name: '11 to fix' }).click();
  await page.getByRole('button', { name: 'Fix this: Short summary' }).click();
  await expect(page.locator('.summary-input')).toBeFocused();
});

test('the length check switches to Compact and focuses the template control', async ({ page }) => {
  await loadSample(page);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('daisywheel:resume') ?? '')).toContain('"Rani Wijaya"');
  const text = await page.evaluate(() => localStorage.getItem('daisywheel:resume') ?? '');
  const doc = JSON.parse(text);
  doc.experience = Array.from({ length: 20 }, (_, i) => ({ ...doc.experience[i % 3], id: `long-${i}`, role: `Role number ${i}` }));
  await page.setInputFiles('input[type="file"]', { name: 'cv.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(doc)) });
  await page.getByRole('button', { name: 'Yes, continue' }).click();

  await page.getByRole('button', { name: '1 to fix' }).click();
  await page.getByRole('button', { name: 'Try Compact: Right length' }).click();
  await expect(page.locator('.paper')).toHaveClass(/tpl-compact/);
  await expect(page.getByRole('button', { name: 'Compact' })).toBeFocused();
});

test('several CVs: duplicate, tailor, switch, rename, delete, and undo the delete', async ({ page }) => {
  await loadSample(page);
  await menu(page).click();
  await expect(page.getByRole('link', { name: 'Made by RezaLabs' })).toHaveAttribute('href', 'https://rezalabs.com');
  await page.getByRole('button', { name: 'Duplicate: Senior Product Designer' }).click();
  await expect(menu(page)).toHaveText(/Senior Product Designer \(copy\)/);

  await page.getByLabel('Job title or role').fill('Design Lead');
  await expect(page.locator('.p-title')).toHaveText('Design Lead');

  await menu(page).click();
  await page.getByRole('button', { name: 'Rename: Senior Product Designer (copy)' }).click();
  await page.getByLabel('CV name').fill('For Gojek');
  await page.keyboard.press('Enter');
  await expect(menu(page)).toHaveText(/For Gojek/);

  await page.locator('.doc-open', { hasText: 'Senior Product Designer' }).click();
  await expect(page.locator('.p-title')).toHaveText('Senior Product Designer');

  await page.reload();
  await expect(page.locator('.p-title')).toHaveText('Senior Product Designer');
  await menu(page).click();
  await expect(page.locator('.doc')).toHaveCount(2);
  await page.getByRole('button', { name: 'Delete: For Gojek' }).click();
  await expect(page.locator('.doc')).toHaveCount(1);
  await page.locator('.toast-action').click();
  await menu(page).click();
  await page.locator('.doc-open', { hasText: 'For Gojek' }).click();
  await expect(page.locator('.p-title')).toHaveText('Design Lead');
});

test('undo brings back a deleted entry, an overwritten CV, and an emptied one', async ({ page }) => {
  await loadSample(page);
  const undo = page.getByRole('button', { name: 'Undo', exact: true }).first();

  const entry = page.locator('#sec-languages .entry').first();
  await entry.locator('.delete-btn').click();
  await entry.locator('.delete-btn').click();
  await expect(page.locator('#sec-languages .entry')).toHaveCount(1);
  await page.locator('.toast-action').click();
  await expect(page.locator('#sec-languages .entry')).toHaveCount(2);

  /* Outside a text field the shortcut works too. */
  await page.getByRole('button', { name: 'Classic' }).click();
  await expect(page.locator('.paper')).toHaveClass(/tpl-classic/);
  await page.waitForTimeout(500);
  await page.keyboard.press('Control+z');
  await expect(page.locator('.paper')).toHaveClass(/tpl-modern/);
  await page.keyboard.press('Control+Shift+z');
  await expect(page.locator('.paper')).toHaveClass(/tpl-classic/);

  await menu(page).click();
  await page.getByTitle('Start over').click();
  await page.getByRole('button', { name: 'Yes, continue' }).click();
  await expect(page.locator('.welcome')).toBeVisible();
  await page.locator('.toast-action').click();
  await expect(page.locator('.welcome')).toHaveCount(0);
  await expect(page.locator('.paper .p-name')).toHaveText('Rani Wijaya');
  await expect(undo).toBeEnabled();
});

test('bullets behave like a list: split, join, move, and paste', async ({ page }) => {
  await loadSample(page);
  const list = page.locator('#sec-experience .entry').nth(1);
  const bullets = list.locator('.bullet-input');
  await expect(bullets).toHaveCount(2);

  await bullets.nth(1).focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(bullets).toHaveCount(3);
  await expect(bullets.nth(2)).toBeFocused();
  await page.keyboard.type('Third');
  await page.keyboard.press('Alt+ArrowUp');
  await expect(bullets.nth(1)).toHaveValue('Third');
  await expect(bullets.nth(1)).toBeFocused();

  await bullets.nth(1).fill('');
  await page.keyboard.press('Backspace');
  await expect(bullets).toHaveCount(2);
  await expect(bullets.nth(0)).toBeFocused();

  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData('text/plain', '• Led 3 people\n• Cut cost 12%\n\n- Shipped weekly');
    document.activeElement?.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await expect(bullets).toHaveCount(5);
  await expect(bullets.nth(2)).toHaveValue('Cut cost 12%');
  await expect(page.locator('.p-bullets li', { hasText: 'Shipped weekly' })).toBeVisible();
});

test('plain text shows what is on the page, copies, and downloads', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await loadSample(page);
  await page.getByRole('button', { name: 'Plain text' }).click();
  await expect(page.getByRole('heading', { name: 'What the software reads' })).toBeVisible();
  await page.getByRole('button', { name: 'Copy text' }).click();
  await expect(page.getByText('Copied.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('WORK EXPERIENCE');

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download .txt' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^daisywheel-rani-wijaya-\d{4}-\d{2}-\d{2}\.txt$/);
  expect(readFileSync(await download.path(), 'utf8')).toContain('Tokopedia, Jakarta');
});

test('plain text says so when there is nothing to read', async ({ page }) => {
  await page.goto('/daisywheel/');
  await page.getByRole('button', { name: 'Start blank' }).click();
  await page.getByRole('button', { name: 'Plain text' }).click();
  await expect(page.getByText('Nothing to read yet')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy text' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('.overlay')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Plain text' })).toBeFocused();
});

test('job match compares an ad with the CV and remembers it', async ({ page }) => {
  await loadSample(page);
  await page.getByRole('button', { name: 'Match a job ad' }).click();
  await expect(page.getByText('Results show up here')).toBeVisible();
  await page.getByRole('textbox', { name: 'Job ad' }).fill('Designer');
  await expect(page.getByText('Paste a little more')).toBeVisible();
  await page.getByRole('textbox', { name: 'Job ad' }).fill(
    'We need a product designer who knows Figma and Kubernetes. You run usability testing, write SQL, and care about accessibility in every release.',
  );
  await expect(page.locator('li.in', { hasText: 'Figma' })).toBeVisible();
  await expect(page.locator('li.out', { hasText: 'Kubernetes' })).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).last().click();
  await page.reload();
  await page.getByRole('button', { name: 'Match a job ad' }).click();
  await expect(page.getByRole('textbox', { name: 'Job ad' })).toHaveValue(/Kubernetes/);
});

test('theme: day, night, and device, remembered and never printed', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await loadSample(page);
  const surface = () => page.locator('.editor-pane').evaluate((el) => getComputedStyle(el).backgroundColor);
  const day = await surface();
  await page.getByRole('button', { name: 'Theme: same as your device' }).click();
  expect(await surface()).toBe(day);
  await page.getByRole('button', { name: 'Theme: day' }).click();
  const night = await surface();
  expect(night).not.toBe(day);
  await page.reload();
  expect(await surface()).toBe(night);

  await page.emulateMedia({ media: 'print' });
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)');
  await page.emulateMedia({ media: 'screen' });
  await page.getByRole('button', { name: 'Theme: night' }).click();
  expect(await surface()).toBe(day);
});

test('zoom steps in and out, scrolls both ways, and fits again', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await loadSample(page);
  await page.getByRole('tab', { name: 'Preview' }).click();
  const width = async () => (await page.locator('.paper').boundingBox())?.width ?? 0;
  const fit = await width();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  expect(await width()).toBeGreaterThan(fit * 1.9);
  /* The left edge of a sheet wider than the pane must stay reachable. */
  await page.locator('.preview-scroll').evaluate((el) => el.scrollTo(0, 0));
  expect((await page.locator('.paper').boundingBox())?.x).toBeGreaterThanOrEqual(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole('button', { name: /^Fit to width/ }).click();
  expect(await width()).toBeCloseTo(fit, 0);
});

/** Compared without case or spacing, which a PDF does not keep faithfully. */
const squash = (text: string) => text.toLowerCase().replace(/\s+/g, '');

/** Every combination that changes the layout, against the browser's own
 *  pagination. The sample is lengthened so there are several breaks. */
for (const template of ['Classic', 'Modern', 'Compact']) {
  test(`page break marks match the printed PDF (${template})`, async ({ page }) => {
    await loadSample(page);
    await page.getByRole('button', { name: template }).click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('daisywheel:resume') ?? '')).toContain(`"${template.toLowerCase()}"`);
    const text = await page.evaluate(() => localStorage.getItem('daisywheel:resume') ?? '');
    const doc = JSON.parse(text);
    doc.meta.template = template.toLowerCase();
    doc.experience = Array.from({ length: 9 }, (_, i) => ({ ...doc.experience[i % 3], id: `x${i}`, role: `Role number ${i}` }));
    await page.setInputFiles('input[type="file"]', { name: 'cv.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(doc)) });
    await page.getByRole('button', { name: 'Yes, continue' }).click();

    const { PDFParse } = await import('pdf-parse');
    for (const size of ['Small text', 'Normal text', 'Large text']) {
      await page.getByRole('button', { name: size }).click();
      await page.waitForTimeout(150);
      /* The first line of the sheet below each mark. */
      const marks = await page.evaluate(() => {
        const paper = document.querySelector<HTMLElement>('.paper')!;
        const blocks = Array.from(paper.querySelectorAll<HTMLElement>('.p-h2, .p-entry, .p-skill-row, .p-sec > .p-detail'));
        return Array.from(document.querySelectorAll<HTMLElement>('.page-break')).map((mark) => {
          const y = parseFloat(mark.style.top);
          const first = blocks.find((b) => b.offsetTop >= y - 1);
          return (first?.querySelector('.p-entry-title') ?? first)?.textContent?.trim().toLowerCase();
        });
      });
      const parser = new PDFParse({ data: await page.pdf({ preferCSSPageSize: true }) });
      const pages = (await parser.getText()).pages;
      await parser.destroy();
      expect(marks.length, `${size}: page count`).toBe(pages.length - 1);
      marks.forEach((first, i) => {
        expect(squash(pages[i + 1].text).startsWith(squash(first ?? '?')), `${size}: page ${i + 2} starts with "${first}"`).toBe(true);
      });
    }
  });
}

test('section strip jumps, unfolds, and follows the scroll', async ({ page }) => {
  await loadSample(page);
  await page.locator('#sec-skills .sec-toggle').click();
  const nav = page.getByRole('navigation', { name: 'Jump to a section' });
  await nav.getByRole('button', { name: 'Skills' }).click();
  await expect(page.locator('#sec-skills .sec-body')).toBeVisible();
  await expect(page.locator('#sec-skills .sec-toggle')).toBeFocused();
  await expect(nav.getByRole('button', { name: 'Skills' })).toHaveAttribute('aria-current', 'true');
  await page.locator('.editor-pane').evaluate((el) => el.scrollTo(0, 0));
  await expect(nav.getByRole('button', { name: 'Personal details' })).toHaveAttribute('aria-current', 'true');
});

for (const { width, height } of [
  { width: 1024, height: 640 },
  { width: 1366, height: 768 },
]) {
  test(`section strip shows every shortcut and clears the headings at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    /* Sections slide into place as the sample loads; a jump made mid-slide
     * would aim at where a section was passing through. */
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await loadSample(page);

    for (const language of ['EN', 'ID']) {
      await page.getByRole('button', { name: language, exact: true }).first().click();
      const nav = page.locator('.sec-nav');
      const hidden = await nav.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return [...el.querySelectorAll('.chip')].filter((chip) => chip.getBoundingClientRect().right > box.right).length;
      });
      expect(hidden, language).toBe(0);
      expect(await nav.locator('.chip').evaluateAll((chips) => new Set(chips.map((c) => (c as HTMLElement).offsetTop)).size), language).toBe(2);

      for (const id of ['skills', 'experience']) {
        const chip = nav.locator(`[data-id="${id}"]`);
        await chip.click();
        await expect(chip, `${language} ${id}`).toHaveAttribute('aria-current', 'true');
        const covered = () =>
          page.evaluate(
            (section) =>
              document.querySelector('.sec-nav')!.getBoundingClientRect().bottom -
              document.querySelector(`#sec-${section} .sec-title`)!.getBoundingClientRect().top,
            id,
          );
        await expect.poll(covered, { message: `${language} ${id}` }).toBeLessThan(0);
      }
    }
  });
}

test('section strip stays one sideways row on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await loadSample(page);
  const rows = await page.locator('.sec-nav .chip').evaluateAll((chips) => new Set(chips.map((c) => (c as HTMLElement).offsetTop)).size);
  expect(rows).toBe(1);
});

test('a browser that refuses to save says so and offers the export', async ({ page }) => {
  await loadSample(page);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.getByLabel('Full name').fill('Unsaved Name');
  await expect(page.getByRole('alert')).toContainText("won't let us save");
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('alert').getByRole('button').click(),
  ]);
  expect(readFileSync(await download.path(), 'utf8')).toContain('Unsaved Name');
});

test('works offline after the first visit', async ({ page, context }) => {
  await loadSample(page);
  await page.waitForFunction(async () => {
    const cache = await caches.open('app-v1');
    const urls = (await cache.keys()).map((r) => new URL(r.url).pathname);
    return urls.includes('/daisywheel/') && urls.some((u) => u.endsWith('.js')) && urls.some((u) => u.endsWith('.css'));
  });
  await page.waitForTimeout(500);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.paper .p-name')).toHaveText('Rani Wijaya');
  await page.getByLabel('Full name').fill('Offline Edit');
  await expect(page.locator('.paper .p-name')).toHaveText('Offline Edit');
  await expect(page.getByText('offline, still saving here')).toBeAttached();
});

test('welcome wheel: every petal is reachable by keyboard and explains its check', async ({ page }) => {
  await page.goto('/daisywheel/');
  const wheel = page.getByRole('group', { name: 'The twelve checks. Pick a petal.' });
  await wheel.getByRole('radio', { name: 'Complete contact' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(wheel.getByRole('radio', { name: 'Professional title' })).toBeFocused();
  await expect(page.locator('.slip')).toContainText('Write your target job title');
  /* Arrow keys go round: back past the first petal is the last one. */
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.slip')).toContainText('Right length');
  await page.locator('.petal', { hasText: 'Action verbs' }).locator('path').click();
  await expect(page.locator('.slip')).toContainText('Start at least one bullet');
});

/** Real windows, browser bars included: a 1920x1080 screen at 150% scaling, a
 *  1366x768 laptop, tablets, a phone on its side, and a large monitor. */
const WINDOWS = [
  [1280, 551], [1366, 600], [1199, 560], [1200, 560], [1536, 700], [1024, 600],
  [768, 1000], [844, 390], [390, 844], [320, 568], [1920, 950], [2560, 1250],
] as const;

for (const [width, height] of WINDOWS) {
  test(`welcome screen composes at ${width}x${height}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height });
    await page.goto('/daisywheel/');
    for (const lang of ['ID', 'EN']) {
      await page.locator('.welcome').getByRole('button', { name: lang, exact: true }).click();
      const m = await page.evaluate(() => {
        const box = (el: Element | Range) => el.getBoundingClientRect();
        const words = Array.from(document.querySelectorAll('.welcome-copy > *'), (el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return box(range);
        });
        const petals = Array.from(document.querySelectorAll('.hero-wheel .petal path'), box);
        const slip = box(document.querySelector('.slip')!);
        const welcome = document.querySelector('.welcome')!;
        const apart = (a: DOMRect, b: DOMRect) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
        return {
          petalsClearOfSlip: petals.every((p) => apart(p, slip)),
          petalsClearOfWords: petals.every((p) => words.every((w) => apart(p, w))),
          gap: Math.min(...petals.map((p) => p.left)) - Math.max(...words.map((w) => w.right)),
          wheel: Math.max(...petals.map((p) => p.right)) - Math.min(...petals.map((p) => p.left)),
          sideways: welcome.scrollWidth - welcome.clientWidth,
          below: welcome.scrollHeight - welcome.clientHeight,
        };
      });
      expect(m.petalsClearOfSlip, 'the slip covers a petal').toBe(true);
      expect(m.petalsClearOfWords, 'the wheel covers the words').toBe(true);
      expect(m.sideways, 'sideways scroll').toBe(0);
      expect(m.wheel, 'wheel too small').toBeGreaterThan(250);
      if (width > 760) expect(m.gap, 'hole between the words and the wheel').toBeLessThan(170);
      if (width >= 1024) expect(m.below, 'needs scrolling').toBe(0);
      const lines = await page.locator('.welcome-headline').evaluate((el) => Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)));
      if (width >= 1024) expect(lines, 'headline lines').toBeLessThanOrEqual(3);
    }
  });
}

test('the theme can be changed before starting', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/daisywheel/');
  const welcome = page.locator('.welcome');
  const surface = () => welcome.evaluate((el) => getComputedStyle(el).backgroundColor);
  const night = await surface();
  await welcome.getByRole('button', { name: 'Theme: same as your device' }).click();
  await expect(welcome.getByRole('button', { name: 'Theme: day' })).toBeVisible();
  expect(await surface()).not.toBe(night);
});

test('in a low window the roller scrolls away and leaves the paper', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 551 });
  await loadSample(page);
  await page.locator('.preview-pane').evaluate((el) => el.scrollTo(0, 400));
  await expect(page.locator('.pv-bar')).not.toBeInViewport();
  await expect(page.getByRole('button', { name: 'Zoom in' })).toBeInViewport();
  const paper = await page.locator('.paper').boundingBox();
  expect(paper!.y).toBeLessThan(70);
});

test('behind the welcome screen nothing can take focus', async ({ page }) => {
  await page.goto('/daisywheel/');
  await expect(page.getByRole('button', { name: 'Start blank' })).toBeFocused();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    const inside = await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest('.welcome'));
    expect(inside).toBe(true);
  }
});

test('the manifest carries the name and icons that exist', async ({ page, request }) => {
  await page.goto('/daisywheel/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await request.get(href!)).json();
  expect(manifest.name).toBe('Daisywheel');
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok(), icon.src).toBe(true);
  for (const path of ['/daisywheel/favicon.ico', '/daisywheel/favicon.svg', '/daisywheel/apple-touch-icon.png', '/daisywheel/og.jpg']) {
    expect((await request.get(path)).ok(), path).toBe(true);
  }
});
