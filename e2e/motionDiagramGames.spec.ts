import { expect, test, type Locator } from '@playwright/test';
import { generateChallenge } from '../src/physics/motionChallengeGames';

async function assertReadableSvg(svgs: Locator, name: string, minimumFontSize: number) {
  const labels = await svgs.evaluateAll((svgs) => svgs.flatMap((node) => {
    const svg = node as SVGSVGElement;
    const viewBox = svg.viewBox.baseVal;
    const scale = svg.getBoundingClientRect().width / viewBox.width;
    const textNodes = Array.from(svg.querySelectorAll('text'));
    return textNodes.map((text, index) => {
      const bounds = text.getBBox();
      return {
        text: `${text.textContent} (${JSON.stringify({x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height})})`,
        overlaps: textNodes.slice(index + 1).filter((other) => {
          const otherBounds = other.getBBox();
          return (Math.min(bounds.x + bounds.width, otherBounds.x + otherBounds.width) - Math.max(bounds.x, otherBounds.x)) * scale > 1.5
            && (Math.min(bounds.y + bounds.height, otherBounds.y + otherBounds.height) - Math.max(bounds.y, otherBounds.y)) * scale > 1.5;
        }).map((other) => other.textContent),
        fits: bounds.x >= viewBox.x - 1 && bounds.y >= viewBox.y - 1
          && bounds.x + bounds.width <= viewBox.x + viewBox.width + 1
          && bounds.y + bounds.height <= viewBox.y + viewBox.height + 1,
        renderedFontSize: parseFloat(getComputedStyle(text).fontSize) * scale,
      };
    });
  }));
  for (const label of labels) {
    expect(label.overlaps, `${name}: overlapping SVG label ${label.text}`).toEqual([]);
    expect(label.fits, `${name}: clipped SVG label ${label.text}`).toBe(true);
    if (minimumFontSize > 0) expect(label.renderedFontSize, `${name}: tiny SVG label ${label.text}`).toBeGreaterThanOrEqual(minimumFontSize);
  }
}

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

  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 740 }]) {
    await page.setViewportSize(viewport);
    for (const name of ['Oil Strike!', 'Rocket Rescue', 'Acceleration Celebration']) {
      await navigation.getByRole('button', { name: new RegExp(name) }).click();
      await expect(panel.getByRole('heading', { name: new RegExp(name) })).toBeVisible();
      await panel.getByRole('button', { name: 'Restart game', exact: true }).click();
      await expect(panel.getByRole('progressbar')).toHaveAttribute('value', '0');
      await expect(panel.getByRole('button', { name: 'Check answer', exact: true })).toBeDisabled();
      const choices = panel.getByRole('button', { name: /^Answer [A-D]$/ });
      await expect(choices).toHaveCount(4);
      if (name === 'Oil Strike!') {
        await expect(panel.getByText(/Dots are 1 s apart/)).toBeVisible();
        for (let index = 0; index < 4; index += 1) {
          const dots = choices.nth(index).locator('circle');
          await expect(dots).toHaveCount(7);
          expect(await dots.evaluateAll((nodes) => nodes.map((dot) => dot.parentElement!.querySelector('text')!.textContent))).toEqual(['0', '1', '2', '3', '4', '5', '6']);
          await expect(choices.nth(index).getByRole('img')).toHaveAttribute('aria-label', /0 to 6 seconds/);
        }
      }
      const boxes = await choices.evaluateAll((buttons) => buttons.map((button) => {
        const rect = button.getBoundingClientRect();
        return { x: rect.x, y: rect.y, width: rect.width, right: rect.right };
      }));
      for (let index = 0; index < boxes.length; index += 1) {
        expect(Math.abs(boxes[index].y - boxes[0].y)).toBeLessThanOrEqual(1);
        expect(Math.abs(boxes[index].width - boxes[0].width)).toBeLessThanOrEqual(1);
        if (index > 0) expect(boxes[index].x).toBeGreaterThanOrEqual(boxes[index - 1].right);
        expect(boxes[index].x).toBeGreaterThanOrEqual(0);
        expect(boxes[index].right).toBeLessThanOrEqual(viewport.width);
      }
      if (viewport.width >= 1280) await assertReadableSvg(choices.locator('svg'), name, 9);
      for (let index = 0; index < 4; index += 1) {
        const choice = choices.nth(index);
        await choice.scrollIntoViewIfNeeded();
        await choice.click();
        await expect(choice).toHaveAttribute('aria-pressed', 'true');
        if (viewport.width <= 1000) {
          const preview = panel.locator('.mc-choice-preview:visible');
          await expect(preview).toHaveAttribute('aria-label', new RegExp(`Selected answer ${String.fromCharCode(65 + index)}`));
          await preview.screenshot({ path: `/tmp/motion-selected-preview-${name.replace(/[^a-z]/gi, '').toLowerCase()}-${viewport.width}-${index}.png` });
          await assertReadableSvg(preview.locator('svg'), `${name} enlarged answer`, 9);
          if (name === 'Oil Strike!') await expect(preview.locator('circle')).toHaveCount(7);
        }
      }
      await panel.getByRole('group', { name: 'Answer choices' }).screenshot({ path: `/tmp/motion-answer-row-${name.replace(/[^a-z]/gi, '').toLowerCase()}-${viewport.width}.png` });
      await expect(panel.getByRole('button', { name: 'Check answer', exact: true })).toBeEnabled();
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
        const challenge = generateChallenge(round, viewport.width === 1280 ? 500001 : viewport.width === 390 ? 500002 : 500003);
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
  for (const id of ['oil-strike', 'rocket-rescue', 'acceleration-celebration']) expect(saved[id].attempts).toBeGreaterThanOrEqual(15);
});
