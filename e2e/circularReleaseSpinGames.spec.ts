import { expect, test, type Page } from '@playwright/test';
import { releaseChallenges, spinChallenges } from '../src/physics/circularReleaseSpinGames';
import { circularCompletionKey } from '../src/progress/circularCompletion';

async function openGame(page: Page, name: string) {
  await page.addInitScript(() => {
    if (localStorage.getItem('physics-motion-lab-users-v1')) return;
    const user = { id: 'circular-release-spin', firstName: 'Circular', lastName: 'Player', email: 'circular-player@example.com', pinHash: '', role: 'student', verified: true, verificationToken: '', progress: {}, createdAt: '2026-01-01T00:00:00.000Z' };
    localStorage.setItem('physics-motion-lab-users-v1', JSON.stringify([user]));
    localStorage.setItem('physics-motion-lab-session-v1', user.id);
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.getByRole('tab', { name: 'Uniform Circular Motion', exact: true }).click();
  await page.getByRole('tab', { name: 'Fun Zone', exact: true }).click();
  await page.getByRole('navigation', { name: 'Fun Zone activities' }).getByRole('button', { name: new RegExp(name) }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
}
async function completion(page: Page, id: string): Promise<number[]> {
  return page.evaluate(({ key, id }) => JSON.parse(localStorage.getItem(key)!)[id], { key: circularCompletionKey, id });
}
async function assertSavedWin(page: Page, gameId: string, label: string) {
  expect(await completion(page, gameId)).toEqual([0, 1, 2, 3, 4]);
  const snapshot = await page.evaluate(({ key, gameId }) => {
    const user = JSON.parse(localStorage.getItem('physics-motion-lab-users-v1')!).find((user: { id: string }) => user.id === 'circular-release-spin');
    return JSON.parse(user.progress[key])[gameId];
  }, { key: circularCompletionKey, gameId });
  expect(snapshot).toEqual([0, 1, 2, 3, 4]);
  await page.getByRole('button', { name: 'Restart', exact: true }).click();
  expect(await completion(page, gameId)).toEqual([0, 1, 2, 3, 4]);
  await page.getByRole('tab', { name: 'My Progress', exact: true }).click();
  const progress = page.getByRole('tabpanel', { name: 'My Progress', exact: true });
  await expect(progress.getByLabel(`${label} score`, { exact: true })).toHaveText('100%');
  await expect(progress.getByLabel('Uniform Circular Motion score', { exact: true })).toHaveText('14.3%');
  await expect(progress.getByLabel('Overall score', { exact: true })).toHaveText('2.9%');
  await page.reload();
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.getByRole('tab', { name: 'My Progress', exact: true }).click();
  await expect(progress.getByLabel(`${label} score`, { exact: true })).toHaveText('100%');
}
test('Release to Rescue delivers five capsules and preserves unique completion at 320px', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 320, height: 844 });
  await openGame(page, 'Release to Rescue');
  for (const [round, challenge] of releaseChallenges.entries()) {
    await page.getByRole('spinbutton', { name: 'Release angle (degrees)', exact: true }).fill(String(Math.round(challenge.solutionAngle * 180 / Math.PI)));
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await expect.poll(() => completion(page, 'release-rescue'), { timeout: 12000 }).toEqual(Array.from({ length: round + 1 }, (_, i) => i));
    await expect(page.getByRole('status').filter({ hasText: 'Supplies delivered!' })).toBeVisible();
    if (round === 0) {
      await page.screenshot({ path: '/tmp/circular-release-mobile.png', fullPage: true });
      await page.getByRole('button', { name: 'Replay', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Replay', exact: true })).toBeEnabled({ timeout: 12000 });
      expect(await completion(page, 'release-rescue')).toEqual([0]);
      await expect(page.getByRole('status').filter({ hasText: 'Replay awards no additional progress.' })).toBeVisible();
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (round < 4) await page.getByRole('button', { name: 'Next Challenge', exact: true }).click();
  }
  await expect(page.getByText('Five capsules delivered! The rescue station celebrates. ✨', { exact: true })).toBeVisible();
  await assertSavedWin(page, 'release-rescue', 'Release to Rescue');
});
test('Spin Lab completes five comparisons and preserves unique completion at 390px', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  await openGame(page, 'Spin Lab Showdown');
  await expect(page.getByRole('button', { name: 'Spin', exact: true })).toBeDisabled();
  for (const [round, challenge] of spinChallenges.entries()) {
    if (challenge.adjustable.includes('radiusA')) await page.getByRole('spinbutton', { name: 'Robot A radius (m)', exact: true }).fill(String(challenge.solution.radiusA));
    if (challenge.adjustable.includes('omegaA')) await page.getByRole('spinbutton', { name: 'Robot A angular speed (rad/s)', exact: true }).fill(String(challenge.solution.omegaA));
    await page.getByRole('textbox', { name: 'Your prediction', exact: true }).fill('My settings should achieve the requested relationship.');
    await page.getByRole('button', { name: 'Spin', exact: true }).click();
    await expect.poll(() => completion(page, 'spin-lab'), { timeout: 12000 }).toEqual(Array.from({ length: round + 1 }, (_, i) => i));
    await expect(page.getByRole('status').filter({ hasText: 'Comparison achieved!' })).toBeVisible();
    if (round === 0) {
      await page.screenshot({ path: '/tmp/circular-spin-mobile.png', fullPage: true });
      await page.getByRole('button', { name: 'Replay', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Replay', exact: true })).toBeEnabled({ timeout: 12000 });
      expect(await completion(page, 'spin-lab')).toEqual([0]);
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (round < 4) await page.getByRole('button', { name: 'Next Challenge', exact: true }).click();
  }
  await expect(page.getByText('All five dance-floor sections powered! Robot dance celebration! ✨', { exact: true })).toBeVisible();
  await assertSavedWin(page, 'spin-lab', 'Spin Lab Showdown');
});
