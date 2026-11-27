import { expect, test } from '@playwright/test';

for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 740 }]) {
  test(`Relative Motion equation choices are readable in one column at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      const user = { id: 'relative-walkthrough-test', firstName: 'Relative', lastName: 'Test', email: 'relative@example.com', pinHash: '', role: 'student', verified: true, verificationToken: '', progress: {}, createdAt: '2026-01-01T00:00:00.000Z' };
      localStorage.setItem('physics-motion-lab-users-v1', JSON.stringify([user]));
      localStorage.setItem('physics-motion-lab-session-v1', user.id);
      localStorage.setItem('physics-motion-lab-relative-motion-walkthrough-v1', JSON.stringify([0, 1, 2, 3, 4]));
    });
    await page.goto('/');
    const login = page.getByRole('button', { name: 'Login', exact: true });
    if (await login.isVisible()) await login.click();
    await page.getByRole('tablist', { name: 'Physics topics' }).getByRole('tab', { name: 'Relative Motion', exact: true }).click();
    const panel = page.getByRole('tabpanel', { name: 'Relative Motion', exact: true });
    await panel.getByRole('button', { name: 'Continue walkthrough', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Relative Motion · Step 6 of 8')).toBeVisible();
    const choices = dialog.locator('.choice-grid button');
    await expect(choices).toHaveCount(4);
    await expect(choices.locator('.katex')).toHaveCount(4);
    await expect(choices.locator('.katex-error')).toHaveCount(0);
    const boxes = await choices.evaluateAll((buttons) => buttons.map((button) => {
      const box = button.getBoundingClientRect();
      const math = button.querySelector('.katex-html')!.getBoundingClientRect();
      return { x: box.x, y: box.y, right: box.right, bottom: box.bottom, width: box.width, mathX: math.x, mathRight: math.right, mathY: math.y, mathBottom: math.bottom, overflow: button.scrollWidth > button.clientWidth };
    }));
    for (const [index, box] of boxes.entries()) {
      expect(box.x).toBeCloseTo(boxes[0].x, 0);
      expect(box.width).toBeCloseTo(boxes[0].width, 0);
      expect(box.overflow).toBe(false);
      expect(box.mathX).toBeGreaterThanOrEqual(box.x);
      expect(box.mathRight).toBeLessThanOrEqual(box.right);
      expect(box.mathY).toBeGreaterThanOrEqual(box.y);
      expect(box.mathBottom).toBeLessThanOrEqual(box.bottom);
      if (index > 0) expect(box.y).toBeGreaterThan(boxes[index - 1].bottom);
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await dialog.screenshot({ path: `/tmp/relative-step6-${viewport.width}.png` });
    await expect(dialog.getByRole('button', { name: 'Next', exact: true })).toBeDisabled();
    await choices.nth(1).click();
    await expect(dialog.getByText('Not quite', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Next', exact: true })).toBeDisabled();
    await choices.nth(0).focus();
    await page.keyboard.press('Enter');
    await expect(dialog.getByText('Correct', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Next', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(dialog.getByRole('heading', { name: 'Let the Boat Dominate the Current' })).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('physics-motion-lab-relative-motion-walkthrough-v1')!))).toContain(5);
  });
}
