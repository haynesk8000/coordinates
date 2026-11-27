import { expect, test } from '@playwright/test';
import { generateChallenge, MOVING_OBJECTS } from '../src/physics/motionChallengeGames';

test('all three motion replays face their travel direction and retain centered artwork through reversal', async ({ page }) => {
  test.setTimeout(60_000);
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  await page.addInitScript(() => {
    const user = { id: 'orientation-test', firstName: 'Motion', lastName: 'Test', email: 'orientation@example.com', pinHash: '', role: 'student', verified: true, verificationToken: '', progress: {}, createdAt: '2026-01-01T00:00:00.000Z' };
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
  const reversingRound = Array.from({ length: 8 }, (_, round) => round).find((round) => generateChallenge(round, 500000).motion.id === 'reversing')!;
  for (const name of ['Oil Strike!', 'Rocket Rescue', 'Acceleration Celebration']) {
    await panel.getByRole('navigation', { name: 'Fun Zone activities' }).getByRole('button', { name: new RegExp(name) }).click();
    for (let round = 0; round < reversingRound; round += 1) {
      const wrongIndex = (generateChallenge(round, 500000).correctIndex + 1) % 4;
      await panel.getByRole('button', { name: `Answer ${String.fromCharCode(65 + wrongIndex)}`, exact: true }).click();
      await panel.getByRole('button', { name: 'Check answer', exact: true }).click();
      await panel.getByRole('button', { name: 'Next question', exact: true }).click();
    }
    const object = panel.locator('.mc-replay:visible [data-testid="moving-motion-object"]');
    await panel.getByRole('button', { name: 'Replay motion', exact: true }).click();
    await expect(object).toHaveAttribute('data-facing', 'right');
    await page.clock.runFor(16);
    await page.clock.runFor(1504);
    const rightBounds = await object.boundingBox();
    const rightOrigin = await object.evaluate((node) => { const matrix = (node as SVGGraphicsElement).getCTM()!; return { x: matrix.e, y: matrix.f }; });
    const rightIdentity = await object.getAttribute('data-object-id');
    await expect(object).toHaveAttribute('data-facing', 'right');
    await expect(object.locator(':scope > g')).toHaveAttribute('transform', 'scale(1 1)');
    await panel.locator('.mc-replay:visible').screenshot({ path: `/tmp/motion-facing-${name.replace(/[^a-z]/gi, '').toLowerCase()}-right.png` });
    await page.clock.runFor(992);
    await expect(object).toHaveAttribute('data-facing', 'left');
    await expect(object.locator(':scope > g')).toHaveAttribute('transform', 'scale(-1 1)');
    const leftBounds = await object.boundingBox();
    const leftOrigin = await object.evaluate((node) => { const matrix = (node as SVGGraphicsElement).getCTM()!; return { x: matrix.e, y: matrix.f }; });
    expect(leftOrigin.x).toBeCloseTo(rightOrigin.x, 3);
    expect(leftOrigin.y).toBeCloseTo(rightOrigin.y, 3);
    expect(await object.getAttribute('data-object-id')).toBe(rightIdentity);
    expect(leftBounds!.width).toBeCloseTo(rightBounds!.width, 3);
    expect(leftBounds!.height).toBeCloseTo(rightBounds!.height, 3);
    await panel.locator('.mc-replay:visible').screenshot({ path: `/tmp/motion-facing-${name.replace(/[^a-z]/gi, '').toLowerCase()}-left.png` });
    await panel.getByRole('button', { name: 'Replay motion', exact: true }).click();
    await expect(object).toHaveAttribute('data-facing', 'right');
    expect(await object.getAttribute('data-object-id')).toBe(rightIdentity);
  }

  // Review every actual object illustration in both directions in one artifact.
  await page.clock.resume();
  await page.setViewportSize({ width: 900, height: 1000 });
  await page.evaluate(async (objects) => {
    const loadModule = (path: string) => import(path);
    const react = await loadModule('/node_modules/.vite/deps/react.js');
    const reactDom = await loadModule('/node_modules/.vite/deps/react-dom_client.js');
    const { createElement: h } = react.default ?? react;
    const { createRoot } = reactDom.default ?? reactDom;
    const { MovingMotionObject } = await loadModule('/src/components/funzone/MovingMotionObject.tsx');
    document.body.innerHTML = '<div id="object-orientation-gallery"></div>';
    document.body.style.cssText = 'margin:16px;background:white;font-family:Arial;color:#24485e';
    createRoot(document.getElementById('object-orientation-gallery')!).render(h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 } }, objects.map((object) => h('section', { key: object.id, style: { border: '1px solid #b6c9d9', borderRadius: 10, padding: 8, textAlign: 'center' } },
      h('strong', {}, object.name),
      h('div', { style: { display: 'flex', justifyContent: 'center' } }, ['right', 'left'].map((facing) => h('svg', { key: facing, viewBox: '0 0 100 100', width: 150, height: 125 },
        h('text', { x: 50, y: 18, textAnchor: 'middle', fontSize: 12 }, facing),
        h('circle', { cx: 50, cy: 66, r: 25, fill: '#f5f9fc', stroke: '#b6c9d9' }),
        h(MovingMotionObject, { objectId: object.id, name: object.name, x: 50, facing }),
      ))),
    ))));
  }, MOVING_OBJECTS);
  await expect(page.locator('#object-orientation-gallery [data-testid="moving-motion-object"]')).toHaveCount(20);
  await page.locator('#object-orientation-gallery').screenshot({ path: '/tmp/motion-object-orientations.png' });
});
