import { createHash } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

const userKey = 'physics-motion-lab-users-v1';
const sessionKey = 'physics-motion-lab-session-v1';
const score = (correct: number, attempts: number) => JSON.stringify({ correct, attempts, bySkill: {} });
const stats = (correct: number, attempts: number) => ({ correct, attempts, streak: 0 });
const pinHash = createHash('sha256').update('1234').digest('hex');
const adaProgress = {
  'coordinate-explorer-walkthrough-progress-v1': JSON.stringify({ translation: Array.from({ length: 10 }, (_, i) => i + 1), rotation: [] }),
  'physics-motion-lab-projectile-motion-walkthrough-v1': JSON.stringify(Array.from({ length: 8 }, (_, i) => i)),
  'physics-motion-lab-projectile-motion-score': score(1, 2),
  'physics-motion-lab-projectile-motion-funzone-v1': JSON.stringify({ cannon: stats(1, 1) }),
  'physics-motion-lab-uniform-circular-motion-funzone-v1': JSON.stringify({ period: stats(50, 50), radial: stats(50, 50) }),
  'physics-motion-lab-relative-motion-funzone-v1': JSON.stringify({ 'river-rescue': stats(1, 2), 'catch-train': stats(2, 2), 'sky-delivery': stats(50, 50), 'space-docking': stats(50, 50) }),
};
async function seed(page: Page) {
  await page.addInitScript(({ pinHash, adaProgress }) => {
    if (localStorage.getItem('physics-motion-lab-users-v1')) return;
    const base = { lastName: 'Learner', pinHash, role: 'student', verified: true, verificationToken: '', createdAt: '2026-01-01T00:00:00.000Z' };
    localStorage.setItem('physics-motion-lab-users-v1', JSON.stringify([
      { ...base, id: 'ada', firstName: 'Ada', email: 'ada@example.com', progress: adaProgress },
      { ...base, id: 'bob', firstName: 'Bob', email: 'bob@example.com', progress: {} },
    ]));
    localStorage.setItem('physics-motion-lab-session-v1', 'ada');
  }, { pinHash, adaProgress });
  await page.goto('/');
  await page.getByRole('button', { name: 'Login', exact: true }).click();
}
const progressPanel = (page: Page) => page.getByRole('tabpanel', { name: 'My Progress', exact: true });
async function showProgress(page: Page) { await page.getByRole('tab', { name: 'My Progress', exact: true }).click(); }
async function loginAs(page: Page, email: string) {
  await page.getByRole('button', { name: 'Log out', exact: true }).click();
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('4-digit PIN', { exact: true }).fill('1234');
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await showProgress(page);
}
for (const width of [1280, 320]) {
  test(`sixth tab displays weighted scores and every activity at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await seed(page);
    const tabs = page.getByRole('tablist', { name: 'Physics topics' }).getByRole('tab');
    await expect(tabs).toHaveCount(6);
    await expect(tabs.nth(5)).toHaveText('My Progress');
    await showProgress(page);
    const panel = progressPanel(page);
    await expect(panel.getByText('Ada Learner', { exact: true })).toBeVisible();
    await expect(panel.getByLabel('Overall score', { exact: true })).toHaveText('26%');
    await expect(panel.getByLabel('Coordinate Systems score', { exact: true })).toHaveText('16.7%');
    await expect(panel.getByLabel('Projectile Motion score', { exact: true })).toHaveText('83.3%');
    await expect(panel.getByLabel('Relative Motion score', { exact: true })).toHaveText('30%');
    await expect(panel.getByLabel('Uniform Circular Motion score', { exact: true })).toHaveText('0%');
    await expect(panel.locator('[data-topic="uniform-circular-motion"] [data-activity]')).toHaveCount(7);
    await expect(panel.locator('[data-activity]')).toHaveCount(26);
    await expect(panel.getByLabel('Catch That Truck! score', { exact: true })).toHaveText('100%');
    await expect(panel.getByText(/Sky Delivery|Space Docking Academy|Catch That Train|Period Predictor|Radial Racer/)).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
test('scores update immediately, survive reload, and remain with the correct account', async ({ page }) => {
  await seed(page);
  await page.getByRole('tab', { name: 'Relative Motion', exact: true }).click();
  await page.getByRole('tab', { name: 'Fun Zone', exact: true }).click();
  await page.getByRole('navigation', { name: 'Fun Zone activities' }).getByRole('button', { name: /Whose Motion Is It/ }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.getByRole('group', { name: 'Velocity answers' }).getByRole('button', { name: '+10 m/s — right', exact: true }).click();
  await showProgress(page);
  await expect(progressPanel(page).getByLabel('Overall score', { exact: true })).toHaveText('30%');
  // Finish a crossing while My Progress is visible to verify live event updates.
  await page.getByRole('tab', { name: 'Relative Motion', exact: true }).click();
  await page.getByRole('navigation', { name: 'Fun Zone activities' }).getByRole('button', { name: /River Rescue/ }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.getByRole('button', { name: 'Launch', exact: true }).click();
  await showProgress(page);
  await expect(progressPanel(page).getByLabel('Overall score', { exact: true })).toHaveText('30.7%');
  const persisted = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).find((user: { id: string }) => user.id === 'ada').progress, userKey);
  expect(JSON.parse(persisted['physics-motion-lab-relative-motion-funzone-v1'])['whose-motion']).toMatchObject({ correct: 1, attempts: 1 });
  await page.reload();
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await showProgress(page);
  await expect(progressPanel(page).getByLabel('Overall score', { exact: true })).toHaveText('30.7%');
  await loginAs(page, 'bob@example.com');
  await expect(progressPanel(page).getByText('Bob Learner', { exact: true })).toBeVisible();
  await expect(progressPanel(page).getByLabel('Overall score', { exact: true })).toHaveText('0%');
  await expect(progressPanel(page).getByLabel('Catch That Truck! score', { exact: true })).toHaveText('0%');
  await loginAs(page, 'ada@example.com');
  await expect(progressPanel(page).getByText('Ada Learner', { exact: true })).toBeVisible();
  await expect(progressPanel(page).getByLabel('Overall score', { exact: true })).toHaveText('30.7%');
  expect(await page.evaluate(key => localStorage.getItem(key) ?? sessionStorage.getItem(key), sessionKey)).toBe('ada');
});
