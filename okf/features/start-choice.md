---
type: feature
title: New round with a start place of the player's choice
description: At a new round and at registration the player chooses galaxy and system of the first planet instead of getting one assigned; the screen „Neue Runde“ with a look back, the minimum distance, the rule of every place while no planet is chosen, the admin switch and the cut into pull requests (issue #400).
---

# New round with a start place of the player's choice

Issue #400. The owner asked for it on 2026-11-25 after starting a new round:
nothing showed that a new round began, and the planets were simply assigned.
The decisions are those of the issue and of its comment „Geklärt“ (owner,
2026-11-30). Built after #395, in several pull requests (see „Cut“).

# Decisions

* **[E]** On the first login after a new round started, the player sees the
  screen „Neue Runde“: a look back at the last round, then the choice of the
  start place (owner, 2026-11-25, 88a).
* **[E]** (owner, 2026-11-25, 89b) The player chooses the galaxy and the
  system; the position in that system is random.
* **[E]** (owner, 2026-11-25, 90a) Until the player has chosen, the player
  has no planet and can only choose; there is no deadline.
* **[E]** (owner, 2026-11-25, 91b and 99a) A minimum distance to every other
  start planet applies, counted in systems of the same galaxy. The admin sets it per round in „Neue
  Runde“, from 0 to 20, default 1: 1 means not in the same system as another
  start planet, 0 means no limit.
* **[E]** While a player has not chosen, the player takes part nowhere: no
  reward, no highscore, no map, no Endzeit gift. Guild and friends stay
  stored (owner, 2026-11-30).
* **[E]** The look back is detailed: own statistics (battles, resources, play
  time), the top three, and a link to the round archive
  ([Round archive](/features/round-archive.md), #235) (owner, 2026-11-30).
* **[E]** A player who registers during a running round chooses the same way.
  A taken or too close position is refused with a message and the player
  chooses again (owner, 2026-11-30).
* **[E]** Texts (owner, 2026-11-30): heading „Neue Runde“; „Die letzte Runde
  ist vorbei. Eine neue Runde hat begonnen.“; „Du fängst bei null an. Such
  dir deinen Startplatz aus und leg los.“; button „Hier starten“.
* **[E]** (owner, 2026-11-25, #400) It replaces the part „gets a fresh
  planet“ of [Admin](/features/admin.md); research, fleets and reports are still
  cleared.

# Proposals

* **[V]** (the project's standing instruction: risky parts behind an admin
  switch, [A switch for every feature](/ops/feature-switches.md)) One switch
  „Startplatz-Wahl“ of the round, mark „neu“, **off by default**: while it is
  off, a new round and a registration place a home planet as before. The
  minimum distance is a second number setting, shown in „Neue Runde“ only
  while the switch is on (`shownWhen`).
* **[V]** Switching it off during a round changes nothing for players that
  have chosen; a player still without a planet gets a random home planet at
  that moment, so nobody stays locked out.
* **[V]** The choice is final: the action `chooseStart` is refused for a
  player who has a planet. It takes galaxy and system only; the position is
  drawn on the server by the rule of `placePlanet` (4 to 12), and a client
  cannot send a position.
* **[V]** A system is refused when (a) no free position is left in it, (b) a
  start planet of another player lies within the minimum distance (systems
  of the same galaxy; another galaxy never counts), (c) a position lock of a
  given-up colony covers all free positions. The refusal says which of the
  three in one German sentence, without naming a player. Two choices at the
  same time are decided in one transaction: the second is refused.
* **[V]** The screen shows per galaxy only the number of players, as the
  public statistics do, not which systems are taken; a refusal is the only
  hint (no scouting of start places).
* **[V]** The look back reads the archive of the closed round only; a player
  who did not take part in it sees no own statistics, only the top three.
  It shows no name or number of another player besides the top three that the
  archive already publishes.
* **[V]** A player registering in the very first round (no round closed
  before) sees the choice without a look back.

# The places that need a planet

Each place gets a rule while a player has no planet (owner, 2026-11-30: the
loop lists them [V]). „Takes part nowhere“ is the rule of the owner; the
right column is its reading for the place.

| Place | Rule while no planet is chosen [V] |
|---|---|
| Sign-in, account, options, deleting the account | Work as always. |
| The choice and the look back | The only game screen; every other action is refused with „Such dir zuerst deinen Startplatz aus.“ |
| Server dispatcher | Refuses every action except `chooseStart` and `options` with „Such dir zuerst deinen Startplatz aus.“; the admin's actions are not refused. |
| Highscore (`scores.ts`) | The player is not listed and not counted. |
| Sternenkarte and galaxy view | The player sees none; the player's name is on no map. |
| Daily reward, achievements (`achievements.ts`, home planet) | None is given and none counts; time without a planet does not count as a day. |
| Endzeit gift (`endzeit.ts`, `planets.home`) | The player gets none; a player who chooses later in the round gets none either unless the gift is given afterwards by the admin. |
| Production, settlement, vacation (`vacation.ts`) | Nothing to settle; vacation mode is refused. |
| Main planet (`main-planet.ts`) | `homePlanet` is null; the choice of a main planet is refused. |
| Colony limit (`colony-limit.ts`) | Counts zero planets. |
| Round archive (`round-events.ts`, `joinRound`) | The seat and the baseline are written when the player chooses, not at the reset: a player who never chooses is no participant ([Round archive](/features/round-archive.md): a participant has a planet). |
| Guilds, friends | Stored; the player stays a member, sees no guild page and takes no guild action (not even leaving: the dispatcher refuses all but the choice); guild points do not count. |
| Private messages | Stored; the lock screen shows them as the vacation mode does, sending is refused. A message from another player is stored and waits. |
| Web Push (`web-push.ts`) | None is sent (no planet, no event); the push of the new round is the only one (see „Push“). |
| Own activity and play time | Not counted. |
| Admin | **[V]** The admin always gets a home planet and is never locked; the admin sees the others as players without points. Placing a waiting player by hand is not built; switching the choice off places every waiting player at random. |
| Ranking and player list | A waiting player is in the list of players with the name and `waiting` only: no points, no main planet, not in the highscore. |
| Account watch (`account-watch.md`) | Unchanged: signals are read from sign-in, not from the planet. |

# Push

**[V]** One push kind `newRound`, „Neue Runde“, on by default, in
[Push settings](/features/push-settings.md): „Eine neue Runde hat begonnen.
Such dir deinen Startplatz aus.“ It is sent once to every account at a new
round with the switch on, and once to every account on the switch itself.
It names no player and no place.

## Abuse potential

Checked on 2026-12-07 for the feature alone and with the existing ones.

* **Hiding or parking assets.** A player without a planet owns nothing and is
  on no map, so there is nothing to hide; waiting is free because there is no
  deadline, but also gives nothing: no production, no highscore, no reward,
  no protection time that runs (the newbie protection starts with the first
  planet). No gap.
* **Choosing with information.** The screen shows no occupied systems and the
  choice is final, so a player cannot scout the universe by trying systems
  and cannot move after seeing neighbours. The refusal text is the only
  signal and names no player. A late chooser could read the highscore and the
  map of the others; the rule closes it: a player without a planet sees
  neither. Test: a player without a planet gets no map, no highscore and no
  other player's planets in the state.
* **Starting beside a friend or an enemy.** Choosing the system of a guild
  mate is allowed and wanted (a group of friends). The minimum distance
  (default 1) keeps two start planets out of one system; with 0 the admin
  allows it knowingly. Starting beside a weak player to farm them is the
  same as colonising beside them today; the protection rules apply as for any
  new planet. Test: the minimum distance is refused at 1 in the same system
  and allowed in the next.
* **Multiple accounts feeding one another.** Choosing next to an own second
  account is the same as colonising there; [Account sharing and multiple
  accounts](/features/account-watch.md) applies unchanged and the choice adds
  no signal. No new gap.
* **Racing for a start place.** Two players choosing one free system at once:
  the choice is one transaction and the position is checked inside it; the
  second is refused. Test: two choices on the last free position, one wins.
* **Input the browser does not offer.** The request carries galaxy and
  system only; a position, an owner or a name in it is rejected by the schema;
  a player who already has a planet is refused, so the action cannot be used
  to get a second home planet or to move. Test: `chooseStart` with a planet
  is refused, with an extra field is refused.
* **Round change.** The reset empties the planets first and places none while
  the switch is on, so nobody keeps a planet through the reset; the vacation
  and main planet fields are cleared as before. Test: after the reset with
  the switch on, no player has a planet.
* **Combination with Endzeit, the market and guild features.** All of them
  need a planet and are refused or empty without one (table above); none is
  reached by the choice screen. A test over the table (`takes part nowhere`)
  plays one action of each group with a player without a planet and expects
  the refusal.
* **Look back as a leak.** It shows only the own numbers and the top three
  that the archive already publishes; it cannot be used to read another
  player's statistics. A player who took part in no round sees the best three
  too (names and points, nothing else). Test: the answer holds no account id
  and no other seat (`start-choice.test.ts`).
* **Players per galaxy.** The screen shows how many players started in each
  galaxy, as the public map does; nothing about systems. A late chooser can
  pick the emptiest galaxy: intended, the minimum distance still applies.

# Cut

* **[V]** Pull request 1: this page, the decisions in the OKF, no code.
* **[V]** Pull request 2 (built, #400): the switch and the minimum distance, `chooseStart`
  on the server, the reset and the registration without a planet while the
  switch is on, the dispatcher gate, and the rules of the table above with
  their tests. Off by default, so a running universe is unchanged.
* **[V]** Pull request 3 (built, #400): the screen „Neue Runde“ with the look back and the
  choice in the browser, the push kind and the German changelog fragment.
* **[V]** Release: the next one after 26.12.2.

# As built (pull request 2)

* **[V]** `core/start-choice.ts` (switch `startChoiceOn`, setting
  `startDistance`, `startError` with the codes `range`, `close`, `full`),
  `core/start-choice-texts.ts` (the German texts), `server/game/start-choice.ts`
  (`chooseStart`, `startPlanet`, `placeWaiting`, `mustChoose`), the state key
  `startChoice` (`{ distance }`, null once a planet exists).
* **[V]** The player entry of a waiting player carries `waiting: true`; the
  ranking of the browser skips it.
* **[V]** The browser part (pull request 3) must land in the same release:
  with the switch on and no screen a player would see a lock without a
  choice.

# As built (pull request 3)

* **[V]** The screen „Neue Runde“ (`client/logic/start-choice.ts`, the
  button in `client/features/start-choice.ts`, shown by `renderGate`) holds
  the look back and the choice: a selection of the galaxy with the number of
  players in it, a field for the system, the hint about the minimum
  distance, „Hier starten“ and „Logout“. The four texts of the owner are
  used word for word; the rest of the texts are proposals [V]
  (`core/start-choice-texts.ts`).
* **[V]** The look back (`lookBackOf`, `server/game/round-report.ts`) is part
  of the state key `startChoice`, because the dispatcher refuses every action
  but the choice: the last finished round, its length, the best three with
  their total points, and for a player of that round the own place, points,
  battles (the arrivals with a battle where the seat attacked or was the
  target), the resources at the cutoff, planets and moons and the play time.
  A player who did not take part sees the best three only. No account id is
  sent.
* **[V]** The link to the round archive is a sentence: „Den ganzen Bericht
  findest du im Rundenarchiv, sobald du gestartet hast.“ The archive is a
  view of the game, which a player without a planet does not have; a link
  while waiting is open [U].
* **[V]** The push kind `newRound` of the proposal above is not built in
  this pull request; it is a follow-up issue.
* **[V]** Decision for #874, a follow-up of #400 (recommendation taken while the owner is away,
  2026-12-07): the push kind `newRound` is built in the release after the one
  that carries the screen, not in the first one; it needs a new kind in the
  push settings and a migration of the stored choices, which is not small. The
  link to the archive stays a sentence until the archive views work without a
  planet.

# Open [U]

* Whether a real link to the archive is wanted while the player waits (it needs the archive views without a planet).
* Whether the best three may be shown to a player who took part in no round (built: yes, names and points only, as the archive publishes them to participants).
* The wording of the refusals and the look back's layout (proposals [V] in
  the pull request that builds them).
* Whether the admin should choose too (built: the admin always gets a planet).
* Whether a player who chooses late in a round gets the Endzeit gift
  afterwards (proposal: no, the admin decides).
