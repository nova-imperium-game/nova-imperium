// Energy on the phone (#488, D3): the planet animations pause while the tab
// is hidden, outside the visible area (IntersectionObserver) and on a low
// battery without charging (Battery Status API, Chromium only). The class
// `anim-paused` on the page stops all of them, `pl-off` one planet that is
// out of view (static/style.css). The pauses are classes: the CSP allows them.
import { animationsPaused, type BatteryInfo } from './logic/energy-saving.ts';
import type { ClientPart } from './part.ts';

interface BatteryManager extends BatteryInfo, EventTarget {}

let observer: IntersectionObserver | null = null;

/** Starts to watch the planets under `root`: one out of view stands still. */
export function watchPlanets(root: ParentNode): void {
  if (typeof IntersectionObserver === 'undefined') return;
  observer ??= new IntersectionObserver((entries) => {
    for (const entry of entries)
      entry.target.classList.toggle('pl-off', !entry.isIntersecting);
  });
  const watcher = observer;
  watcher.disconnect();
  root.querySelectorAll('.pl').forEach((planet) => watcher.observe(planet));
}

function startEnergySaving(): void {
  const page = document.documentElement;
  let battery: BatteryManager | null = null;
  const apply = (): void => {
    page.classList.toggle(
      'anim-paused',
      animationsPaused(document.hidden, battery),
    );
  };
  document.addEventListener('visibilitychange', apply);
  apply();
  const getBattery: (() => Promise<BatteryManager>) | undefined = Reflect.get(
    navigator,
    'getBattery',
  );
  void getBattery
    ?.call(navigator)
    .then((manager) => {
      battery = manager;
      manager.addEventListener('levelchange', apply);
      manager.addEventListener('chargingchange', apply);
      apply();
    })
    .catch(() => undefined);
}

/** The pauses of the planet animations, started with the page. */
export const clientPart: ClientPart = {
  order: 85,
  name: 'energy',
  start: startEnergySaving,
};
