import { expect, test, type Locator, type Page } from '@playwright/test';
import { riverChallenges } from '../src/physics/relativeTravelGames';
import { trainChallenges } from '../src/physics/relativeTrainDockGames';

async function openGame(page: Page, name: string) {
  await page.addInitScript(() => {
    const user = { id: 'relative-journey', firstName: 'Game', lastName: 'Test', email: 'journey@example.com', pinHash: '', role: 'student', verified: true, verificationToken: '', progress: {}, createdAt: '2026-01-01T00:00:00.000Z' };
    localStorage.setItem('physics-motion-lab-users-v1', JSON.stringify([user]));
    localStorage.setItem('physics-motion-lab-session-v1', user.id);
  });
  await page.goto('/');
  const login = page.getByRole('button', { name: 'Login', exact: true });
  if (await login.isVisible()) await login.click();
  await page.getByRole('tab', { name: 'Relative Motion', exact: true }).click();
  await page.getByRole('tab', { name: 'Fun Zone', exact: true }).click();
  await page.getByRole('navigation', { name: 'Fun Zone activities' }).getByRole('button', { name: new RegExp(name) }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
}
async function setRange(locator: Locator, value: number) {
  await locator.fill(String(value));
  await locator.dispatchEvent('change');
}
async function points(page: Page, id: string) {
  return page.evaluate(id => JSON.parse(localStorage.getItem('physics-motion-lab-relative-motion-funzone-v1')!)[id], id);
}
test('River Rescue completes five distinct challenges without a landing prediction', async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 320, height: 844 });
  await openGame(page, 'River Rescue');
  await expect(page.getByRole('combobox', { name: /Predict your landing/i })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Launch', exact: true })).toBeEnabled();
  for (const [index, challenge] of riverChallenges.entries()) {
    await setRange(page.getByRole('slider', { name: 'River Rescue heading' }), challenge.solutionHeading);
    await setRange(page.getByRole('slider', { name: 'Boat speed relative to water' }), challenge.speed);
    await page.getByRole('button', { name: 'Launch', exact: true }).click();
    await expect.poll(async () => (await points(page, 'river-rescue')).correct).toBe(index + 1);
    if (index === 0) {
      await page.getByRole('button', { name: 'Replay', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Replay', exact: true })).toBeEnabled();
      expect(await points(page, 'river-rescue')).toMatchObject({ correct: 1, attempts: 1 });
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (index < 4) await page.getByRole('button', { name: 'Next Challenge', exact: true }).click();
  }
  await expect(page.getByText('All five campers are safe!')).toBeVisible();
  expect(await points(page, 'river-rescue')).toMatchObject({ correct: 5, attempts: 5 });
});
test('trucks transfer five packages with signed velocities and ride-along frames', async ({ page }) => {
  test.setTimeout(60000);
  await openGame(page, 'Catch That Truck');
  await expect(page.getByLabel('Predict the initial separation')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Run', exact: true })).toBeEnabled();
  for (const [index, challenge] of trainChallenges.entries()) {
    await setRange(page.getByRole('slider', { name: 'Truck A velocity relative to ground' }), challenge.solutionVelocityA);
    await page.getByLabel('Ride Along').selectOption('A');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await expect(page.getByText(/simulation is paused at alignment/)).toBeVisible();
    await page.getByRole('button', { name: 'Transfer', exact: true }).click();
    await expect.poll(async () => (await points(page, 'catch-train')).correct).toBe(index + 1);
    if (index < 4) await page.getByRole('button', { name: 'Next Challenge', exact: true }).click();
  }
  await expect(page.getByText(/Five packages delivered!/)).toBeVisible();
});
