import { expect, test, type Page } from '@playwright/test';
import { observedVelocity, observerChallenges, observerNames, velocityAnswer } from '../src/physics/relativeObserverGame';

const storageKey = 'physics-motion-lab-relative-motion-funzone-v1';
const games = ['River Rescue', 'Catch That Truck!', 'Whose Motion Is It?'];

async function openGames(page: Page) {
  await page.addInitScript(() => {
    const user = { id: 'relative-games-test', firstName: 'Relative', lastName: 'Games', email: 'games@example.com', pinHash: '', role: 'student', verified: true, verificationToken: '', progress: {}, createdAt: '2026-01-01T00:00:00.000Z' };
    localStorage.setItem('physics-motion-lab-users-v1', JSON.stringify([user]));
    localStorage.setItem('physics-motion-lab-session-v1', user.id);
  });
  await page.goto('/');
  const login = page.getByRole('button', { name: 'Login', exact: true });
  if (await login.isVisible()) await login.click();
  await page.getByRole('tablist', { name: 'Physics topics' }).getByRole('tab', { name: 'Relative Motion', exact: true }).click();
  await page.getByRole('tab', { name: 'Fun Zone', exact: true }).click();
}

for (const width of [1280, 390]) {
  test(`Relative Motion exposes three readable game introductions at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openGames(page);
    const selector = page.getByRole('navigation', { name: 'Fun Zone activities' });
    await expect(selector.getByRole('button')).toHaveCount(3);
    await expect(selector.getByRole('button', { name: /Sky Delivery|Space Docking Academy|Catch That Train/ })).toHaveCount(0);
    for (const name of games) {
      await selector.getByRole('button', { name: new RegExp(name.replace(/[!?]/g, '.')) }).click();
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Restart', exact: true })).toBeVisible();
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('Whose Motion preserves observer frames, retries, unique progress and saved totals', async ({ page }) => {
  await openGames(page);
  const selector = page.getByRole('navigation', { name: 'Fun Zone activities' });
  await selector.getByRole('button', { name: /Whose Motion Is It/ }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const stats = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)!)['whose-motion'], storageKey);
  const first = observerChallenges[0];
  const firstAnswer = observedVelocity(first, first.target, first.observer);
  await page.getByRole('group', { name: 'Velocity answers' }).getByRole('button', { name: velocityAnswer(firstAnswer + 2), exact: true }).click();
  await expect.poll(async () => (await stats()).attempts).toBe(1);
  await expect.poll(async () => (await stats()).correct).toBe(0);
  for (const [index, challenge] of observerChallenges.entries()) {
    const answer = observedVelocity(challenge, challenge.target, challenge.observer);
    const choices = page.getByRole('group', { name: 'Velocity answers' });
    await expect(choices.getByRole('button')).toHaveCount(4);
    await choices.getByRole('button', { name: velocityAnswer(answer), exact: true }).click();
    await expect.poll(async () => (await stats()).correct).toBe(index + 1);
    await expect(choices.getByRole('button', { name: velocityAnswer(answer), exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: `View from ${observerNames[challenge.observer]}`, exact: true })).toHaveAttribute('aria-pressed', 'true');
    const observer = page.getByTestId(`observer-${challenge.observer}`);
    const position = await observer.getAttribute('transform');
    await page.getByRole('button', { name: 'Replay', exact: true }).click();
    await page.waitForTimeout(150);
    await expect(observer).toHaveAttribute('transform', position!);
    await page.getByRole('button', { name: 'View from passenger', exact: true }).click();
    const passengerPosition = await page.getByTestId('observer-passenger').getAttribute('transform');
    await page.waitForTimeout(100);
    await expect(page.getByTestId('observer-passenger')).toHaveAttribute('transform', passengerPosition!);
    await expect.poll(async () => (await stats()).correct).toBe(index + 1);
    await expect.poll(async () => (await stats()).attempts).toBe(index + 2);
    if (index < 4) await page.getByRole('button', { name: 'Next Challenge', exact: true }).click();
  }
  await expect(page.getByText(/Five lights!/)).toBeVisible();
  await selector.getByRole('button', { name: /River Rescue/ }).click();
  await selector.getByRole('button', { name: /Whose Motion Is It/ }).click();
  await expect(page.getByText(/Five lights!/)).toBeVisible();
  await page.getByRole('button', { name: 'Restart', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
  expect(await stats()).toMatchObject({ correct: 5, attempts: 6 });
  await page.reload();
  const login = page.getByRole('button', { name: 'Login', exact: true });
  if (await login.isVisible()) await login.click();
  await page.getByRole('tab', { name: 'Relative Motion', exact: true }).click();
  await page.getByRole('tab', { name: 'Fun Zone', exact: true }).click();
  await page.getByRole('navigation', { name: 'Fun Zone activities' }).getByRole('button', { name: /Whose Motion Is It/ }).click();
  await expect(page.getByText('Saved: 5 completed challenges · 6 attempts', { exact: true })).toBeVisible();
});
