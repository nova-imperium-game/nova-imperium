// The clock of the page (#488, D1 and D2): a hidden tab runs no timer, a
// visible one ticks, and the tick writes into existing nodes without drawing
// a list anew while nothing it shows changes.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const refresh = vi.hoisted(() => vi.fn(async () => undefined));
const render = vi.hoisted(() => vi.fn());
const updateBar = vi.hoisted(() => vi.fn());
const listMounted = vi.hoisted(() => vi.fn(() => false));
vi.mock('./sync.ts', () => ({ refresh }));
vi.mock('./logic/jump-gate.ts', () => ({ viewDue: () => false }));
vi.mock('./render.ts', () => ({ render, updateBar, listMounted }));

import { shownView } from '../test/shown-view.ts';
import { clientPart, tick } from './clock.ts';
import { client } from './logic/state.svelte.ts';

interface FakeNode {
  dataset: Record<string, string>;
  textContent: string;
  closest: (selector: string) => unknown;
}
let countdowns: FakeNode[] = [];
let bars: FakeNode[] = [];
let hidden = false;
let onVisibility: () => void = () => undefined;

beforeEach(() => {
  vi.useFakeTimers();
  countdowns = [];
  bars = [];
  hidden = false;
  vi.stubGlobal('document', {
    get hidden() {
      return hidden;
    },
    addEventListener: (_type: string, listener: () => void) =>
      (onVisibility = listener),
    querySelectorAll: (selector: string) =>
      selector === '.cd' ? countdowns : bars,
  });
  client.view = shownView();
  client.game = null;
  client.shown = null;
  client.offset = 0;
  client.ui.view = 'overview';
  listMounted.mockReturnValue(false);
  updateBar.mockReset();
  refresh.mockClear();
  render.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** A countdown that ends at `endAt`, inside the list or not. */
const countdown = (endAt: number, inList = false): FakeNode => ({
  dataset: Object.fromEntries([['end', String(endAt)]]),
  textContent: '',
  closest: () => (inList ? {} : null),
});

/** A list on the screen: the planet the bar answers and the shown state. */
function listOnScreen(): void {
  listMounted.mockReturnValue(true);
  client.ui.view = 'buildings';
  client.view = shownView();
  updateBar.mockReturnValue(client.view.P);
  client.shown = client.view;
}

describe('the clock', () => {
  it('counts a countdown down and starts the reload when one ran out', () => {
    vi.setSystemTime(1000);
    const running = countdown(61000);
    const ended = countdown(500);
    countdowns = [running, ended];
    tick();
    expect(running.textContent).not.toBe('');
    expect(ended.textContent).toBe('fertig');
    vi.advanceTimersByTime(1500);
    expect(refresh).toHaveBeenCalledTimes(1);
    tick();
    vi.advanceTimersByTime(1500);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('does nothing in a hidden tab', () => {
    hidden = true;
    const node = countdown(61000);
    countdowns = [node];
    tick();
    expect(node.textContent).toBe('');
    expect(updateBar).not.toHaveBeenCalled();
  });

  it('runs no timer while hidden and ticks again when shown', () => {
    clientPart.start();
    expect(vi.getTimerCount()).toBe(2);
    hidden = true;
    onVisibility();
    expect(vi.getTimerCount()).toBe(0);
    hidden = false;
    onVisibility();
    expect(vi.getTimerCount()).toBe(2);
    onVisibility();
    expect(vi.getTimerCount()).toBe(2);
  });

  it('keeps the list while nothing it shows changes', () => {
    listOnScreen();
    const before = client.shown;
    tick();
    tick();
    expect(client.shown).toBe(before);
  });

  it('draws the list anew when a cost turns affordable', () => {
    listOnScreen();
    const before = client.shown;
    updateBar.mockReturnValue(
      shownView({ stock: { m: 1e9, c: 1e9, d: 1e9 } }).P,
    );
    tick();
    expect(client.shown).not.toBe(before);
  });

  it('draws the list anew when a countdown of it ran out', () => {
    listOnScreen();
    const before = client.shown;
    const inside = countdown(1, true);
    countdowns = [inside];
    tick();
    expect(client.shown).not.toBe(before);
    expect(inside.textContent).toBe('');
  });

  it('draws the list anew every second while a bar of it runs', () => {
    listOnScreen();
    const before = client.shown;
    bars = [countdown(1)];
    tick();
    expect(client.shown).not.toBe(before);
  });
});
