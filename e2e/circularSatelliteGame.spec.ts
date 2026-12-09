import { expect, test, type Page } from '@playwright/test';
import { circularSpeed, getOrbitalChallenge, planetOptions, planets } from '../src/physics/satelliteOrbitGame';
import { circularCompletionKey, orbitalPlanetKey } from '../src/progress/circularCompletion';

const accountId = 'orbital-challenge-browser-test';
async function seed(page: Page, completed: number[] = []) {
  await page.addInitScript(({ id, completed, completionKey }) => {
    if (localStorage.getItem('physics-motion-lab-users-v1')) return;
    const user = { id, firstName: 'Orbit', lastName: 'Explorer', email: 'orbit@example.com', pinHash: '', role: 'student', verified: true, verificationToken: '', progress: { [completionKey]: JSON.stringify({ 'satellite-orbit': completed }) }, createdAt: '2026-01-01T00:00:00.000Z' };
    localStorage.setItem('physics-motion-lab-users-v1', JSON.stringify([user]));
    localStorage.setItem('physics-motion-lab-session-v1', id);
  }, { id: accountId, completed, completionKey: circularCompletionKey });
  await page.goto('/');
  await page.getByRole('button', { name: 'Login', exact: true }).click();
}
async function openGame(page: Page) {
  await page.getByRole('tab', { name: 'Uniform Circular Motion', exact: true }).click();
  await page.getByRole('tab', { name: 'Fun Zone', exact: true }).click();
  await page.getByRole('navigation', { name: 'Fun Zone activities' }).getByRole('button', { name: /Orbital Challenge/ }).click();
}
async function savedRounds(page: Page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}')['satellite-orbit'] ?? [], circularCompletionKey);
}
async function accountRounds(page: Page) {
  return page.evaluate(({ key, id }) => {
    const user = JSON.parse(localStorage.getItem('physics-motion-lab-users-v1') ?? '[]').find((item: { id: string }) => item.id === id);
    return JSON.parse(user?.progress?.[key] ?? '{}')['satellite-orbit'] ?? [];
  }, { key: circularCompletionKey, id: accountId });
}
const answer = (page: Page) => page.getByLabel('Orbital speed answer (m/s)', { exact: true });
const launch = (page: Page) => page.getByRole('button', { name: 'Launch / Check Orbit', exact: true });
async function assertScale(page: Page, expectedRatio: number) {
  const target = page.getByTestId('orbital-target-circle');
  const image = page.getByTestId('orbital-planet-image');
  const actualRatio = await target.evaluate((circle) => {
    const planetBoundary = circle.ownerDocument.querySelector('[data-testid="orbital-planet-boundary"]')!;
    return circle.getBoundingClientRect().width / planetBoundary.getBoundingClientRect().width;
  });
  expect(actualRatio).toBeCloseTo(expectedRatio, 2);
  await expect(image).toBeVisible();
  expect(Number(await image.getAttribute('data-body-radius'))).toBeCloseTo(Number(await page.getByTestId('orbital-planet-boundary').getAttribute('r')), 5);
  const fits = await target.evaluate((circle) => {
    const scene = (circle as SVGElement).ownerSVGElement!.getBoundingClientRect();
    const orbit = circle.getBoundingClientRect();
    return orbit.left >= scene.left - 1 && orbit.right <= scene.right + 1 && orbit.top >= scene.top - 1 && orbit.bottom <= scene.bottom + 1;
  });
  expect(fits).toBe(true);
}

test('Orbital Challenge unlocks Earth then Mars, blocks impossible synchronous choices, and saves distinct progress', async ({ page }) => {
  test.setTimeout(150000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await seed(page); await openGame(page);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Challenge planet', exact: true })).toHaveCount(0);
  for (let round = 0; round < 5; round++) {
    if (round === 3) {
      const selector = page.getByRole('combobox', { name: 'Challenge planet', exact: true });
      await expect(selector.locator('option')).toHaveCount(7);
      await selector.selectOption('mars');
    }
    if (round === 4) {
      const selector = page.getByRole('combobox', { name: 'Challenge planet', exact: true });
      for (const planet of ['mercury', 'venus']) {
        await selector.selectOption(planet);
        if (await launch(page).count()) await expect(launch(page)).toBeDisabled();
        await expect(page.getByText(/Hill|stable|physically viable|synchronous orbit.*not|cannot.*synchronous/i).first()).toBeVisible();
        expect(await savedRounds(page)).toEqual([0, 1, 2, 3]);
      }
      await selector.selectOption('mars');
    }
    const challenge = getOrbitalChallenge(round, 'mars')!;
    const radiusInput = page.getByLabel('Calculator orbital radius', { exact: true });
    const calculate = page.getByRole('button', { name: 'Calculate Speed', exact: true });
    await expect(radiusInput).toHaveValue('');
    await expect(calculate).toBeDisabled();
    const radiusFact = page.locator('.cm-orbital-facts > div').filter({ has: page.getByText('Orbital radius r = R + h: center to spacecraft', { exact: true }) });
    const expectedRadiusFact = `${(challenge.orbitalRadius / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 })} km`;
    await expect(radiusFact.locator('dd')).toHaveText(expectedRadiusFact);
    await radiusInput.fill(String(challenge.orbitalRadius / 1000));
    await expect(calculate).toBeEnabled();
    await calculate.click();
    await expect(page.getByLabel('Calculated speed in meters per second', { exact: true })).toBeVisible();
    await expect(radiusFact.locator('dd')).toHaveText(expectedRadiusFact);
    await expect(page.getByText(challenge.title, { exact: false }).first()).toBeVisible();
    await expect(page.getByTestId('orbital-planet-image')).toHaveAttribute('aria-label', `${challenge.planet.name} image`);
    await page.getByRole('button', { name: 'Fit planet and orbit', exact: true }).click();
    await assertScale(page, challenge.orbitalRadius / challenge.planet.radius);
    if (round < 3) {
      const next = page.getByRole('button', { name: 'Next Challenge', exact: true });
      if (await next.count()) await expect(next).toBeDisabled();
    }
    await answer(page).fill(String(circularSpeed(challenge.planet.mass, challenge.orbitalRadius)));
    await launch(page).click();
    if (round === 1) {
      await page.waitForTimeout(400);
      await page.getByRole('tab', { name: 'My Progress', exact: true }).click();
      const spacecraft = page.getByTestId('orbital-spacecraft');
      const pausedTransform = await spacecraft.getAttribute('transform');
      await page.waitForTimeout(6500);
      expect(await spacecraft.getAttribute('transform')).toBe(pausedTransform);
      expect(await savedRounds(page)).toEqual([0]);
      await page.getByRole('tab', { name: 'Uniform Circular Motion', exact: true }).click();
      await expect.poll(() => spacecraft.getAttribute('transform')).not.toBe(pausedTransform);
    }
    await expect.poll(() => savedRounds(page), { timeout: 12000 }).toEqual(Array.from({ length: round + 1 }, (_, id) => id));
    await expect.poll(() => accountRounds(page)).toEqual(Array.from({ length: round + 1 }, (_, id) => id));
    if (round === 0) {
      await page.waitForTimeout(6500);
      const satellite = page.getByTestId('orbital-spacecraft');
      const positionAfterSixSeconds = await satellite.getAttribute('transform');
      await expect.poll(() => satellite.getAttribute('transform')).not.toBe(positionAfterSixSeconds);
      await page.getByRole('button', { name: 'Replay', exact: true }).click();
      await page.waitForTimeout(500);
      expect(await savedRounds(page)).toEqual([0]);
      await page.getByRole('button', { name: 'Retry', exact: true }).click();
      await answer(page).fill(String(circularSpeed(challenge.planet.mass, challenge.orbitalRadius)));
      await launch(page).click();
      expect(await savedRounds(page)).toEqual([0]);
      await page.setViewportSize({ width: 390, height: 900 });
      await page.screenshot({ path: '/tmp/orbital-earth-mobile.png', fullPage: true });
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (round < 4) await page.getByRole('button', { name: 'Next Challenge', exact: true }).click();
  }
  await expect(page.locator('.orbital-challenge-game .cm-celebration')).toBeVisible();
  expect(await savedRounds(page)).toEqual([0, 1, 2, 3, 4]);
  await page.getByRole('tab', { name: 'My Progress', exact: true }).click();
  const progress = page.getByRole('tabpanel', { name: 'My Progress', exact: true });
  await expect(progress.getByLabel('Orbital Challenge score', { exact: true })).toHaveText('100%');
  await expect(progress.getByLabel('Uniform Circular Motion score', { exact: true })).toHaveText('33.3%');
  await expect(progress.getByLabel('Overall score', { exact: true })).toHaveText('6.7%');
  await page.reload();
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.getByRole('tab', { name: 'My Progress', exact: true }).click();
  await expect(progress.getByLabel('Orbital Challenge score', { exact: true })).toHaveText('100%');
  await openGame(page);
  await page.getByRole('button', { name: 'Restart', exact: true }).click();
  const start = page.getByRole('button', { name: 'Start', exact: true });
  if (await start.count()) await start.click();
  const firstChallenge = getOrbitalChallenge(0, 'mars')!;
  await answer(page).fill(String(circularSpeed(firstChallenge.planet.mass, firstChallenge.orbitalRadius)));
  await launch(page).click();
  expect(await savedRounds(page)).toEqual([0, 1, 2, 3, 4]);
  expect(await accountRounds(page)).toEqual([0, 1, 2, 3, 4]);
});

test('Orbital calculator uses SI conversion, validates inputs, and labels illustrative failures at 320px', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 320, height: 844 });
  await seed(page); await openGame(page);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const challenge = getOrbitalChallenge(0, 'mars')!;
  const mass = page.getByLabel('Calculator planet mass (kg)', { exact: true });
  const radius = page.getByLabel('Calculator orbital radius', { exact: true });
  const unit = page.getByRole('combobox', { name: 'Calculator radius unit', exact: true });
  const calculate = page.getByRole('button', { name: 'Calculate Speed', exact: true });
  await expect(page.getByLabel('Gravitational constant', { exact: true })).toHaveAttribute('readonly', '');
  await expect(radius).toHaveValue('');
  await expect(calculate).toBeDisabled();
  await radius.fill(String(challenge.orbitalRadius / 1000));
  for (const invalid of ['', '-1', '0']) {
    await mass.fill(invalid);
    await expect(calculate).toBeDisabled();
  }
  await mass.fill(planets.earth.mass.toExponential());
  await unit.selectOption('km');
  for (const invalid of ['', '0', '-1', 'not-a-radius', String(planets.earth.radius / 1000 - 1), String(planets.earth.radius / 1000)]) {
    await radius.fill(invalid);
    await expect(calculate).toBeDisabled();
  }
  await radius.fill(String(challenge.orbitalRadius / 1000));
  const originalAnswer = await answer(page).inputValue();
  await calculate.click();
  const mps = page.getByLabel('Calculated speed in meters per second', { exact: true });
  const mph = page.getByLabel('Calculated speed in miles per hour', { exact: true });
  const expectedSpeed = circularSpeed(challenge.planet.mass, challenge.orbitalRadius);
  const numeric = async (label: typeof mps) => Number((await label.innerText()).replaceAll(',', '').match(/[\d.]+/)![0]);
  expect(await numeric(mps)).toBeCloseTo(expectedSpeed, 0);
  expect(await numeric(mph)).toBeCloseTo(expectedSpeed / .44704, 0);
  expect(await answer(page).inputValue()).toBe(originalAnswer);
  const radiusFact = page.locator('.cm-orbital-facts > div').filter({ has: page.getByText('Orbital radius r = R + h: center to spacecraft', { exact: true }) }).locator('dd');
  const requiredRadiusText = await radiusFact.innerText();
  await radius.fill(String(challenge.orbitalRadius * 1.44 / 1000));
  await calculate.click();
  expect(await numeric(mps)).toBeCloseTo(expectedSpeed / 1.2, 0);
  await expect(radiusFact).toHaveText(requiredRadiusText);
  expect(await answer(page).inputValue()).toBe(originalAnswer);
  await unit.selectOption('m');
  await radius.fill(challenge.orbitalRadius.toExponential());
  await calculate.click();
  expect(await numeric(mps)).toBeCloseTo(expectedSpeed, 0);
  await page.getByRole('button', { name: 'Fit planet and orbit', exact: true }).click();
  await assertScale(page, challenge.orbitalRadius / challenge.planet.radius);
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await page.getByRole('button', { name: 'Zoom out', exact: true }).click();
  await page.getByRole('button', { name: 'Fit planet and orbit', exact: true }).click();
  await assertScale(page, challenge.orbitalRadius / challenge.planet.radius);
  for (const attempt of [{ multiplier: .5, zoomOut: false }, { multiplier: 1.3, zoomOut: false }, { multiplier: 1.3, zoomOut: true }]) {
    if (attempt.zoomOut) {
      const zoomOut = page.getByRole('button', { name: 'Zoom out', exact: true });
      for (let click = 0; click < 8 && !(await zoomOut.isDisabled()); click++) await zoomOut.click();
      await expect(zoomOut).toBeDisabled();
    }
    await answer(page).fill(String(expectedSpeed * attempt.multiplier)); await launch(page).click();
    await expect(page.getByText(attempt.multiplier < 1 ? /too low/i : /too high/i).last()).toBeVisible();
    await expect(page.getByText(/illustrative/i).last()).toBeVisible();
    await expect(page.getByText(/elliptical/i).last()).toBeVisible();
    const point = () => page.getByTestId('orbital-spacecraft').evaluate((spacecraft) => {
      const coordinate = spacecraft.getAttribute('transform')!.match(/translate\(([-\d.e+]+)[ ,]+([-\d.e+]+)\)/)!;
      return { x: Number(coordinate[1]) - 300, y: Number(coordinate[2]) - 260 };
    });
    const distance = async () => { const position = await point(); return Math.hypot(position.x, position.y); };
    const initialOrbitRadius = Number(await page.getByTestId('orbital-target-circle').getAttribute('r'));
    if (attempt.multiplier < 1) await expect.poll(distance).toBeLessThan(initialOrbitRadius);
    else {
      await expect(page.getByText(/outward spiral/i).last()).toBeVisible();
      await expect.poll(distance).toBeGreaterThan(initialOrbitRadius + 1);
      const first = await point();
      await page.waitForTimeout(450);
      const second = await point();
      expect(Math.hypot(second.x, second.y)).toBeGreaterThan(Math.hypot(first.x, first.y));
      const angleChange = Math.atan2(first.x * second.y - first.y * second.x, first.x * second.x + first.y * second.y);
      expect(Math.abs(angleChange)).toBeGreaterThan(.1);
      if (!attempt.zoomOut) await page.getByRole('img', { name: /Earth and target orbit at true relative scale/ }).screenshot({ path: '/tmp/orbital-outward-spiral-mobile.png' });
      await expect.poll(() => page.getByTestId('orbital-spacecraft').evaluate((spacecraft) => {
        const scene = (spacecraft as SVGElement).ownerSVGElement!.getBoundingClientRect();
        const ship = spacecraft.getBoundingClientRect();
        return ship.right < scene.left || ship.left > scene.right || ship.bottom < scene.top || ship.top > scene.bottom;
      }), { timeout: 12000 }).toBe(true);
    }
    expect(await savedRounds(page)).toEqual([]);
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
  }
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: '/tmp/orbital-calculator-mobile.png', fullPage: true });
});


test('all seven planet photos and low-orbit diagrams retain physical radius ratios at 320px', async ({ page }) => {
  test.setTimeout(45000);
  await page.setViewportSize({ width: 320, height: 844 });
  await seed(page, [0, 1, 2]); await openGame(page);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const selector = page.getByRole('combobox', { name: 'Challenge planet', exact: true });
  const photos = new Set<string>();
  for (const planet of planetOptions.filter(planet => planet.id !== 'earth')) {
    await selector.selectOption(planet.id);
    await page.getByRole('button', { name: 'Fit planet and orbit', exact: true }).click();
    const challenge = getOrbitalChallenge(3, planet.id)!;
    await expect(page.getByLabel('Calculator orbital radius', { exact: true })).toHaveValue('');
    await expect(page.getByRole('button', { name: 'Calculate Speed', exact: true })).toBeDisabled();
    await page.getByLabel('Calculator orbital radius', { exact: true }).fill(String(challenge.orbitalRadius / 1000));
    await expect(page.getByTestId('orbital-planet-image')).toHaveAttribute('aria-label', `${planet.name} image`);
    const photo = await page.getByTestId('orbital-planet-image').getAttribute('href');
    expect(photo).toBeTruthy(); photos.add(photo!);
    expect((await page.request.get(photo!)).ok()).toBe(true);
    await assertScale(page, challenge.orbitalRadius / planet.radius);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (planet.id === 'saturn') {
      const scene = page.getByRole('img', { name: /Saturn and target orbit at true relative scale/ });
      await scene.screenshot({ path: '/tmp/orbital-saturn-fit-mobile.png' });
    }
  }
  expect(photos.size).toBe(7);
  expect(await savedRounds(page)).toEqual([0, 1, 2]);
  expect(await page.evaluate(key => localStorage.getItem(key), orbitalPlanetKey)).toBe(JSON.stringify('neptune'));
  const savedPlanet = await page.evaluate(({ key, id }) => JSON.parse(localStorage.getItem('physics-motion-lab-users-v1')!).find((user: { id: string }) => user.id === id).progress[key], { key: orbitalPlanetKey, id: accountId });
  expect(savedPlanet).toBe(JSON.stringify('neptune'));
  await page.reload();
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await openGame(page);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Challenge planet', exact: true })).toHaveValue('neptune');
  expect(await savedRounds(page)).toEqual([0, 1, 2]);
});
