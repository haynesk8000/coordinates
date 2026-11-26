import { expect, test } from '@playwright/test';
import { generateChallenge } from '../src/physics/motionChallengeGames';

test('three Motion Diagrams matching games support keyboard answers, replay, progress, restart, and mobile layouts', async ({ page }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    const user = { id: 'motion-game-test', firstName: 'Motion', lastName: 'Test', email: 'motion@example.com', pinHash: '', role: 'student', verified: true, verificationToken: '', progress: {}, createdAt: '2026-01-01T00:00:00.000Z' };
    localStorage.setItem('physics-motion-lab-users-v1', JSON.stringify([user]));
    localStorage.setItem('physics-motion-lab-session-v1', user.id);
    Math.random = () => 0.5;
  });
  await page.goto('/');
  const login = page.getByRole('button', { name: 'Login', exact: true });
  if (await login.isVisible()) await login.click();
  await page.getByRole('tablist', { name: 'Physics topics' }).getByRole('tab', { name: 'Motion Diagrams', exact: true }).click();
  const panel = page.getByRole('tabpanel', { name: 'Motion Diagrams', exact: true });
  await panel.getByRole('tab', { name: 'Fun Zone', exact: true }).click();
  const navigation = panel.getByRole('navigation', { name: 'Fun Zone activities' });
  await expect(navigation.getByRole('button')).toHaveCount(3);
  await expect(navigation.getByRole('button', { name: /Missing Dot|Graph Match Express|Turnaround|Vector Repair|Delivery/ })).toHaveCount(0);

  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    for (const name of ['Oil Strike!', 'Rocket Rescue', 'Acceleration Celebration']) {
      await navigation.getByRole('button', { name: new RegExp(name) }).click();
      await expect(panel.getByRole('heading', { name: new RegExp(name) })).toBeVisible();
      await panel.getByRole('button', { name: 'Restart game', exact: true }).click();
      await expect(panel.getByRole('progressbar')).toHaveAttribute('value', '0');
      await expect(panel.getByRole('button', { name: /^Answer [A-D]$/ })).toHaveCount(4);
      await expect(panel.getByRole('button', { name: 'Check answer', exact: true })).toBeDisabled();
      await panel.getByRole('button', { name: 'Replay motion', exact: true }).click();
      const answer = panel.getByRole('button', { name: 'Answer A', exact: true });
      await answer.focus();
      await page.keyboard.press('Enter');
      await panel.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(panel.locator('.fun-feedback:visible')).toBeVisible();
      await expect(panel.getByRole('button', { name: 'Check answer', exact: true })).toBeDisabled();
      await expect(answer).toBeDisabled();
      await panel.getByRole('button', { name: 'Replay motion', exact: true }).click();
      await panel.getByRole('button', { name: 'Next question', exact: true }).click();
      await expect(panel.locator('.fun-feedback:visible')).toHaveCount(0);
      await expect(panel.getByRole('button', { name: 'Check answer', exact: true })).toBeDisabled();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      // The game starts from seed 500000, then Restart game increments it once.
      for (let round = 1; round <= 5; round += 1) {
        const challenge = generateChallenge(round, viewport.width === 1280 ? 500001 : 500002);
        await panel.getByRole('button', { name: `Answer ${String.fromCharCode(65 + challenge.correctIndex)}`, exact: true }).click();
        await panel.getByRole('button', { name: 'Check answer', exact: true }).click();
        if (await panel.getByRole('progressbar').getAttribute('value') === '100') break;
        await panel.getByRole('button', { name: 'Next question', exact: true }).click();
      }
      await expect(panel.getByRole('progressbar')).toHaveAttribute('value', '100');
      await expect(panel.locator('.mc-victory:visible')).toContainText('Victory!');
      await expect(panel.getByRole('img', { name: /100%, victory animation/ })).toBeVisible();
      await page.screenshot({ path: `/tmp/motion-win-${name.replace(/[^a-z]/gi, '').toLowerCase()}-${viewport.width}.png`, fullPage: true });
    }
    await page.screenshot({ path: `/tmp/motion-matching-${viewport.width}.png`, fullPage: true });
  }
  const attemptsBeforeReload = await page.evaluate(() => localStorage.getItem('physics-motion-lab-motion-diagrams-funzone-v1'));
  expect(attemptsBeforeReload).toBeTruthy();
  await page.reload();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('physics-motion-lab-motion-diagrams-funzone-v1')!));
  for (const id of ['oil-strike', 'rocket-rescue', 'acceleration-celebration']) expect(saved[id].attempts).toBeGreaterThanOrEqual(10);
});
