// The time zone of the night protection (#519): the zone of the server,
// from `TZ`, UTC without it; the state carries it and the refusal uses it.
import { Worker } from 'node:worker_threads';
import { afterEach, describe, expect, it } from 'vitest';
import { addPlanet, addUser, testCtx } from '../test-helpers.ts';
import { nightOrderRefusal } from './round.ts';
import { serverZone } from './night-protection.ts';
import { stateFor } from './state.ts';

const original = process.env['TZ'];
afterEach(() => {
  if (original === undefined) delete process.env['TZ'];
  else process.env['TZ'] = original;
});

/** 22:30 UTC in summer: 00:30 in Berlin, 22:30 in UTC. */
const ARRIVAL = Date.UTC(2026, 6, 11, 22, 30);

describe('the zone of the night protection (#519)', () => {
  it('is the zone of the process: UTC without TZ, the named one with it', () => {
    delete process.env['TZ'];
    expect(serverZone()).toBe('UTC');
    process.env['TZ'] = 'Europe/Berlin';
    expect(serverZone()).toBe('Europe/Berlin');
  });

  it('follows TZ in a worker thread too, where the runtime keeps its first zone (#827)', async () => {
    const source = `
      const { parentPort, workerData } = require('node:worker_threads');
      process.env.TZ = 'Europe/Berlin';
      import(workerData.module).then((mod) =>
        parentPort.postMessage(mod.serverZone()));
    `;
    const worker = new Worker(source, {
      eval: true,
      workerData: {
        module: new URL('./night-protection.ts', import.meta.url).href,
      },
    });
    const zone = await new Promise((done, fail) => {
      worker.once('message', done);
      worker.once('error', fail);
    });
    await worker.terminate();
    expect(zone).toBe('Europe/Berlin');
  });

  it('falls back to UTC when TZ names no zone', () => {
    process.env['TZ'] = 'Nowhere/Nothing';
    expect(serverZone()).toBe('UTC');
  });

  it('decides a refusal in that zone, with the zone named in it', () => {
    const context = testCtx(0);
    context.admin.putSettings([['roundNightProtectionOn', 1]]);
    process.env['TZ'] = 'UTC';
    expect(nightOrderRefusal(context, 'attack', ARRIVAL)).toBeNull();
    process.env['TZ'] = 'Europe/Berlin';
    expect(nightOrderRefusal(context, 'attack', ARRIVAL)).toBe(
      'Nachtruhe von 00:00 bis 07:00 Uhr (Europe/Berlin). In dieser Zeit darf der Angriff nicht ankommen.',
    );
  });

  it('is in the state of every player, for the browser', () => {
    const context = testCtx(0);
    const anna = addUser(context, 'Anna');
    addPlanet(context, anna.id);
    process.env['TZ'] = 'Europe/Berlin';
    expect(stateFor(context, anna).timeZone).toBe('Europe/Berlin');
  });
});
