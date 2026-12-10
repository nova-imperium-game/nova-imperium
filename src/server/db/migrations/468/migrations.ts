// The migrations of #468. The list may hold more than one; each migration is
// never changed once it is on main and has its upgrade test
// src/server/db/upgrades/<id>.test.ts.
//
// 20261128T1530-bot-stage: the switch of #181 becomes a stage control (#468,
// owner, 2026-11-28, decision 3): 1 „Prüfen“, 2 „Prüfen + leichte Bremse“,
// 3 „Prüfen + starke Bremse“; no row stays „Aus“. A check that is on today
// becomes „Prüfen“ and keeps its `since`.
//
// 20261210T1400-bot-list: the list „auffällige Spieler“ (#468, stage 1;
// owner, 2026-11-28, decisions 1 and 8). A row is a player on the list:
// `since`, the moment they landed on it, and `lines`, the signals of the
// last computation that reached their thresholds, as a JSON list of the
// lines the admin sees (src/core/bot-list.ts). The hourly sweep writes
// it; a player leaves the list when no signal reaches its threshold. The row
// goes with the account.
import type { Migration } from '../../migration-files.ts';

const migrations: Migration[] = [
  {
    id: '20261128T1530-bot-stage',
    sql: `
    ALTER TABLE bot_checks
      ADD COLUMN stage INTEGER NOT NULL DEFAULT 1 CHECK (stage BETWEEN 1 AND 3);
  `,
  },
  {
    id: '20261210T1400-bot-list',
    changes: [],
    sql: `
    CREATE TABLE bot_list (
      player TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      since INTEGER NOT NULL,
      lines TEXT NOT NULL
    ) STRICT;
  `,
  },
];

export default migrations;
