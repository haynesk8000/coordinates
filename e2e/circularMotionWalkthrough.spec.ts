import { expect, test, type Locator, type Page } from '@playwright/test';

const walkthroughKey = 'physics-motion-lab-uniform-circular-motion-walkthrough-v1';
const retiredGamesKey = 'physics-motion-lab-uniform-circular-motion-funzone-v1';
async function seed(page: Page) {
  await page.addInitScript(({ walkthroughKey, retiredGamesKey }) => {
    if (localStorage.getItem('physics-motion-lab-users-v1')) return;
    const progress = {
      [walkthroughKey]: '[]',
      [retiredGamesKey]: JSON.stringify({ period: { correct: 20, attempts: 20 }, radial: { correct: 20, attempts: 20 } }),
      'physics-motion-lab-uniform-circular-motion-score': JSON.stringify({ correct: 1, attempts: 2, bySkill: {} }),
    };
    const user = { id: 'circular-walkthrough-test', firstName: 'Circular', lastName: 'Learner', email: 'circular@example.com', pinHash: '', role: 'student', verified: true, verificationToken: '', progress, createdAt: '2026-01-01T00:00:00.000Z' };
    localStorage.setItem('physics-motion-lab-users-v1', JSON.stringify([user]));
    localStorage.setItem('physics-motion-lab-session-v1', user.id);
  }, { walkthroughKey, retiredGamesKey });
  await page.goto('/');
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.getByRole('tab', { name: 'Uniform Circular Motion', exact: true }).click();
}
async function slider(control: Locator, value: string) {
  await control.fill(value);
}
for (const width of [1280, 320]) {
  test(`circular step entry setup, Fun Zone games, and current scores at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await seed(page);
    const panel = page.getByRole('tabpanel', { name: 'Uniform Circular Motion', exact: true });
    const dialog = page.getByRole('dialog');
    const time = panel.getByRole('slider', { name: 'Time', exact: true });
    const speed = panel.getByRole('slider', { name: 'Angular speed', exact: true });
    const next = () => dialog.getByRole('button', { name: 'Next', exact: true }).click();
    const previous = () => dialog.getByRole('button', { name: 'Previous', exact: true }).click();
    await slider(time, '4');
    await panel.getByRole('button', { name: 'Start walkthrough', exact: true }).click();
    await next();
    await expect(dialog.getByText('Uniform Circular Motion · Step 2 of 8')).toBeVisible();
    await expect(time).toHaveValue('0');
    await expect(panel.getByText('θ = 0 rad', { exact: true })).toBeVisible();
    await slider(time, '1.3');
    await next();
    await previous();
    await expect(time).toHaveValue('0');
    await expect(dialog.getByRole('button', { name: 'Next', exact: true })).toBeDisabled();
    await slider(time, '1.3');
    await next();
    await dialog.getByRole('button', { name: 'Tangent to the circle, perpendicular to the radius', exact: true }).click();
    await next();
    await slider(speed, '3');
    await next();
    await dialog.getByRole('button', { name: '4', exact: true }).click();
    await next();
    await panel.getByRole('button', { name: 'Clockwise', exact: true }).click();
    await next();
    await expect(dialog.getByText('Uniform Circular Motion · Step 7 of 8')).toBeVisible();
    await expect(speed).toHaveValue('1');
    await expect(dialog.getByRole('button', { name: 'Next', exact: true })).toBeDisabled();
    await expect(panel.getByText('Speed stays 4 m/s', { exact: true })).toBeVisible();
    await slider(speed, '2.5');
    await next();
    await previous();
    await expect(speed).toHaveValue('1');
    await expect(dialog.getByRole('button', { name: 'Next', exact: true })).toBeDisabled();
    await slider(speed, '2.5');
    await next();
    await dialog.getByRole('button', { name: 'Friction between the tires and the road', exact: true }).click();
    await dialog.getByRole('button', { name: 'Finish', exact: true }).click();
    await expect(panel.getByText('8 of 8 steps complete (100%)', { exact: true })).toBeVisible();
    await panel.getByRole('button', { name: 'Restart walkthrough', exact: true }).click();
    await next();
    await expect(time).toHaveValue('0');
    await expect(dialog.getByRole('button', { name: 'Next', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Close walkthrough', exact: true }).click();
    const earned = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), walkthroughKey);
    expect(earned).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    await panel.getByRole('tab', { name: 'Fun Zone', exact: true }).click();
    await expect(panel.getByRole('tab', { name: 'Fun Zone', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(panel.getByRole('navigation', { name: 'Fun Zone activities' }).getByRole('button')).toHaveCount(5);
    await expect(panel.getByText(/Period Predictor|Radial Racer/)).toHaveCount(0);
    expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).period.correct, retiredGamesKey)).toBe(20);
    await page.getByRole('tab', { name: 'My Progress', exact: true }).click();
    const progress = page.getByRole('tabpanel', { name: 'My Progress', exact: true });
    const circular = progress.locator('[data-topic="uniform-circular-motion"]');
    await expect(circular.locator('[data-activity]')).toHaveCount(7);
    await expect(circular.getByLabel('Walkthrough score', { exact: true })).toHaveText('100%');
    await expect(circular.getByLabel('Quiz score', { exact: true })).toHaveText('50%');
    await expect(circular.getByLabel('Uniform Circular Motion score', { exact: true })).toHaveText('21.4%');
    await expect(progress.getByLabel('Overall score', { exact: true })).toHaveText('4.3%');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
