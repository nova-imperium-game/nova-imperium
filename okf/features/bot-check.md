---
type: feature
title: Check for automated play
description: „Automatisierung prüfen“ per player in the admin's player record, since #468 a stage control „Aus“ / „Prüfen“ / „Prüfen“ with a light or a strong brake, and an hourly list „auffällige Spieler“ that sets „Prüfen“, with raw facts from the server since the switch-on (actions, actions without active play time, hits of the action limit, the gaps between actions), at most 30 days; the brake values and the switch „Nachricht bei Bremse“ in the admin tab „Automatisierung“; the rule „Fair spielen“ in the Lexicanum (issues #181, #468).
---

# Check for automated play

* **[E]** (owner, 2026-11-14) Letting an AI or a program operate the
  interface is not allowed; the game can check it. D1: the admin switches
  the check on for one player; it is off by default.
* **[E]** (owner, 2026-11-21) D2: only hints for the admin, a list of what
  is conspicuous; no automatic warning or suspension, the admin decides with
  the existing moderation. D3: at first only what the server sees anyway;
  signals of the browser only after a separate decision on the data (#232:
  the browser sends no key, position or scroll data). D4: kept 30 days, like
  the audit log. D5: a general rule in the Lexicanum and one sentence in the
  changelog; no message to a player when the check is switched on for them.
  Adjusted by #540 (owner, 2026-12-01): „Fair spielen“ also tells the
  players that shared connections and simultaneous sign-ins can be checked
  ([Account sharing](/features/account-watch.md)).
  Not retroactive: worked out only from the moment the switch is turned on.
  The switch stays on until the admin turns it off.
* **[V]** (coordinator, 2026-11-21, Q37 to Q40) Raw facts only, no
  threshold, no verdict, no mark „auffällig“; worked out when the admin
  opens the record, no table of hints; only the newest period (switching off
  and on again starts anew).

* **[E]** (owner, 2026-11-28, #468) More than the hints: a list
  „auffällige Spieler“ (S2), a stage control in the player record
  („Aus“, „Prüfen“, „Prüfen + leichte Bremse“, „Prüfen + starke Bremse“),
  deeper analyses while a player is checked (S3), and browser signals for a
  checked player only (S4). The brake: a lower action limit per minute than
  the 120 of everyone, and a minimum gap between two actions; the values of
  both stages are settings of the admin. A refused action of a braked player
  gets its own hint: „Dein Konto ist gebremst: Die Spielleitung prüft
  auffällig automatisierte Aktionen. Bitte warte kurz zwischen deinen
  Aktionen.“ Braking stays the admin's decision; no automatic warning or
  suspension (D2).
* **[E]** (owner, 2026-11-28, comment on #468) A server-wide switch
  „Nachricht bei Bremse“, valid across rounds, off by default. On: the
  player gets a report when the brake is switched on, and the own hint on a
  refused action. Off: a refused action shows only the general „Zu viele
  Aktionen in kurzer Zeit“, so nothing reveals the brake.
* **[V]** (coordinator, 2026-11-28, B1) The thresholds, the brake values and
  the two switches of #468 are server-wide settings: rows of `settings`, in
  their own admin tab „Automatisierung“, touched by no preset of #441 and no
  „Neue Runde“.

## As built

* **[V]** The switch is a row of `bot_checks` (migration
  `20261121T1900-bot-check`): the player and `since`, the moment of the
  switch-on. No row is off. Since #468 (migration `20261128T1530-bot-stage`)
  the row has a `stage`: 1 „Prüfen“, 2 „Prüfen + leichte Bremse“, 3
  „Prüfen + starke Bremse“; a check that was on became 1. A change between
  the stages keeps `since`; „Aus“ deletes the row, and the next stage starts a
  new period [V]. The route takes `{ player, stage }` (0 to 3) and refuses
  anything else with „Bitte eine Stufe wählen.“ [V]; the audit `detail` is
  `{ before, stage }`. The row stays over a new round and goes with
  the account (`ON DELETE CASCADE`). The route `POST /api/admin/bot-check`
  (`{ player, on }`) is an admin write; its audit entry `admin.write` /
  `botCheck` names the admin (actor), the player (target), the time and
  `{ on }`. A player that does not exist and a missing on/off are refused.
* **[V]** The hints are part of the player record (`POST
  /api/admin/player`, an admin read as before): `botCheck: { since, days }`
  from `src/server/game/bot-check.ts` and the pure `src/core/bot-hints.ts`.
  The sources are what the server keeps anyway: the game actions of the
  audit log of that player (category `game`; the entries `rateLimit` are the
  hits of the action limit of #328, which the audit notes at most once an
  hour per account) and the intervals of active play time of #231. Both are
  read from `max(since, now − 30 days)`: the audit log keeps 30 days, the
  play time until the round is deleted, so the cut of 30 days is made by the
  hints (pinned by a test with older data still present).
* **[V]** A day (of the game, from 00:05 UTC, #517) is shown when it has an action or a hit, newest first:
  the number of game actions; of them, those in no interval of active play
  time; the hits of the action limit; and of the gaps between two
  successive actions of that day the shortest, the median and the middle
  half (half of the gaps lie between the two values, a quarter below and a
  quarter above; the nearest-rank quartiles, in seconds to a tenth). This
  spread is the only measure: a very regular rhythm shows as a narrow middle
  half, a fast one as small values; there is no threshold.
* **[V]** Account deletion: the audit rows of the account (as actor or
  target) are deleted by `deleteAccount`, the play time and `bot_checks` go
  by `ON DELETE CASCADE`; the hints read nothing else (not the journal).
* **[E]** (owner, 2026-11-30, D5; text chosen by the owner 2026-12-05,
  #181) The player sees when the check is on for them: switching it on from
  „Aus“ sends one report „Hinweis der Spielleitung: Für dein Konto ist die
  Prüfung auf automatisiertes Spielen eingeschaltet. Mehr dazu steht unter
  „Fair spielen“ im Lexicanum.“ (`CHECK_REPORT` in `src/core/bot-check-texts.ts`,
  push kind „Servernachrichten“, not between the stages, not when it ends).
  The hints and the stage stay out of the state and of every answer (a test
  compares the state and an answer with the check on and off, apart from the
  report). A brake of #468 shows also in its refusals, and with „Nachricht
  bei Bremse“ in its own report and hint. The admin's page shows the check in
  its own block below „Diagnose und Protokoll“ (`AdminBotCheck.svelte`), so
  the record keeps its frozen reference of #118. This replaces the earlier
  rule „the player cannot tell“ (2026-11-21).
* **[V]** The rule page „Fair spielen“ adds „Wird die Prüfung für dich
  eingeschaltet, bekommst du einen Hinweis.“ (a draft for the owner to check).

## The brake (#468, S1) [V]

* `src/core/bot-brake.ts` holds the stages, the settings and the texts;
  `src/server/http/action-limit.ts` brakes. The general limit of 120 counts
  first, then the brake of a braked account: its own window of a minute
  (refused actions counted, as in #328) and the minimum gap since the last
  action it took (a refused one does not move it).
* The brake counts only the actions the player starts, `change` and `click`
  of `ACTION_KIND` (the play actions of #335). The play time reports and
  what the page sends by itself (`view`, `auto`) keep only the general
  limit: otherwise the page of a braked player would fail at its own calls,
  and the strong brake would cut the play time the check reads.
  The actions of the admin (`ADMIN_ACTIONS`) are never braked, though they
  count as play actions, so a braked admin keeps his admin functions (review
  of #501, 2026-11-30).
* The brake reads the stage and, for a checked player, the settings on each
  play action, with no cache: measured at about 1 µs per action for an
  unchecked player and about 5 µs for a checked one (in-memory test
  database, 20,000 calls; 2026-11-30), against milliseconds for the action
  itself. A cache would need an invalidation for every writer of `settings`.
* A refusal is noted in the audit log at most once an hour per account, as
  the hits of the limit, under its own action `brake` (detail: limit and
  gap). The hints do not count it, neither as an action nor as a hit, so a
  braked player does not keep himself on the list by the brake alone.
* The refusal names the brake only while „Nachricht bei Bremse“ is on;
  otherwise it is the general text of #328.
* The report, while the message is on, when a brake is switched on from no
  brake (from „Aus“ or „Prüfen“); not between the brakes and not when it
  ends (coordinator, 2026-11-28). Push kind „Servernachrichten“.
* Starting values (the issue's examples): light 30 per minute and 1 s,
  strong 10 per minute and 5 s; ranges 1 to 119 per minute and 0 to 60 s.
  „Nachricht bei Bremse“ off.
* The tab „Automatisierung“ (`views/AdminAutomation.svelte`) shows each
  setting with what it does; „Automatisierung speichern“ is the admin action
  `botSettings`, audited with the values before and after; one value out of
  its range refuses the whole save. A value is a whole number given as a
  number or as digits (blanks around them allowed); an empty or blank field,
  no value and any other text („1e1“, „0x1“, „1.5“) are refused with the
  text of the range, so a cleared field no longer saves 0 (review of #501). The settings reach only the admin
  (`botSettings` in the state).

## Texts [V]

* Admin: heading „Automatisierung“; the checkbox „Automatisierung prüfen“;
  „Nicht geprüft“ / „Geprüft seit <Datum, Uhrzeit>“; „Auffälligkeiten seit
  dem Einschalten“; „Nur Tatsachen, keine Bewertung. Ein Treffer der
  Aktionsgrenze wird höchstens einmal je Stunde vermerkt.“; a line per day
  „<Datum>: <n> Aktionen, davon <k> ohne aktive Spielzeit; <h> Treffer der
  Aktionsgrenze; Abstände: kürzester <a> s, Median <b> s, mittlere Hälfte
  <c> s bis <d> s“ (1 Aktion in the singular); „Noch keine Aktionen seit dem
  Einschalten.“; refusals „Spieler nicht gefunden.“, „Bitte an oder aus
  wählen.“
* Lexicanum: the new rule page „Fair spielen“ (`rule-fair`, after „Dieses
  Universum“; the Lexicanum had no page of rules of conduct, so the smallest
  fitting place is a page of its own) with „Das Spiel darf nicht von einer
  KI oder einem Programm bedient werden: Jede Aktion kommt von dir. Die
  Spielleitung kann das für einzelne Spieler prüfen.“
  ([Lexicanum texts](/features/lexicanum-texts.md)).
* Changelog `changes/fair-spielen.md` (art: neu): „Regeln: Das Spiel darf
  nicht von einer KI oder einem Programm bedient werden; die Spielleitung
  kann das prüfen.“

* #468, S1: the stage field keeps its label „Automatisierung prüfen“; the
  tab „Automatisierung“; „Diese Einstellungen gelten für den ganzen Server
  und über alle Runden.“; the labels „Leichte Bremse: Aktionen je Minute“,
  „Leichte Bremse: Mindestabstand (s)“, „Starke Bremse: Aktionen je
  Minute“, „Starke Bremse: Mindestabstand (s)“, „Nachricht bei Bremse“ (the
  owner's name) with „An“ / „Aus“, and their explanations in
  `src/core/bot-brake.ts`; „Automatisierung speichern“, „Automatisierung
  gespeichert.“; the report „Hinweis der Spielleitung“: „Hinweis der
  Spielleitung: Dein Konto ist gebremst, weil Aktionen aufgefallen sind, die
  nach Automatisierung aussehen. Zwischen deinen Aktionen muss nun eine
  kurze Pause liegen. Die Spielleitung prüft das.“

## The list „auffällige Spieler“ (#468, stage 1)

* **[E]** (owner, 2026-12-10, „Geklärt“ on #468) Stage 1 in this release:
  the list in the admin panel, computed for every player from data the
  server keeps; every threshold an admin setting; a player on the list is
  set to „Prüfen“ automatically, without a brake; no automatic warning or
  suspension. The open [V] of the issue are taken as proposed.
* **[E]** (owner, 2026-12-10, thread of #468) The automatic „Prüfen“ sends
  **no** report to the player: the report of D5 comes only when the admin
  switches the check on by hand. The message on landing on the list is the
  switch „Nachricht bei Auffälligkeit“ of stage 2.
* **[V]** The window is the last 24 hours, for all four signals (the issue
  names it for „around the clock“). The signals (`src/core/bot-list.ts`):
  * the share of the game actions outside active play time, in whole
    percent;
  * the hits of the action limit (the audit notes at most one an hour);
  * the width of the middle half of the gaps between the actions
    (nearest-rank quartiles to a tenth of a second, as the hints of #181);
  * the hours of the 24 with at least one action.
  The refusals of the brake count as nothing, as in the hints.
* **[V]** Thresholds, settings of the tab „Automatisierung“ (`LIST_SETTINGS`,
  with the brakes in `BOT_SETTINGS`, server-wide, kept across rounds),
  starting values for the owner to check after the release:
  * „Liste: Mindestzahl Aktionen“ 50 (2 to 10,000): the share and the
    rhythm count only from so many actions in the window, so a player with
    a handful of actions is no case;
  * „Liste: Anteil ohne aktive Spielzeit (%)“ 50 (1 to 100);
  * „Liste: Treffer der Aktionsgrenze“ 3 (1 to 24);
  * „Liste: Breite der mittleren Hälfte der Abstände (s)“ 1 (0 to 60), on
    the list at or below it;
  * „Liste: aktive Stunden von 24“ 20 (1 to 24).
  A signal is on at its threshold (≥, the width ≤).
* **[V]** The hourly sweep (`src/server/game/bot-list.ts`, job `botList`)
  computes the list and keeps it in `bot_list` (migration
  `20261210T1400-bot-list`): the player, `since` (the landing) and the
  lines of the signals that reached their thresholds, with the thresholds
  of that computation. A landing (not on the list before) sets „Prüfen“
  when the check is „Aus“, keeps any other stage and its period, and is
  audited as `system` / `botList` with `{ signals, before, stage }`.
  While the player stays, only the lines change; „Aus“ set by the admin
  holds until the player leaves and lands anew (comment of 2026-11-28,
  decision 2: once each landing). A player with no signal left leaves the
  list; the stage the list set stays until the admin changes it (issue).
* **[V]** Every account is computed, an admin's too (the issue: every
  player). The list is admin tooling (core: „account and admin“), so it has
  no switch per round (`okf/ops/feature-switches.md`).
* **[V]** The admin sees the list in the tab „Automatisierung“ above the
  settings, in its own box „Auffällige Spieler“: a player per entry,
  „<Name>: auf der Liste seit <Datum, Uhrzeit>; Stufe „<Stufe>““, and a line
  per signal, e.g. „3 Treffer der Aktionsgrenze (ab 3)“. The texts are in
  `src/core/bot-list-texts.ts`. The list reaches only the admin
  (`botList` in the state, null for everyone else).
* **[V]** Data protection: the list reads only the audit log and the play
  time, as the hints do; a row of `bot_list` goes with the account
  (`ON DELETE CASCADE`) and stays over „Neue Runde“, like `bot_checks`.

## Abuse potential

* Checked alone and in combination (2026-12-10, #468 stage 1). The list
  changes nothing in the game: no brake, no message, no suspension, so a
  player cannot use it for an advantage over others. A player cannot put
  another player on the list: every signal counts only the player's own
  actions, hits and play time. A player cannot see the list or its
  thresholds (`botList` is null for every account but the admin; tested).
* A bot can stay below the thresholds once it knows them (a pause in the
  day, jitter in its rhythm). This is a known limit of thresholds, not a
  gap of the rules: the thresholds are secret settings of the admin, the
  owner checks them after the release, and stage 2 brings the deeper
  analyses. No new rule.

## Not built

* #468 stage 2 (a later release): the message on landing on the list with
  its switch „Nachricht bei Auffälligkeit“, the deeper analyses and the
  browser signals. The brake of S1 is built already (above).
