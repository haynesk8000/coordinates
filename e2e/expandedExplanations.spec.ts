import { expect, test } from '@playwright/test';

const topics = [
  { name: 'Projectile Motion', heading: 'Build the motion from components' },
  { name: 'Motion Diagrams', heading: 'Read dots before reaching for equations' },
  { name: 'Relative Motion', heading: 'Name the frame before using a number' },
  { name: 'Uniform Circular Motion', heading: 'Constant speed can still mean acceleration' },
];

for (const width of [1280, 390, 320]) {
  test(`expanded Explain articles remain navigable and readable at ${width}px`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      const user = { id: 'explain-test', firstName: 'Explain', lastName: 'Test', email: 'explain@example.com', pinHash: '', role: 'student', verified: true, verificationToken: '', progress: {}, createdAt: '2026-01-01T00:00:00.000Z' };
      localStorage.setItem('physics-motion-lab-users-v1', JSON.stringify([user]));
      localStorage.setItem('physics-motion-lab-session-v1', user.id);
    });
    await page.goto('/');
    const login = page.getByRole('button', { name: 'Login', exact: true });
    if (await login.isVisible()) await login.click();
    for (const topic of topics) {
      await page.getByRole('tablist', { name: 'Physics topics' }).getByRole('tab', { name: topic.name, exact: true }).click();
      const panel = page.getByRole('tabpanel', { name: topic.name, exact: true });
      await panel.getByRole('tab', { name: 'Explain', exact: true }).click();
      const article = panel.getByRole('article', { name: topic.heading });
      await expect(article.getByRole('heading', { name: topic.heading, exact: true })).toBeVisible();
      await expect(article.locator('.katex-error')).toHaveCount(0);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const links = article.getByRole('navigation').getByRole('link');
      expect(await links.count()).toBeGreaterThanOrEqual(6);
      for (const href of await links.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')!))) {
        await expect(article.locator(href)).toHaveCount(1);
      }
      const worked = links.filter({ hasText: /worked example/i }).first();
      await worked.click();
      const target = article.locator((await worked.getAttribute('href'))!);
      await expect(target.getByRole('heading')).toBeInViewport();
      const equationChecks = await article.locator('.explanation-equation').evaluateAll((nodes) => nodes.map((node) => {
        const element = node as HTMLElement;
        element.scrollLeft = 0;
        const box = element.getBoundingClientRect();
        const math = element.querySelector('.katex-html')!.getBoundingClientRect();
        const firstVisible = math.left >= box.left - 1;
        const verticallyFits = math.top >= box.top - 1 && math.bottom <= box.bottom + 1;
        element.scrollLeft = element.scrollWidth;
        const end = element.querySelector('.katex-html')!.getBoundingClientRect();
        const lastReachable = end.right <= box.right + 1;
        element.scrollLeft = 0;
        return { firstVisible, verticallyFits, lastReachable, left: box.left, right: box.right };
      }));
      for (const equation of equationChecks) {
        expect(equation.firstVisible, `${topic.name}: first symbol clipped`).toBe(true);
        expect(equation.verticallyFits, `${topic.name}: arrows or subscripts clipped`).toBe(true);
        expect(equation.lastReachable, `${topic.name}: end of equation unreachable`).toBe(true);
        expect(equation.left).toBeGreaterThanOrEqual(0);
        expect(equation.right).toBeLessThanOrEqual(width);
      }
      const glyphChecks = await article.locator('.katex svg').evaluateAll((nodes) => nodes.map((node) => {
        const glyph = node.getBoundingClientRect();
        const box = node.closest('.accent-body')?.getBoundingClientRect();
        const equation = node.closest('.explanation-equation')?.getBoundingClientRect();
        return { width: glyph.width, height: glyph.height, accentInside: !box || !equation || (box.left >= equation.left - 1 && box.right <= equation.right + 1 && box.top >= equation.top - 1 && box.bottom <= equation.bottom + 1) };
      }));
      for (const glyph of glyphChecks) {
        expect(glyph.width, `${topic.name}: invisible math glyph`).toBeGreaterThan(2);
        expect(glyph.height, `${topic.name}: collapsed math arrow or radical`).toBeGreaterThan(2);
        expect(glyph.accentInside, `${topic.name}: vector accent clipped`).toBe(true);
      }
      const diagramChecks = await article.locator('.explanation-diagram svg').evaluateAll((nodes) => nodes.flatMap((node) => {
        const svg = node as SVGSVGElement;
        const viewBox = svg.viewBox.baseVal;
        return [...svg.querySelectorAll('text')].map((text) => {
          const bounds = text.getBBox();
          return { text: text.textContent, fits: bounds.x >= -1 && bounds.y >= -1 && bounds.x + bounds.width <= viewBox.width + 1 && bounds.y + bounds.height <= viewBox.height + 1 };
        });
      }));
      for (const label of diagramChecks) expect(label.fits, `${topic.name}: clipped diagram label ${label.text}`).toBe(true);
      if (topic.name === 'Relative Motion') {
        await article.locator('#relative-motion-explain-vector-rules').screenshot({ path: `/tmp/explanation-relative-vector-rules-${width}.png` });
        await article.locator('#relative-motion-explain-components').screenshot({ path: `/tmp/explanation-relative-components-${width}.png` });
        expect(await article.locator('math mover').count()).toBeGreaterThanOrEqual(9);
        expect(await article.locator('math msub').count()).toBeGreaterThanOrEqual(9);
      }
      await article.screenshot({ path: `/tmp/explanation-${topic.name.replace(/[^a-z]/gi, '').toLowerCase()}-${width}.png` });
      await article.locator('.explanation-diagram svg').first().screenshot({ path: `/tmp/explanation-diagram-${topic.name.replace(/[^a-z]/gi, '').toLowerCase()}-${width}.png` });
    }
  });
}
