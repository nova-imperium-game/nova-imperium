import { expect, test } from '@playwright/test';

// The dev control bridge (#891) is in a dev build only. The suite runs the
// production build, so here the page must hold nothing of it; with
// NOVA_DEV_BUILD=1 (a build made with VITE_NOVA_DEV=1) the same spec checks that
// the bridge indexes the page, so the check cannot pass because the bridge is
// broken.
const DEV_BUILD = process.env['NOVA_DEV_BUILD'] === '1';

test('the page has no dev bridge in a production build, and one in a dev build', async ({
  page,
}) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const present = await page.evaluate(() => '__novaDev' in window);
  expect(present).toBe(DEV_BUILD);
  if (!DEV_BUILD) return;
  const entries = await page.evaluate(() =>
    (
      window as unknown as { __novaDev: { describe: () => { id: string }[] } }
    ).__novaDev.describe(),
  );
  expect(entries.length).toBeGreaterThan(0);
  const names = entries.map((entry) => entry.id);
  expect(new Set(names).size).toBe(names.length);
});
