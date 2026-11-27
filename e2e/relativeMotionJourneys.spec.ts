import { expect, test, type Locator, type Page } from '@playwright/test';
import { riverChallenges, skyChallenges } from '../src/physics/relativeTravelGames';
import { trainChallenges, dockChallenges, dockingSolution } from '../src/physics/relativeTrainDockGames';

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
for (const kind of ['river', 'sky'] as const) {
  test(`${kind} navigation completes five distinct challenges and replay earns no extra point`, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: kind === 'river' ? 320 : 390, height: 844 });
    await openGame(page, kind === 'river' ? 'River Rescue' : 'Sky Delivery');
    const challenges = kind === 'river' ? riverChallenges : skyChallenges;
    const id = kind === 'river' ? 'river-rescue' : 'sky-delivery';
    for (const [index, challenge] of challenges.entries()) {
      await setRange(page.getByRole('slider', { name: kind === 'river' ? 'River Rescue heading' : 'Sky Delivery heading' }), challenge.solutionHeading);
      if (kind === 'river' || index >= 2) await setRange(page.getByRole('slider', { name: kind === 'river' ? 'Boat speed relative to water' : 'Plane airspeed' }), challenge.speed);
      await page.getByRole('combobox', { name: kind === 'river' ? 'Predict your landing' : 'Predict your ground-track direction' }).selectOption(kind === 'river' ? 'inside' : 'north');
      await page.getByRole('button', { name: kind === 'river' ? 'Launch' : 'Take Off', exact: true }).click();
      await expect.poll(async () => (await points(page, id)).correct).toBe(index + 1);
      if (index === 0) {
        await page.getByRole('button', { name: 'Replay', exact: true }).click();
        await expect(page.getByRole('button', { name: 'Replay', exact: true })).toBeEnabled();
        expect(await points(page, id)).toMatchObject({ correct: 1, attempts: 1 });
      }
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (index < 4) await page.getByRole('button', { name: 'Next Challenge', exact: true }).click();
    }
    await expect(page.getByText(kind === 'river' ? 'All five campers are safe!' : 'Five deliveries — the town is celebrating!')).toBeVisible();
    expect(await points(page, id)).toMatchObject({ correct: 5, attempts: 5 });
  });
}
test('trains transfer five packages with signed velocities and ride-along frames', async ({ page }) => {
  test.setTimeout(60000);
  await openGame(page, 'Catch That Train');
  for (const [index, challenge] of trainChallenges.entries()) {
    await setRange(page.getByRole('slider', { name: 'Train A velocity relative to ground' }), challenge.solutionVelocityA);
    await page.getByLabel('Predict the initial separation').selectOption('Approach');
    await page.getByLabel('Ride Along').selectOption('A');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await expect(page.getByText(/simulation is paused at alignment/)).toBeVisible();
    await page.getByRole('button', { name: 'Transfer', exact: true }).click();
    await expect.poll(async () => (await points(page, 'catch-train')).correct).toBe(index + 1);
    if (index < 4) await page.getByRole('button', { name: 'Next Challenge', exact: true }).click();
  }
  await expect(page.getByText(/Five packages delivered!/)).toBeVisible();
});
test('spacecraft docks safely in five progressively harder scenarios', async ({ page }) => {
  test.setTimeout(60000);
  await openGame(page, 'Space Docking Academy');
  for (const [index, challenge] of dockChallenges.entries()) {
    const solution = dockingSolution(challenge);
    await setRange(page.getByRole('slider', { name: 'Spacecraft x velocity relative to external frame' }), solution.x);
    if (index >= 2) await setRange(page.getByRole('slider', { name: 'Spacecraft y velocity relative to external frame' }), solution.y);
    await page.getByRole('combobox', { name: 'Reference frame', exact: true }).selectOption('station');
    await page.getByRole('button', { name: 'Approach', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Dock', exact: true })).toBeEnabled();
    await page.getByRole('button', { name: 'Dock', exact: true }).click();
    await expect(page.getByText(/Unsafe docking:/)).toBeVisible();
    expect((await points(page, 'space-docking')).correct).toBe(index);
    await setRange(page.getByRole('slider', { name: 'Spacecraft x velocity relative to external frame' }), challenge.stationVelocity.x);
    if (index >= 2) await setRange(page.getByRole('slider', { name: 'Spacecraft y velocity relative to external frame' }), challenge.stationVelocity.y);
    await page.getByRole('button', { name: 'Dock', exact: true }).click();
    await expect.poll(async () => (await points(page, 'space-docking')).correct).toBe(index + 1);
    if (index < 4) await page.getByRole('button', { name: 'Next Challenge', exact: true }).click();
  }
  await expect(page.getByText(/Five safe dockings!/)).toBeVisible();
});
