import { describe, expect, it, vi } from 'vitest';
import { CHECK_REPORT } from '../../core/bot-check-texts.ts';
import { LIMIT_ACTION } from '../../core/bot-hints.ts';
import { asAdmin } from '../../test/http.ts';
import { record } from '../audit.ts';
import { deleteAccount } from '../delete-account.ts';
import { botListOf, refreshBotList } from '../game/bot-list.ts';
import { stateFor } from '../game/state.ts';
import { HOURLY_JOBS } from '../jobs.ts';
import { addPlanet, addUser, setClock, type TestCtx } from '../test-helpers.ts';

// The password check is the cost of every login here; the result of the same
// password and salt is computed once (src/test/scrypt-memo.ts).
vi.mock('node:crypto', async (original) =>
  (await import('../../test/scrypt-memo.ts')).memoScrypt(
    await original<typeof import('node:crypto')>(),
  ),
);

// The list „auffällige Spieler“ (#468, stage 1; owner, 2026-11-28,
// decisions 1, 2 and 8; 2026-12-10: no report on the automatic „Prüfen“).

const HOUR = 3600000;

/** Three hits of the action limit now: the signal „limit“ at its starting threshold. */
const hits = (context: TestCtx, userId = 'u_Lea') => {
  for (let i = 0; i < 3; i++)
    record(context, { category: 'game', action: LIMIT_ACTION, actor: userId });
};

const stage = (context: TestCtx, userId = 'u_Lea') =>
  context.admin.botCheck(userId)?.stage ?? 0;

const listAudit = (context: TestCtx) =>
  context.db
    .prepare(
      "SELECT actor, category, action, target, detail FROM audit_events WHERE action = 'botList' ORDER BY id",
    )
    .all();

async function world() {
  const game = await asAdmin();
  addUser(game.ctx, 'Lea');
  addPlanet(game.ctx, 'u_Lea');
  addUser(game.ctx, 'Max');
  addPlanet(game.ctx, 'u_Max');
  return game;
}

describe('the list „auffällige Spieler“ (#468, stage 1)', () => {
  it('runs in the hourly sweep', async () => {
    const game = await world();
    hits(game.ctx);
    const sweep = HOURLY_JOBS.find((entry) => entry.name === 'bot list');
    sweep!.perform({
      context: game.ctx,
      report: () => () => undefined,
      dueJobs: {},
    });
    expect(botListOf(game.ctx).map((entry) => entry.player)).toEqual(['u_Lea']);
  });

  it('is empty while nobody reaches a threshold, and sets nobody to „Prüfen“', async () => {
    const game = await world();
    record(game.ctx, { category: 'game', action: 'build', actor: 'u_Lea' });
    refreshBotList(game.ctx);
    expect(botListOf(game.ctx)).toEqual([]);
    expect(stage(game.ctx)).toBe(0);
  });

  it('puts a player on it with the signals, sets „Prüfen“ without a brake and without a report, and audits it', async () => {
    const game = await world();
    hits(game.ctx);
    const landedAt = game.ctx.now();
    refreshBotList(game.ctx);
    expect(botListOf(game.ctx)).toEqual([
      {
        player: 'u_Lea',
        name: 'Lea',
        since: landedAt,
        stage: 1,
        lines: ['3 Treffer der Aktionsgrenze (ab 3)'],
      },
    ]);
    expect(game.ctx.admin.botCheck('u_Lea')).toEqual({
      since: landedAt,
      stage: 1,
    });
    expect(stage(game.ctx, 'u_Max')).toBe(0);
    expect(
      game.ctx.reports
        .ofPlayer('u_Lea')
        .filter((report) => report.text === CHECK_REPORT.text),
    ).toEqual([]);
    expect(game.ctx.db.prepare('SELECT * FROM push_jobs').all()).toEqual([]);
    expect(listAudit(game.ctx)).toEqual([
      {
        actor: null,
        category: 'system',
        action: 'botList',
        target: 'u_Lea',
        detail: JSON.stringify({ signals: ['limit'], before: 0, stage: 1 }),
      },
    ]);
  });

  it('keeps a stage the admin set, a brake too, and its period', async () => {
    const game = await world();
    game.ctx.admin.setBotCheck('u_Lea', { since: 5, stage: 3 });
    hits(game.ctx);
    refreshBotList(game.ctx);
    expect(game.ctx.admin.botCheck('u_Lea')).toEqual({ since: 5, stage: 3 });
    expect(botListOf(game.ctx)[0]!.stage).toBe(3);
  });

  it('keeps the moment of landing and audits a landing once while the player stays', async () => {
    const game = await world();
    hits(game.ctx);
    const landed = game.ctx.now();
    refreshBotList(game.ctx);
    setClock(game.ctx, game.ctx.now() + HOUR);
    hits(game.ctx);
    refreshBotList(game.ctx);
    expect(botListOf(game.ctx)).toMatchObject([
      { since: landed, lines: ['6 Treffer der Aktionsgrenze (ab 3)'] },
    ]);
    expect(listAudit(game.ctx)).toHaveLength(1);
  });

  it("lets the admin's „Aus“ hold while the player stays, and sets „Prüfen“ again on a new landing", async () => {
    const game = await world();
    hits(game.ctx);
    refreshBotList(game.ctx);
    await game.call('POST', '/api/admin/bot-check', {
      player: 'u_Lea',
      stage: 0,
    });
    setClock(game.ctx, game.ctx.now() + HOUR);
    refreshBotList(game.ctx);
    expect(stage(game.ctx)).toBe(0);
    expect(botListOf(game.ctx)).toMatchObject([{ player: 'u_Lea', stage: 0 }]);
    // The hits fall out of the window of 24 hours: the player leaves.
    setClock(game.ctx, game.ctx.now() + 24 * HOUR);
    refreshBotList(game.ctx);
    expect(botListOf(game.ctx)).toEqual([]);
    hits(game.ctx);
    refreshBotList(game.ctx);
    expect(stage(game.ctx)).toBe(1);
    expect(listAudit(game.ctx)).toHaveLength(2);
  });

  it('keeps the stage the list set when the player leaves it [V]', async () => {
    const game = await world();
    hits(game.ctx);
    refreshBotList(game.ctx);
    setClock(game.ctx, game.ctx.now() + 25 * HOUR);
    refreshBotList(game.ctx);
    expect(botListOf(game.ctx)).toEqual([]);
    expect(stage(game.ctx)).toBe(1);
  });

  it('follows the thresholds the admin saved, with the threshold of then in the line', async () => {
    const game = await world();
    record(game.ctx, {
      category: 'game',
      action: LIMIT_ACTION,
      actor: 'u_Lea',
    });
    refreshBotList(game.ctx);
    expect(botListOf(game.ctx)).toEqual([]);
    game.ctx.admin.putSettings([['botListLimitHits', 1]]);
    refreshBotList(game.ctx);
    expect(botListOf(game.ctx)[0]!.lines).toEqual([
      '1 Treffer der Aktionsgrenze (ab 1)',
    ]);
  });

  it('reaches only the admin', async () => {
    const game = await world();
    hits(game.ctx);
    refreshBotList(game.ctx);
    const player = game.ctx.players.get('u_Lea')!;
    const boss = game.ctx.players.get('u_Boss')!;
    expect(stateFor(game.ctx, player).botList).toBeNull();
    expect(stateFor(game.ctx, boss).botList).toHaveLength(1);
  });

  it('goes with the account', async () => {
    const game = await world();
    hits(game.ctx);
    refreshBotList(game.ctx);
    deleteAccount(game.ctx, game.ctx.players.get('u_Lea')!, 'secret1');
    expect(game.ctx.db.prepare('SELECT * FROM bot_list').all()).toEqual([]);
    expect(botListOf(game.ctx)).toEqual([]);
  });
});
