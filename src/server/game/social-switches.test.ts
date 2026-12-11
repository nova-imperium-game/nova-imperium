// The switches of the social and economy features (#465, group 2;
// okf/ops/feature-switches.md): off, the actions are refused, and what runs
// for the feature ends at once (owner, 2026-12-10).
import { describe, expect, it } from 'vitest';
import {
  addPlanet,
  addUser,
  queuedPushes,
  setClock,
  subscribePush,
  testCtx,
  type TestCtx,
} from '../test-helpers.ts';
import { demolish } from './demolition.ts';
import { endVacationsWhenOff } from './vacation.ts';
import { runAction } from './dispatch.ts';
import { stateFor } from './state.ts';
import { lockedUntil } from './position-lock.ts';

const rich = { m: 10_000, c: 10_000, d: 10_000 };

/** Anna with a planet, and Ada, the admin. */
function world() {
  const context = testCtx();
  const anna = addUser(context, 'Anna');
  addUser(context, 'Ada', { admin: true });
  addPlanet(context, anna.id);
  const home = context.planets.home(anna.id)!;
  Object.assign(home.b, { metal: 2, crystal: 1 });
  Object.assign(home.res, rich);
  context.planets.save(home);
  return { context, anna };
}

/** Ada saves the settings with `over` changed, as the admin panel does. */
const settings = (context: TestCtx, over: Record<string, number>) =>
  runAction(context, 'u_Ada', {
    type: 'settings',
    settings: { ...context.admin.universe(), ...over },
  } as never);

describe('the switches of the social and economy features (#465)', () => {
  it('refuse the actions of each feature while it is off', () => {
    const { context, anna } = world();
    settings(context, {
      roundPrivateMessagesOn: 0,
      roundVacationOn: 0,
      roundMainPlanetOn: 0,
      roundAbandonOn: 0,
      roundDemolitionOn: 0,
    });
    const refusals = [
      [{ type: 'privateMessageOptions', friendsOnly: true }, 'Private'],
      [{ type: 'startVacation' }, 'Urlaubsmodus'],
      [{ type: 'mainPlanet', planet: 'x' }, 'Hauptplanet'],
      [{ type: 'abandon', planet: 'x', password: 'y' }, 'aufgegeben'],
      [{ type: 'demolish', key: 'metal' }, 'Abriss'],
    ] as const;
    for (const [action, words] of refusals)
      expect(() => runAction(context, anna.id, action as never)).toThrow(words);
  });

  it('end a running vacation with a notice when it goes off', () => {
    const { context, anna } = world();
    runAction(context, anna.id, { type: 'startVacation' } as never);
    expect(context.players.get(anna.id)!.vacation).not.toBeNull();
    settings(context, { roundVacationOn: 0 });
    expect(context.players.get(anna.id)!.vacation).toBeNull();
    expect(
      context.reports.ofPlayer(anna.id).map((report) => report.title),
    ).toContain('Urlaubsmodus beendet');
  });

  it('end only the running vacations, and push the notice as an announcement', () => {
    const { context, anna } = world();
    addUser(context, 'Bert');
    subscribePush(context, anna.id);
    subscribePush(context, 'u_Bert');
    runAction(context, anna.id, { type: 'startVacation' } as never);
    settings(context, { roundVacationOn: 0 });
    const titles = (player: string) =>
      context.reports.ofPlayer(player).map((report) => report.title);
    expect(titles('u_Bert')).not.toContain('Urlaubsmodus beendet');
    expect(queuedPushes(context)).toEqual([
      { user: anna.id, kind: 'messages', topic: 'announcement' },
    ]);
  });

  it('move the planets of an ended vacation to now, without its production', () => {
    const { context, anna } = world();
    runAction(context, anna.id, { type: 'startVacation' } as never);
    const before = context.planets.home(anna.id)!;
    setClock(context, context.now() + 3_600_000);
    context.admin.saveUniverse({
      ...context.admin.universe(),
      roundVacationOn: 0,
    });
    endVacationsWhenOff(context);
    const after = context.planets.home(anna.id)!;
    expect(after.t).toBe(context.now());
    expect(after.res).toEqual(before.res);
  });

  it('keep a running demolition while it stays on', () => {
    const { context, anna } = world();
    context.admin.saveUniverse({
      ...context.admin.universe(),
      roundDemolitionOn: 1,
    });
    demolish(context, anna, { key: 'crystal' });
    settings(context, { roundDemolitionOn: 1 });
    expect(context.planets.home(anna.id)!.bq).not.toBeNull();
  });

  it('cancel the demolition on each planet, and no other building', () => {
    const { context, anna } = world();
    context.admin.saveUniverse({
      ...context.admin.universe(),
      roundDemolitionOn: 1,
    });
    const colony = addPlanet(context, anna.id, { p: 9 });
    Object.assign(colony.b, { metal: 3 });
    context.planets.save(colony);
    runAction(context, anna.id, { type: 'build', key: 'metal' } as never);
    demolish(context, anna, { key: 'metal', planet: colony.id });
    settings(context, { roundDemolitionOn: 0 });
    expect(context.planets.get(colony.id)!.bq).toBeNull();
    expect(context.planets.get(colony.id)!.b.metal).toBe(3);
    expect(context.planets.home(anna.id)!.bq).not.toBeNull();
  });

  it('cancel a running demolition with its whole cost back when it goes off', () => {
    const { context, anna } = world();
    context.admin.saveUniverse({
      ...context.admin.universe(),
      roundDemolitionOn: 1,
    });
    demolish(context, anna, { key: 'crystal' });
    const home = () => context.planets.home(anna.id)!;
    expect(home().bq).not.toBeNull();
    settings(context, { roundDemolitionOn: 0 });
    expect(home().bq).toBeNull();
    expect(home().b.crystal).toBe(1);
    expect(home().res.m).toBeGreaterThanOrEqual(rich.m);
  });

  it('hold no position lock while giving up is off, and keep it stored', () => {
    const { context } = world();
    const place = context.planets.home('u_Anna')!;
    context.planets.lockPosition(place, context.now() + 60_000);
    expect(lockedUntil(context, place, context.now())).not.toBeNull();
    settings(context, { roundAbandonOn: 0 });
    expect(lockedUntil(context, place, context.now())).toBeNull();
    const shown = stateFor(context, context.players.get('u_Anna')!) as {
      locks: unknown[];
    };
    expect(shown.locks).toEqual([]);
    settings(context, { roundAbandonOn: 1 });
    expect(lockedUntil(context, place, context.now())).not.toBeNull();
  });
});
