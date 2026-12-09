import { expect, test } from '@playwright/test';

const completionKey = 'physics-motion-lab-uniform-circular-motion-challenges-v1';
const completions = {
  'satellite-orbit': [0],
  'carnival-wheel': [0, 1, 2, 3, 4],
  'raceway-curve': [0, 1, 2, 3, 4],
  'release-rescue': [0, 1, 2, 3, 4],
  'spin-lab': [0, 1, 2, 3, 4],
};

for (const width of [1280, 320]) {
  test(`circular Fun Zone offers only Orbital Challenge and preserves retired records at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(({ completionKey, completions }) => {
      if (localStorage.getItem('physics-motion-lab-users-v1')) return;
      const user = { id: 'circular-activities', firstName: 'Circular', lastName: 'Learner', email: 'circular@example.com', pinHash: '', role: 'student', verified: true, verificationToken: '', progress: { [completionKey]: JSON.stringify(completions) }, createdAt: '2026-01-01T00:00:00.000Z' };
      localStorage.setItem('physics-motion-lab-users-v1', JSON.stringify([user]));
      localStorage.setItem('physics-motion-lab-session-v1', user.id);
    }, { completionKey, completions });
    await page.goto('/');
    await page.getByRole('button', { name: 'Login', exact: true }).click();
    await page.getByRole('tab', { name: 'Uniform Circular Motion', exact: true }).click();
    await page.getByRole('tab', { name: 'Fun Zone', exact: true }).click();
    const selector = page.getByRole('navigation', { name: 'Fun Zone activities' });
    await expect(selector.getByRole('button')).toHaveCount(1);
    await expect(selector.getByRole('button', { name: /Orbital Challenge/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Orbital Challenge', exact: true })).toBeVisible();
    await expect(page.getByRole('progressbar', { name: 'Orbital Challenge completion' })).toHaveAttribute('value', '1');
    await page.getByRole('button', { name: 'Restart', exact: true }).click();
    await page.getByRole('tab', { name: 'My Progress', exact: true }).click();
    const progress = page.getByRole('tabpanel', { name: 'My Progress', exact: true });
    const circular = progress.locator('[data-topic="uniform-circular-motion"]');
    await expect(circular.locator('[data-activity]')).toHaveCount(3);
    await expect(circular.getByLabel('Orbital Challenge score', { exact: true })).toHaveText('20%');
    await expect(circular.getByLabel('Uniform Circular Motion score', { exact: true })).toHaveText('6.7%');
    await expect(progress.getByLabel('Overall score', { exact: true })).toHaveText('1.3%');
    await expect(page.getByText(/Carnival Wheel Commander|Raceway Curve Master|Release to Rescue|Spin Lab Showdown/)).toHaveCount(0);
    expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), completionKey)).toEqual(completions);
    await page.reload();
    await page.getByRole('button', { name: 'Login', exact: true }).click();
    await page.getByRole('tab', { name: 'My Progress', exact: true }).click();
    await expect(progress.getByLabel('Orbital Challenge score', { exact: true })).toHaveText('20%');
    expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), completionKey)).toEqual(completions);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
