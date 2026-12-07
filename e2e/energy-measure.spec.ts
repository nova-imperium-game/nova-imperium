// The energy measurement (#488, D4 to D6; owner, 2026-11-28): what the page of
// a phone does in a window of a minute, with the CPU throttled 4×, through the
// Chrome DevTools Protocol. It counts the requests, the DOM changes (a
// MutationObserver) and, from Performance.getMetrics, the layouts, the style
// recalculations and the times of the tasks and of the scripts. The median of
// 3 runs of each scenario is held against e2e/energy-limits.json by
// scripts/energy-gate.ts. It runs only in the night run (the project
// „energy“ of playwright.config.ts, ENERGY=1), never in the CI Gate.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { type CDPSession, expect, type Page, test } from '@playwright/test';
import {
  checkEnergy,
  type EnergyLimits,
  type EnergySample,
  medianSample,
  RUNS,
} from '../scripts/energy-gate.ts';
import { nav, register, uniqueName } from './helpers.ts';

const WINDOW_MS = Number(process.env.ENERGY_WINDOW_MS ?? 60_000);
const THROTTLE = 4;

interface Scenario {
  name: string;
  /** Brings the page into the state the window measures. */
  prepare: (page: Page) => Promise<void>;
  /** What happens during the window, besides time passing. */
  during?: (page: Page) => Promise<void>;
}

/** The tab hidden, as the page sees it (the headless tab cannot be hidden). */
const hide = (page: Page, hidden: boolean): Promise<void> =>
  page.evaluate((shown) => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: shown,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);

const SCENARIOS: Scenario[] = [
  { name: 'overview-idle', prepare: async () => undefined },
  {
    name: 'hidden',
    prepare: (page) => hide(page, true),
  },
  { name: 'list-idle', prepare: (page) => nav(page, 'buildings') },
  {
    name: 'actions',
    prepare: async () => undefined,
    during: async (page) => {
      for (const view of ['buildings', 'research', 'overview', 'buildings']) {
        await nav(page, view);
        await page.waitForTimeout(WINDOW_MS / 8);
      }
    },
  },
];

async function metrics(session: CDPSession): Promise<Record<string, number>> {
  const { metrics } = await session.send('Performance.getMetrics');
  return Object.fromEntries(metrics.map((entry) => [entry.name, entry.value]));
}

async function runOnce(page: Page, scenario: Scenario): Promise<EnergySample> {
  await hide(page, false);
  await page.goto('/?view=overview');
  await expect(page.locator('h2')).toContainText('Übersicht');
  await scenario.prepare(page);
  const session = await page.context().newCDPSession(page);
  await session.send('Performance.enable');
  await session.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  let requests = 0;
  const count = (): number => requests++;
  page.on('request', count);
  await page.evaluate(() => {
    const probe = window as unknown as { __changes: number };
    probe.__changes = 0;
    new MutationObserver((list) => {
      probe.__changes += list.length;
    }).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
  });
  const before = await metrics(session);
  await (scenario.during?.(page) ?? page.waitForTimeout(WINDOW_MS));
  const after = await metrics(session);
  page.off('request', count);
  const domChanges = await page.evaluate(
    () => (window as unknown as { __changes: number }).__changes,
  );
  await session.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const growth = (name: string): number =>
    (after[name] ?? 0) - (before[name] ?? 0);
  return {
    requests,
    layouts: growth('LayoutCount'),
    styleRecalcs: growth('RecalcStyleCount'),
    domChanges,
    taskMs: Math.round(growth('TaskDuration') * 1000),
    scriptMs: Math.round(growth('ScriptDuration') * 1000),
  };
}

test(`what the page of a phone does in a minute stays within its limits @energy`, async ({
  page,
}) => {
  test.setTimeout(RUNS * SCENARIOS.length * (WINDOW_MS + 30_000) + 120_000);
  await register(page, uniqueName('Energie'));
  const measured: Record<string, EnergySample> = {};
  for (const scenario of SCENARIOS) {
    const runs: EnergySample[] = [];
    for (let i = 0; i < RUNS; i++) runs.push(await runOnce(page, scenario));
    measured[scenario.name] = medianSample(runs);
  }
  const limits = JSON.parse(
    readFileSync('e2e/energy-limits.json', 'utf8'),
  ) as EnergyLimits;
  const verdict = checkEnergy(measured, limits);
  mkdirSync('test-results', { recursive: true });
  writeFileSync(
    'test-results/energy-measured.json',
    JSON.stringify({ measured, ...verdict }, null, 2),
  );
  console.log(JSON.stringify({ measured, unset: verdict.unset }, null, 2));
  expect(verdict.failures).toEqual([]);
});
