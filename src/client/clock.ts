// The clock of the page (formerly in main.ts): every second the countdowns
// and the resource bar move on, a view that is due is drawn again; every 4
// seconds, and when the tab comes back, the state is loaded. A hidden tab
// runs no timer at all (#488, D1): when it is shown again the countdowns and
// the bar are set once, and a countdown that ran out meanwhile starts the
// reload. The tick writes only the texts that change (D2): the bar is
// mounted once, and a list is computed anew only when what can be bought
// changes or one of its own countdowns ran out.
import { catalogKind } from './logic/catalog-list.ts';
import { dur } from './logic/format.ts';
import { viewDue } from './logic/jump-gate.ts';
import { listSignature } from './logic/list-signature.ts';
import { client } from './logic/state.svelte.ts';
import { listMounted, render, updateBar } from './render.ts';
import { refresh } from './sync.ts';
import type { Planet } from '../core/types.ts';
import type { ClientPart } from './part.ts';

const TICK_MS = 1000;
const POLL_MS = 4000;

/** What the countdowns of the page found: one ran out, or one of the list did. */
interface Expired {
  page: boolean;
  list: boolean;
}

/** Counts every countdown down and says which ones ran out. */
function countDown(moment: number, inList: boolean): Expired {
  const expired = { page: false, list: false };
  document.querySelectorAll<HTMLElement>('.cd').forEach((node) => {
    const left = Number(node.dataset.end) - moment;
    if (left > 0) return void (node.textContent = dur(left));
    // A list draws its own countdown that ran out anew (#118).
    if (inList && node.closest('#view')) return void (expired.list = true);
    if (!node.dataset.fired) {
      node.dataset.fired = '1';
      expired.page = true;
    }
    node.textContent = 'fertig';
  });
  // The bar of a running upgrade moves with the time: its list is drawn anew
  // every second while it runs (the value of an element is set by the list only).
  if (inList && document.querySelectorAll('#view progress').length)
    expired.list = true;
  return expired;
}

/** Shows the list the planet moved to its time, only when that changes what it shows (#488, D2). */
function moveList(
  planet: Planet | undefined,
  moment: number,
  forced: boolean,
): void {
  const kind = catalogKind(client.ui.view);
  if (!planet || !kind || !client.view) return;
  const next = { ...client.view, ['P']: planet, ['now']: moment };
  if (
    forced ||
    !client.shown ||
    listSignature(client.shown, kind) !== listSignature(next, kind)
  )
    client.shown = next;
}

export function tick(): void {
  if (document.hidden || !client.view) return;
  const moment = client.now();
  if (viewDue(client.view, moment)) {
    render();
    void refresh();
    return;
  }
  const inList = listMounted();
  const expired = countDown(moment, inList);
  const planet = updateBar();
  if (inList) moveList(planet, moment, expired.list);
  if (expired.page) setTimeout(() => void refresh(), 1500);
}

let ticking: ReturnType<typeof setInterval> | undefined;
let polling: ReturnType<typeof setInterval> | undefined;

/** Runs the timers while the tab is visible and none while it is hidden (#488, D1). */
function runTimers(): void {
  if (document.hidden) {
    clearInterval(ticking);
    clearInterval(polling);
    ticking = polling = undefined;
    return;
  }
  if (ticking) return;
  tick();
  ticking = setInterval(tick, TICK_MS);
  polling = setInterval(() => {
    if (client.game) void refresh();
  }, POLL_MS);
}

function startClock(): void {
  runTimers();
  document.addEventListener('visibilitychange', () => {
    runTimers();
    if (!document.hidden && client.game) void refresh();
  });
}

/** The clock of the page, after everything it updates is started (#614). */
export const clientPart: ClientPart = {
  order: 80,
  name: 'clock',
  start: startClock,
};
