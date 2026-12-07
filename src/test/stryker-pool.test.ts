// Stryker runs the unit tests in forked processes, not in worker threads: a
// test that sets `TZ` at run time (`inZone`, the night protection of #519)
// changes the zone of a process, but a worker thread keeps the zone it started
// with, so such a test failed in every shard of the complete mutation run.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('the Vitest pool of Stryker', () => {
  it('is forks, so that a test can change the time zone of its process', () => {
    const config = JSON.parse(readFileSync('stryker.config.json', 'utf8')) as {
      vitest: { pool?: string };
    };
    expect(config.vitest.pool).toBe('forks');
  });
});
