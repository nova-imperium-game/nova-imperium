// Upgrade test of migration 20261210T1400-bot-list (#468, stage 1): the new
// table of the list „auffällige Spieler“ starts empty, every existing row
// stays as it was, and a row goes with its account.
import { describe, expect, it } from 'vitest';
import { databaseAt, migrationsThrough } from '../../../test/migrations.ts';
import { migrate, type Db } from '../database.ts';
import migrations from '../migrations/468/migrations.ts';

const UPGRADE_ID = '20261210T1400-bot-list';
const through = migrationsThrough(UPGRADE_ID);

type Rows = Record<string, unknown>[];
const rows = (database: Db, table: string): Rows =>
  database.prepare(`SELECT * FROM ${table} ORDER BY 1`).all() as Rows;

function running(): Db {
  const database = databaseAt(through.length - 1);
  database.exec(`
    INSERT INTO users (id, name, salt, pw_hash, created) VALUES
      ('u_Anna', 'Anna', 's', 'h', 1700000000000),
      ('u_Bert', 'Bert', 's', 'h', 1700000500000);
    INSERT INTO bot_checks (player, since, stage) VALUES ('u_Anna', 1763700000000, 2);
  `);
  return database;
}

describe(`upgrade to migration ${UPGRADE_ID}`, () => {
  it('keeps every row and adds the list empty', () => {
    expect(migrations.map((migration) => migration.id)).toContain(UPGRADE_ID);
    // It declares no change to the data that exist before it (#653).
    expect(
      migrations.find((migration) => migration.id === UPGRADE_ID)?.changes,
    ).toEqual([]);
    const database = running();
    const earlier = ['users', 'bot_checks'].map((table) =>
      rows(database, table),
    );
    expect(migrate(database, through)).toBe(1);
    expect(
      ['users', 'bot_checks'].map((table) => rows(database, table)),
    ).toEqual(earlier);
    expect(rows(database, 'bot_list')).toEqual([]);
    expect(database.pragma('foreign_key_check')).toEqual([]);
    database.close();
  });

  it('keeps one row per player and drops it with the account', () => {
    const database = running();
    migrate(database, through);
    const insert = database.prepare(
      'INSERT INTO bot_list (player, since, lines) VALUES (?, ?, ?)',
    );
    insert.run('u_Anna', 1, '[]');
    expect(() => insert.run('u_Anna', 2, '[]')).toThrow();
    expect(() => insert.run('u_Nobody', 2, '[]')).toThrow();
    insert.run('u_Bert', 3, '[]');
    database.prepare('DELETE FROM users WHERE id = ?').run('u_Anna');
    expect(rows(database, 'bot_list')).toEqual([
      { player: 'u_Bert', since: 3, lines: '[]' },
    ]);
    database.close();
  });
});
