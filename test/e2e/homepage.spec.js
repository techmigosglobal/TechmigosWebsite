import { expect, test } from '@playwright/test';

test('featured projects and navigation remain available without the renderer', async ({ page }) => {
  await page.addInitScript(() => {
    delete HTMLCanvasElement.prototype.transferControlToOffscreen;
  });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  for (const [label, title, slug] of [
    ['Web', 'WeeVCrafts', 'weevcrafts'],
    ['Desktop', 'AeroTrace 1553', 'aerotrace-1553'],
    ['Mobile', 'FocusFlow', 'focusflow'],
  ]) {
    const button = page.getByRole('button', { name: label, exact: true });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.current a')).toHaveText(title);
    await expect(page.locator('.current a')).toHaveAttribute('href', '/work/' + slug);
    await expect(page.locator('.poster')).toHaveAttribute(
      'src',
      '/images/home/studio/' + label.toLowerCase() + '.webp',
    );
    await page.locator('.poster').evaluate((image) => image.decode());
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
  }
  await page.locator('summary').click();
  await expect(page.locator('details a[href="/contact"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('details a[href="/contact"]')).toBeHidden();
  await page.getByText('Start a conversation').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('the live scene respects reduced motion and supports keyboard rotation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const supported = await page.evaluate(
    () =>
      !!HTMLCanvasElement.prototype.transferControlToOffscreen &&
      !!document.createElement('canvas').getContext('webgl2'),
  );
  test.skip(!supported, 'WebGL2 with OffscreenCanvas is required for live rendering');
  const canvas = page.locator('.stage canvas');
  await expect(canvas).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('button', { name: 'Play animation' })).toBeVisible();
  await canvas.press('ArrowRight');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(canvas).toBeFocused();
  await page.getByRole('button', { name: 'Play animation' }).click();
  await page.getByRole('button', { name: 'Pause animation' }).click();
  await expect(page.getByRole('button', { name: 'Play animation' })).toBeVisible();
});
