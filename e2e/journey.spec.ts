import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * End-to-end journey against the production build. Every test starts from a
 * pristine browser profile (fresh localStorage), exactly like a new visitor.
 */

const WELCOME_HEADLINE = 'A CV that software can read and people want to.';

async function loadSample(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Try the sample' }).click();
  await expect(page.locator('.paper .p-name')).toHaveText('Rani Wijaya');
  await page.waitForTimeout(250);
}

test('welcome screen greets first-time visitors and starts blank', async ({ page }) => {
  await page.goto('/daisywheel/');
  await expect(page.getByRole('heading', { name: WELCOME_HEADLINE })).toBeVisible();
  await expect(page.getByText('No account, no server: everything stays in your browser.')).toBeVisible();
  await expect(page.getByText('Privacy first')).toHaveCount(0);
  await expect(page.locator('.welcome-credits')).toHaveText('Source code on GitHub · Made by RezaLabs');
  await expect(page.getByRole('link', { name: 'Made by RezaLabs' })).toHaveAttribute('href', 'https://rezalabs.com');

  await page.getByRole('button', { name: 'Start blank' }).click();
  await expect(page.getByLabel('Full name')).toBeVisible();
  await expect(page.locator('.welcome')).toHaveCount(0);
  await expect(page.locator('.paper-empty')).toBeVisible();
});

test('sample journey: paper renders and the score reaches 100', async ({ page }) => {
  await page.goto('/daisywheel/');
  await loadSample(page);

  await expect(page.locator('.p-contact')).toContainText('rani.wijaya@email.com');
  await expect(page.locator('.p-h2')).toHaveCount(7);
  await expect(page.locator('.p-bullets li')).toHaveCount(7);
  await expect(page.locator('.ring-num')).toHaveText('100');
  await expect(page.getByText('Strong CV!')).toBeVisible();
  await expect(page.locator('.pages-note')).toContainText('1 A4 page');
});

test('interface language switches to Indonesian without touching the paper', async ({ page }) => {
  await page.goto('/daisywheel/');
  await loadSample(page);
  await expect(page.locator('.p-h2').first()).toHaveText('Summary');

  const uiId = page.getByRole('button', { name: 'ID', exact: true }).first();
  await expect(uiId).toBeVisible();
  await uiId.click();
  await expect(page.getByRole('button', { name: 'Simpan PDF' })).toBeVisible();
  await expect(page.locator('.p-h2').first()).toHaveText('Summary');

  const cvLang = page.getByRole('group', { name: 'Bahasa CV' });
  await expect(cvLang).toBeVisible();
  const paperId = cvLang.getByRole('button', { name: 'ID' });
  await expect(paperId).toBeVisible();
  await paperId.click();
  await expect(page.locator('.p-h2').first()).toHaveText('Ringkasan');
  await expect(page.locator('.p-date').first()).toContainText('Sekarang');
});

test('templates and accent colors change the paper instantly', async ({ page }) => {
  await page.goto('/daisywheel/');
  await loadSample(page);

  await page.getByRole('button', { name: 'Classic' }).click();
  await expect(page.locator('.paper')).toHaveClass(/tpl-classic/);
  await page.getByRole('button', { name: 'Compact' }).click();
  await expect(page.locator('.paper')).toHaveClass(/tpl-compact/);

  await page.getByRole('button', { name: 'Teal' }).click();
  await expect(page.locator('.paper')).toHaveAttribute('style', /#147D71/);
});

test('hiding a section removes it from the paper but keeps it in the editor', async ({ page }) => {
  await page.goto('/daisywheel/');
  await loadSample(page);
  await expect(page.locator('.p-h2')).toHaveCount(7);

  await page.getByRole('button', { name: 'Hide from CV' }).nth(0).click();
  await expect(page.locator('.p-h2')).toHaveCount(6);
  await expect(page.locator('.p-h2', { hasText: 'Summary' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Show on CV' }).nth(0).click();
  await expect(page.locator('.p-h2')).toHaveCount(7);
});

test('work autosaves and survives a reload', async ({ page }) => {
  await page.goto('/daisywheel/');
  await loadSample(page);
  await page.waitForTimeout(800);

  await page.reload();
  await expect(page.locator('.welcome')).toHaveCount(0);
  await expect(page.locator('.paper .p-name')).toHaveText('Rani Wijaya');
  await expect(page.getByLabel('Full name')).toHaveValue('Rani Wijaya');
});

test('export then import restores the document over local edits', async ({ page }, testInfo) => {
  await page.goto('/daisywheel/');
  await loadSample(page);
  await page.waitForTimeout(500);

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export' }).click(),
  ]);
  const exported = testInfo.outputPath('exported-cv.json');
  await download.saveAs(exported);

  const doc = JSON.parse(readFileSync(exported, 'utf8')) as { version: number; profile: { name: string } };
  expect(doc.version).toBe(1);
  expect(doc.profile.name).toBe('Rani Wijaya');

  /* Edit the live document so the import has something to overwrite. */
  await page.getByLabel('Full name').fill('Rani Edited');

  await page.setInputFiles('input[type="file"]', exported);
  await expect(page.getByRole('heading', { name: 'Replace the current CV?' })).toBeVisible();
  await page.getByRole('button', { name: 'Yes, continue' }).click();
  await expect(page.locator('.toast')).toHaveText('CV imported.');
  await expect(page.getByLabel('Full name')).toHaveValue('Rani Wijaya');
});

test('importing junk shows an error and never opens the overwrite dialog', async ({ page }) => {
  await page.goto('/daisywheel/');
  await loadSample(page);

  await page.setInputFiles('input[type="file"]', {
    name: 'junk.json',
    mimeType: 'application/json',
    buffer: Buffer.from('bukan json sama sekali'),
  });

  await expect(page.locator('.toast')).toHaveText('That file is not a valid CV file.');
  await expect(page.locator('.overlay')).toHaveCount(0);
  await expect(page.locator('.paper .p-name')).toHaveText('Rani Wijaya');
});

test('start over asks for confirmation and returns to the welcome screen', async ({ page }) => {
  await page.goto('/daisywheel/');
  await loadSample(page);

  await page.getByRole('button', { name: /^Your CVs/ }).click();
  const resetBtn = page.getByTitle('Start over');
  await expect(resetBtn).toBeVisible();
  await resetBtn.click();
  await expect(page.getByRole('heading', { name: 'Start from scratch?' })).toBeVisible();
  await page.getByRole('button', { name: 'Yes, continue' }).click();

  await expect(page.getByRole('heading', { name: WELCOME_HEADLINE })).toBeVisible();
});

test('two-step delete guards entry removal and disarms itself', async ({ page }) => {
  await page.goto('/daisywheel/');
  await loadSample(page);

  const languageSection = page
    .locator('.sec-card')
    .filter({ has: page.getByRole('heading', { name: 'Languages', exact: true }) });
  const entries = languageSection.locator('.entry');
  await expect(entries).toHaveCount(2);
  await expect(page.locator('.p-lang-name')).toHaveCount(2);

  const deleteInggris = entries.nth(1).locator('.delete-btn');

  /* First click only arms the button; nothing is removed yet. */
  await deleteInggris.click();
  await expect(deleteInggris).toHaveText(/Sure\?/);
  await expect(entries).toHaveCount(2);
  await expect(page.locator('.p-lang-name')).toHaveCount(2);

  /* Arming expires on its own. */
  await page.waitForTimeout(3000);
  await expect(deleteInggris).not.toHaveText(/Sure\?/);
  await expect(entries).toHaveCount(2);

  /* Armed again, the second click really deletes. */
  await deleteInggris.click();
  await expect(deleteInggris).toHaveText(/Sure\?/);
  await deleteInggris.click();
  await expect(entries).toHaveCount(1);
  await expect(page.locator('.p-lang-name')).toHaveCount(1);
  await expect(page.locator('.p-lang-name').first()).toHaveText('Indonesian');
});

test('focus mode gives the preview the whole workspace', async ({ page }) => {
  await page.goto('/daisywheel/');
  await loadSample(page);
  await page.waitForTimeout(300);

  const paper = page.locator('.paper');
  const before = await paper.boundingBox();

  await page.getByRole('button', { name: 'Focus' }).click();
  await expect(page.locator('.editor-pane')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Exit focus' })).toBeVisible();

  await page.waitForTimeout(400);
  const after = await paper.boundingBox();
  expect(after?.width).toBeGreaterThan(before?.width ?? 0);

  await page.getByRole('button', { name: 'Exit focus' }).click();
  await expect(page.locator('.editor-pane')).toBeVisible();
  await page.waitForTimeout(300);
  const restored = await paper.boundingBox();
  expect(restored?.width).toBeLessThan(after?.width ?? Infinity);
});

test('printing produces a true A4 PDF containing only the resume', async ({ page }, testInfo) => {
  await page.goto('/daisywheel/');
  await loadSample(page);
  await page.waitForTimeout(400);

  const pdf = await page.pdf({ preferCSSPageSize: true });
  await testInfo.attach('paper.pdf', { body: pdf, contentType: 'application/pdf' });
  const raw = pdf.toString('latin1');

  expect(raw).toMatch(/MediaBox\s*\[0 0 59[45][0-9.]* 84[01][0-9.]*\]/);
  expect(pdf.length).toBeGreaterThan(20_000);
  /* The printed artifact must carry the resume and nothing else. */
  const { PDFParse } = await import('pdf-parse');
  const parser = new PDFParse({ data: pdf });
  const result = await parser.getText();
  const text = (typeof result === 'string' ? result : result.text) as string;
  await parser.destroy();

  expect(text).toContain('Rani Wijaya');
  expect(text).toContain('Senior Product Designer');
  expect(text).toContain('Tokopedia');
  for (const leaked of [
    'TEMPLATE',
    'Classic',
    'ACCENT COLOR',
    'CV LANGUAGE',
    'A4 pages',
    'ATS score',
    'All 12 pass',
    'Match a job ad',
    'Page 2 starts here',
    'Daisywheel',
    '100%',
    'Save PDF',
    'Personal details',
  ]) {
    expect(text, `toolbar chrome leaked into PDF: ${leaked}`).not.toContain(leaked);
  }
});

test('the sample prints on one A4 page in every template', async ({ page }) => {
  /* A new template feeds in; printing mid-slide would capture it off place. */
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/daisywheel/');
  await loadSample(page);
  const { PDFParse } = await import('pdf-parse');

  for (const template of ['Classic', 'Modern', 'Compact']) {
    await page.getByRole('button', { name: template }).click();
    await expect(page.locator('.paper')).toHaveClass(new RegExp(`tpl-${template.toLowerCase()}`));

    const parser = new PDFParse({ data: await page.pdf({ preferCSSPageSize: true }) });
    const { pages } = await parser.getText();
    await parser.destroy();
    expect(pages.length, template).toBe(1);
  }
});

test('section headings come out of the PDF as whole words in every template', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/daisywheel/');
  await loadSample(page);
  const { PDFParse } = await import('pdf-parse');

  for (const template of ['Classic', 'Modern', 'Compact']) {
    await page.getByRole('button', { name: template }).click();
    await expect(page.locator('.paper')).toHaveClass(new RegExp(`tpl-${template.toLowerCase()}`));

    const parser = new PDFParse({ data: await page.pdf({ preferCSSPageSize: true }) });
    const { text } = await parser.getText();
    await parser.destroy();
    for (const heading of ['SUMMARY', 'WORK EXPERIENCE', 'EDUCATION', 'SKILLS', 'PROJECTS', 'CERTIFICATIONS', 'LANGUAGES']) {
      expect(text, `${template}: ${heading}`).toContain(heading);
    }
  }
});

/* A date pushed to the far edge reads as a column of its own to some PDF
 * text extractors, which then list every date after the last job. */
test('each date follows its title, even when the title wraps', async ({ page }) => {
  await page.goto('/daisywheel/');
  await loadSample(page);

  const strays = () =>
    page.locator('.p-entry-head').evaluateAll((heads) =>
      heads.flatMap((head) => {
        const date = head.querySelector('.p-date');
        if (!date) return [];
        const title = [...head.querySelector('.p-entry-title')!.getClientRects()].at(-1)!;
        const box = date.getClientRects()[0];
        const sameLine = box.top < title.bottom && box.bottom > title.top;
        const follows = sameLine
          ? box.left - title.right >= 0 && box.left - title.right < 40
          : box.left - head.getBoundingClientRect().left < 40;
        return follows ? [] : [head.textContent];
      }),
    );

  for (const template of ['Classic', 'Modern', 'Compact']) {
    await page.getByRole('button', { name: template }).click();
    await expect(page.locator('.paper')).toHaveClass(new RegExp(`tpl-${template.toLowerCase()}`));
    expect(await strays(), template).toEqual([]);
  }

  await page.getByLabel('Role', { exact: true }).first().fill('Principal Product Designer for Payments, Lending, Insurance and Merchant Growth Platforms across Southeast Asia');
  await expect(page.locator('.p-entry-title').first()).toContainText('Southeast Asia');
  expect(await strays()).toEqual([]);
});

test('printing mid-way through a template change still prints the sheet in place', async ({ page }) => {
  await page.goto('/daisywheel/');
  await loadSample(page);

  /* A long feed keeps the sheet mid-slide, however slow this run is. */
  await page.evaluate(() => document.documentElement.style.setProperty('--duration-feed', '60000'));
  await page.getByRole('button', { name: 'Classic' }).click();
  await expect(page.locator('.stage')).not.toHaveCSS('transform', 'none');

  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.stage')).toHaveCSS('transform', 'none');
});

test('print media hides every piece of app chrome', async ({ page }) => {
  await page.goto('/daisywheel/');
  await loadSample(page);

  await page.emulateMedia({ media: 'print' });
  for (const chrome of ['.topbar', '.tabs', '.pv-bar', '.pv-tools', '.editor-pane', '.toast', '.zoom', '.page-break']) {
    await expect(page.locator(chrome).first(), chrome).toBeHidden();
  }
  await expect(page.locator('.paper')).toBeVisible();
  await expect(page.locator('.p-name')).toHaveText('Rani Wijaya');

  await page.emulateMedia({ media: 'screen' });
  await expect(page.locator('.pv-bar')).toBeVisible();
});

test('the placeholder name shows on screen but never prints', async ({ page }) => {
  await page.goto('/daisywheel/');
  await loadSample(page);
  await page.getByLabel('Full name').fill('');
  await expect(page.locator('.p-name.p-ghost')).toBeVisible();

  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.p-name.p-ghost')).toBeHidden();
  await expect(page.locator('.p-title')).toHaveText('Senior Product Designer');
});

test('mobile: tabs switch between editor and a scaled paper without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/daisywheel/');
  await loadSample(page);

  await expect(page.getByRole('tab', { name: 'Edit' })).toBeVisible();
  await expect(page.locator('.paper')).toBeHidden();

  await page.getByRole('tab', { name: 'Preview' }).click();
  await expect(page.locator('.paper')).toBeVisible();
  await expect(page.locator('.ring-num')).toHaveText('100');

  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(390);
});

test('mobile: the page count is measured once the hidden paper is shown', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/daisywheel/');
  await loadSample(page);

  /* An unmeasured paper reads as one page, so the CV has to be longer. */
  await expect.poll(() => page.evaluate(() => localStorage.getItem('daisywheel:resume'))).not.toBeNull();
  await page.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('daisywheel:resume')!);
    doc.experience = [...doc.experience, ...doc.experience.map((e: { id: string }) => ({ ...e, id: `${e.id}-again` }))];
    localStorage.setItem('daisywheel:resume', JSON.stringify(doc));
  });
  await page.reload();

  await page.getByRole('tab', { name: 'Preview' }).click();
  await expect(page.locator('.pages-note')).toContainText('2 A4 pages');
});

test('mobile: tabs follow the keyboard pattern and label their panels', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/daisywheel/');
  await loadSample(page);

  const editTab = page.getByRole('tab', { name: 'Edit' });
  const previewTab = page.getByRole('tab', { name: 'Preview' });
  await expect(page.getByRole('tabpanel', { name: 'Edit', exact: true })).toBeVisible();
  await expect(previewTab).toHaveAttribute('tabindex', '-1');

  await editTab.focus();
  await page.keyboard.press('ArrowRight');
  await expect(previewTab).toBeFocused();
  await expect(previewTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Preview', exact: true })).toBeVisible();
  await expect(page.locator('.paper')).toBeVisible();

  await page.keyboard.press('ArrowRight');
  await expect(editTab).toBeFocused();
  await page.keyboard.press('End');
  await expect(previewTab).toBeFocused();
  await page.keyboard.press('Home');
  await expect(editTab).toBeFocused();
  await expect(page.getByLabel('Full name')).toBeVisible();
});

test('desktop: both panes are labeled regions, not tab panels', async ({ page }) => {
  await page.goto('/daisywheel/');
  await loadSample(page);
  await expect(page.getByRole('tabpanel')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Edit', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Preview', exact: true })).toBeVisible();
});

test('reduced motion removes the toast and tips entrance animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/daisywheel/');
  await loadSample(page);

  await page.getByRole('button', { name: 'Export' }).click();
  await expect(page.locator('.toast')).toBeVisible();
  await page.getByRole('button', { name: 'All 12 pass' }).click();
  await expect(page.locator('.tips-pop')).toBeVisible();

  const animations = await page.evaluate(() =>
    ['.toast', '.tips-pop'].map((selector) => {
      const el = document.querySelector(selector);
      return el ? getComputedStyle(el).animationName : 'missing';
    }),
  );
  expect(animations).toEqual(['none', 'none']);
});

test('metadata points at the absolute production origin', async ({ page }) => {
  const response = await page.goto('/daisywheel/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://rezalabs.github.io/daisywheel/'
  );
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    'content',
    'https://rezalabs.github.io/daisywheel/'
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    'https://rezalabs.github.io/daisywheel/og.jpg'
  );
});

test('unknown routes return 404 with the branded error page linking home', async ({ page }) => {
  const response = await page.goto('/daisywheel/no-such-page');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');

  await page.setViewportSize({ width: 320, height: 640 });
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(320);

  await page.getByRole('link', { name: 'Back to Daisywheel' }).click();
  await expect(page).toHaveURL('/daisywheel/');
  await expect(page.getByRole('heading', { name: WELCOME_HEADLINE })).toBeVisible();
});
