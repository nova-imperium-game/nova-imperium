// Every admin action is refused for a player who is not the admin (security
// audit of 2026-12-07): the check sits once in runAction and, as a second
// line, in the handlers themselves.
import { describe, expect, test } from 'vitest';
import { addUser, testCtx } from '../test-helpers.ts';
import { ACTIONS, ADMIN_ACTIONS, runAction } from './dispatch.ts';

describe('admin actions', () => {
  test('has admin actions to check', () => {
    expect(ADMIN_ACTIONS.size).toBeGreaterThan(0);
  });

  test.each([...ADMIN_ACTIONS])('%s is refused for a player', (type) => {
    const context = testCtx();
    const player = addUser(context, 'Anna');
    expect(() => runAction(context, player.id, { type })).toThrow(
      'Nur der Admin',
    );
  });

  test.each([...ADMIN_ACTIONS])(
    'the handler of %s refuses a player on its own',
    (type) => {
      const context = testCtx();
      const player = addUser(context, 'Anna');
      expect(() => ACTIONS[type]!(context, player, { type })).toThrow(
        'Nur der Admin',
      );
    },
  );
});
