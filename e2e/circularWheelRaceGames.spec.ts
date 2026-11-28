import { expect, test, type Page } from '@playwright/test';
import { racewayChallenges, racewaySpeedRange, wheelChallenges, wheelSolution } from '../src/physics/circularWheelRaceGames';

const completionKey = 'physics-motion-lab-uniform-circular-motion-challenges-v1';
async function openGame(page: Page, title: string) {
  await page.addInitScript(() => {
    const user = { id: 'wheel-race-test', firstName: 'Circular', lastName: 'Tester', email: 'circular@example.com', pinHash: '', role: 'student', verified: true, verificationToken: '', progress: {}, createdAt: '2026-01-01T00:00:00.000Z' };
    if (!localStorage.getItem('physics-motion-lab-users-v1')) {
      localStorage.setItem('physics-motion-lab-users-v1', JSON.stringify([user]));
      localStorage.setItem('physics-motion-lab-session-v1', user.id);
    }
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.getByRole('tab', { name: 'Uniform Circular Motion', exact: true }).click();
  await page.getByRole('tab', { name: 'Fun Zone', exact: true }).click();
  await page.getByRole('navigation', { name: 'Fun Zone activities' }).getByRole('button', { name: new RegExp(title) }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
}
async function saved(page: Page, game: string): Promise<number[]> {
  return page.evaluate(({ key, game }) => JSON.parse(localStorage.getItem(key) ?? '{}')[game] ?? [], { key: completionKey, game });
}
async function noOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

test('Carnival Wheel completes five specifications with upright cars and duplicate-safe replay at 390px', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await openGame(page, 'Carnival Wheel Commander');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByText(/measured ride misses/)).toBeVisible({ timeout: 7000 });
  expect(await saved(page, 'carnival-wheel')).toEqual([]);
  await noOverflow(page);
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  for (const [index, challenge] of wheelChallenges.entries()) {
    const solution = wheelSolution(challenge);
    if (challenge.control === 'both') await page.getByLabel('Wheel radius', { exact: true }).fill(String(solution.radius));
    await page.getByLabel(challenge.control === 'rpm' ? 'Wheel rotation rate' : 'Wheel angular speed', { exact: true }).fill(String(challenge.control === 'rpm' ? 8 : solution.omega));
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Run', exact: true })).toBeDisabled();
    await expect(page.getByTestId('wheel-car-0')).toHaveAttribute('transform', /^translate\(/);
    await expect(page.getByText('Ride specification met!', { exact: true })).toBeVisible({ timeout: 7000 });
    await expect.poll(() => saved(page, 'carnival-wheel')).toEqual(Array.from({ length: index + 1 }, (_, value) => value));
    const transforms = await page.locator('[data-testid^="wheel-car-"]').evaluateAll(cars => cars.map(car => car.getAttribute('transform')));
    expect(transforms).toHaveLength(8);
    expect(transforms.every(transform => transform?.startsWith('translate(') && !transform.includes('rotate'))).toBe(true);
    await noOverflow(page);
    if (index === 0) {
      await page.getByRole('button', { name: 'Replay', exact: true }).click();
      await expect(page.getByText(/Replay does not award progress/)).toBeVisible({ timeout: 7000 });
      expect(await saved(page, 'carnival-wheel')).toEqual([0]);
    }
    if (index < 4) await page.getByRole('button', { name: 'Next Challenge', exact: true }).click();
  }
  await expect(page.getByText(/whole carnival is celebrating/)).toBeVisible();
  await expect(page.getByRole('timer', { name: 'Wheel simulation timer' })).toHaveText(/Simulation time: 10 s/);
  await page.getByRole('timer', { name: 'Wheel simulation timer' }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: '/tmp/circular-wheel-390.png', fullPage: true });
  await page.getByRole('button', { name: 'Restart', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
  expect(await saved(page, 'carnival-wheel')).toEqual([0, 1, 2, 3, 4]);
});

test('Raceway awards five physically safe laps, rejects skid and slow attempts, and preserves progress at 320px', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 844 });
  await openGame(page, 'Raceway Curve Master');
  const speedInput = page.getByLabel('Raceway car speed numerical input', { exact: true });
  await speedInput.fill('30');
  await page.getByRole('button', { name: 'Race', exact: true }).click();
  await expect(page.getByText(/Not enough grip:/)).toBeVisible({ timeout: 7000 });
  expect(await saved(page, 'raceway-curve')).toEqual([]);
  await expect(page.getByRole('img', { name: /departing along its initial tangent/ })).toBeVisible();
  await noOverflow(page);
  await page.screenshot({ path: '/tmp/circular-raceway-skid-320.png', fullPage: true });
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await speedInput.fill('1');
  await page.getByRole('button', { name: 'Race', exact: true }).click();
  await expect(page.getByText(/lap was too slow/)).toBeVisible({ timeout: 7000 });
  expect(await saved(page, 'raceway-curve')).toEqual([]);
  for (const [index, challenge] of racewayChallenges.entries()) {
    const range = racewaySpeedRange(challenge);
    await speedInput.fill(String((range.min + range.max) / 2));
    await page.getByRole('button', { name: 'Race', exact: true }).click();
    await expect(page.getByText(/Safe lap completed within/)).toBeVisible({ timeout: 7000 });
    await expect.poll(() => saved(page, 'raceway-curve')).toEqual(Array.from({ length: index + 1 }, (_, value) => value));
    await noOverflow(page);
    if (index === 0) {
      await page.getByRole('button', { name: 'Replay', exact: true }).click();
      await expect(page.getByText(/Replay does not award progress/)).toBeVisible({ timeout: 7000 });
      expect(await saved(page, 'raceway-curve')).toEqual([0]);
    }
    if (index < 4) await page.getByRole('button', { name: 'Next Challenge', exact: true }).click();
  }
  await expect(page.getByText(/Five track badges!/)).toBeVisible();
  await page.screenshot({ path: '/tmp/circular-raceway-win-320.png', fullPage: true });
  const snapshot = await page.evaluate(() => JSON.parse(localStorage.getItem('physics-motion-lab-users-v1')!)[0].progress);
  expect(JSON.parse(snapshot[completionKey])['raceway-curve']).toEqual([0, 1, 2, 3, 4]);
  await page.reload();
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.getByRole('tab', { name: 'My Progress', exact: true }).click();
  await expect(page.getByLabel('Raceway Curve Master score', { exact: true })).toHaveText('100%');
});
