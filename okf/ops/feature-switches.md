---
type: Policy
title: A switch for every feature
description: Every feature outside the core gets an on/off switch per round, so a round can be played with the classic rules alone or with new features; classic and comfort features included.
tags: [admin, round-settings, classic, presets]
status: draft
generated: { by: claude-code/web, at: 2026-11-27T16:00:00Z }
---

# Decisions

The owner, 2026-11-27 (259b, 260a, 261a, 262b, 263a): „für jedes Feature
was wir bauen, auch einen an und aus Schalter … Sodass man ein klassisches
… haben kann oder eben neue Features aktivieren kann.“

* **[E]** Every feature gets an on/off switch per round. This holds for new
  features, for classic features (259b) and for comfort and interface
  features, such as the Lexicanum, push or the achievements (262b).
* **[E]** Always on, without a switch, is the core of the scope in
  [Overview](/overview.md) (263a):
  * planets, resources, buildings, research, shipyard, defense;
  * galaxy, attacks, espionage, transports, colonization;
  * sign-in, account and admin.
* **[E]** The default of a new switch (261a):
  * Running universes get „An“. The update adds the feature and changes
    nothing else.
  * In „Neue Runde“ the chosen preset applies (#441). The preset
    „Klassisch“ sets the switch of every feature that is not classic to
    „Aus“.
* **[E]** Existing features without a switch get one later through one
  collection issue (260a). The assistant lists them for the owner to
  confirm, together with the marks „klassisch“ or „neu“ of #441.

# Proposals

* **[V]** A switch is a round setting like `roundMarketOn`:
  * it is a `live` row, shown in „Neue Runde“ and „Universum“;
  * it is audited like every settings save;
  * it carries its mark „klassisch“ or „neu“ (#441).
* **[V]** While a switch is off:
  * the feature is not offered: its views, menu entries and Lexicanum
    pages are hidden, as #404 does for the marketplace;
  * the server refuses its actions.
* **[E]** What happens to running state when the admin switches a feature
  off during a round (owner, 2026-12-10, decision card in the project
  thread; replaces „decided per feature“): everything running ends at once
  with a full refund. Research, builds and orders of the feature are
  cancelled and their cost is returned in full; fleets of its missions turn
  home. This holds for every feature of #465 and for the Auspex-Sondierung.
  Earlier cases: running holds turn home (#440, 240a); the
  Börse cancels open orders and lets closed contracts run to their end
  (#386, 251; closed contracts stay the exception of the Börse).
* **[V]** Every issue of a feature names its switch, the label of the
  switch, its mark „klassisch“ or „neu“, and what switching it off during
  a round does.
* **[V]** A feature that needs another feature, such as an interception
  that needs the Auspex-Phalanx on a moon, is not offered while the other
  one is off.

# Enforced (#579)

* **[E]** (owner, 2026-12-01, review of the code) A field `switch` on every
  server feature, and on the mission rules, whose actions are not core;
  the dispatcher refuses its actions while the switch is off. A test over
  every switch of the round settings: each gates at least one action or
  view („switch X gates no action and no view“).
* **[E]** One helper `switchSetting` gives the entry of the registry and
  its `isOn(round)`; every switch uses it, „An“/„Aus“.
* **[E]** Every non-core view and Lexicanum page is bound to a switch or
  stands on a core list („view X: no switch (feature-switches.md)“).
* **[E]** (owner, 2026-12-01, the questions of #597) The night protection,
  the stay of expeditions by the speed, the colony research, the union
  timing and the chat window each block a real part of an action or of a
  view while they are off; the test needs no exception for „a switch of a
  rule“. Friends, highscore, Lexicanum and news get their own switch later.
  The page „Wache stellen und Verbandsangriff“ is shown while holds or
  unions are on. Achievements, the daily reward and guilds are live
  switches. Every feature keeps its state while it is off: its actions are
  refused and its views hidden, its data stays and is back when it is on
  again; only the round reset empties it. The admin reads „An:“/„Aus:“ and
  „An“/„Aus“. A German changelog fragment tells the players.
* **[V]** As built:
  * `switchSetting` (`src/core/live-switch.ts`): live, 0/1, „An“/„Aus“,
    marked `onOff`, „An“ by default unless the switch says otherwise, with
    an optional `note` below its selection in „Neue Runde“ (the warning of
    „Gilden“). Every switch uses it: holds, unions, union timing,
    marketplace, chat window, night protection, the stay of expeditions
    by the speed, the colony research, achievements, the daily reward and
    guilds. The stored values stay 0 and 1, so no migration is needed; a
    round archive from before stored the three switches of the registry as
    yes or no and reads as 1 or 0. With no setting left that only a new
    round sets, „Dieses Universum“ shows its second table only while one
    exists.
  * `switchOn(round, name)` and `anySwitchOn` (`src/core/round.ts`) read
    any switch; a name that is no switch throws, so a wrong binding stops
    the start.
  * `ServerFeature.switch`: `{ name, off, actions? }` or a list. Guilds (3
    modules), achievements and the daily reward (one switch each), the
    trade of the marketplace, the actions of the holds and the invitation
    to a union are gated; their hand checks are gone. The plan and the
    joining of a union inside a send keep theirs: parts of the core action
    `send`. The state of a switched-off feature is built as while on; a
    view outside the feature's own reads its switch: the tab „Gilde“ and
    the chat window, the guild tag of the buddy list and the mark of the
    daily reward. Achievements and the daily reward count nothing while
    off (no progress, no day of the streak).
  * The mission rules carry `switch` (`{ name, off, isOn }`, exported as
    `switch`) instead of `offered`: Wache stellen.
  * `ClientView.switch` and the `switch` of a Lexicanum page (which replaces
    its `offered`): offered while one of the switches is on; a view with
    `switch` and `offered` stops the start. Marketplace, guilds and
    rewards (view and page), and the page „Wache stellen und
    Verbandsangriff“ (holds or unions).
  * A switch whose feature has no action and no view of its own declares
    what it blocks while off (`blocks`: `action:<type>`, `view:<key>` or
    `frame`, and the part): the night protection the refusal of a hostile
    order that arrives in the night, in `send` (the row „Nachtruhe“ of the
    fleet form, first planned, is not built: #597 review [V]), the
    stay by the speed the real time beside the hours of the stay, the
    colony research the research Kolonialverwaltung (refused and not
    listed), the union timing the delayed start of a new union in `send`
    and its field, the chat window the window of the frame.
  * The lists (`src/core/core-features.ts`): the core views and pages
    (263a) and the views and pages of features without a switch yet
    (260a: friends, highscore, Lexicanum, news; the pages of moons, jump
    gates, missiles, survey, expeditions, vacation, vision, highscore,
    Endzeit).
  * `src/test/feature-switches.test.ts`: every switch gates or blocks
    something; a block names an action or view that exists, or the frame;
    every switch is of `switchSetting`; every view and page is bound or
    listed, and the lists name existing views and pages once.

# Core and features (#465)

* **[E]** (owner, 2026-12-10) Something that several features use belongs
  to the core, not to a feature: „etwas gehört immer zum kern, wenns von
  mehreren features verwendet wird“.
* **[E]** (owner, 2026-12-10) A part may move from a feature to the core
  and back when the number of its users changes, but a feature never uses
  a part of another feature: „ein feature darf niemals etwas von einem
  anderen nachnutzen“. What two features share moves to the core first.
* **[E]** (owner, 2026-12-10, decision card) Moons with the debris fields,
  friends and the play time are core and get no switch. The features that
  use them (Mondbruch, the scan of the Auspex-Phalanx, the Warp-Tor, …)
  keep their own switches.
* **[E]** (owner, 2026-12-10, decision card) A survey stored before the
  survey was switched off still counts for a colonization (its 30 days run
  as before); only new surveys are refused.
* **[E]** (owner, 2026-12-10, decision card) The round events, the round
  archive, the rewind and the round report are core: no switch, the events
  are always written.
* **[E]** (owner, 2026-11-28, confirmed 2026-12-10) The news get no switch:
  the view `news` stands on the core list.
* **[V]** `cancelOrder` is core: it serves the shipyard and the defense,
  both core.
* **[E]** (owner, 2026-12-10, decided for him by the coordinator on his
  word) The membership of a guild is core: the Schnellwahl, the hold and the
  union read it. The guild features themselves (page, chat, ranks) stay
  behind their switch.

# Comfort and interface (#465, group 3) [V]

Live switches of `switchSetting` in `src/core/comfort.ts`, heading
„Komfort und Oberfläche“, „An“ by default:

* `lexicanumOn` „Lexicanum“: the view, every „?“ of a list entry and the
  link „Dieses Universum“ of the options; the pages need no switch of their
  own, they are inside the view.
* `pushOn` „Browser-Benachrichtigungen“: the boxes of the options are
  hidden, `pushOptions`, `GET /api/push/key` and `POST /api/push/subscribe`
  are refused (unsubscribe stays), `queuePush` queues nothing, and the
  delivery drops every queued push (what runs ends at once, #919).
* `overviewCardsOn` „Karten der Übersicht“: the cards „Läuft“, „Achtung“
  and „Bereit“ of the phone.
* `menuHintsOn` „Hinweise im Menü“: every mark of the menu, the unread
  messages and the news included.
* `cargoFillOn` „Ladung automatisch füllen“: the buttons „alles“ are hidden
  and `send` ignores the intent `cargoAll`; the typed amounts load.
* `quickTargetsOn` „Schnellwahl der Ziele“: the state `quick` is empty, the
  row „Schnellwahl“ is hidden and `send` records no target; the stored
  targets stay.
* `requirementsOn` „Voraussetzungen anzeigen“: the list „Benötigt:“ of a
  list entry.

The per-player options (explanation texts, level overview, push kinds) stay
options of each player under these switches (owner, 2026-11-28).

# Social and economy (#465, group 2) [V]

Live switches of `switchSetting` in `src/core/social.ts`, heading „Soziales
und Wirtschaft“, „An“ by default; friends, the play time and the activity
are core (owner, 2026-12-10):

* `privateMessagesOn` „Private Nachrichten“: every action of the private
  messages is refused; the tabs „Posteingang“ and „Gesendet“, their count in
  the mark of „Nachrichten“ and the tab „Persönlich“ of the chat window are
  hidden (no tab, no window). Messages, blocks and options stay.
* `vacationOn` „Urlaubsmodus“: start and end are refused, the box and the
  page `rule-vacation` are hidden; switched off, every running vacation ends
  at once with a notice (owner, 2026-12-10, running state).
* `mainPlanetOn` „Hauptplanet wechseln“: `mainPlanet` is refused and the box
  hidden; the chosen main planet stays.
* `abandonOn` „Kolonie aufgeben“: `abandon` is refused and the button
  hidden; no position lock holds and the Sternenkarte shows none; the stored
  locks are back when it is on again.
* `demolitionOn` „Abriss“: `demolish` is refused and „Zurückbauen“ hidden;
  switched off, every running demolition is cancelled with its whole cost
  back.
* `cancelOrder` stays core (above). The view `friends` is on the core list.
* **[E]** (owner, 2026-12-10, decided for him by the coordinator on his
  word) The chat window shows only what is on: the private messages and the
  guild chat each by their own switch; without any of them it is not shown.

# Fleets and moon (#465, group 1) [V]

Live switches of `switchSetting` in `src/core/fleet-switches.ts`, heading
„Flotten und Mond“, „An“ by default. Moons with the debris and the harvest,
deploy, the noob protection, the activity and the points are core (owner,
2026-11-28, 2026-12-10); the highscore keeps „Highscore zeigt: nichts“ as
its switch (owner, 2026-12-10), listed in `BOUND_BY_SETTING`:

* `expeditionsOn`, `moonbreakOn`, `surveyOn`: the switch of the mission
  (`MissionRules.switch`), so the mission is refused and not offered; the
  page of each rule is bound. Switched off, every flight of the mission that
  is out or staying turns home at once like a recall
  (`src/server/game/fleet-switches.ts`). A stored survey still counts for a
  colonization (owner, 2026-12-10).
* `missilesOn` „Raketen“: `missile` and `tearDownMissiles` are refused; the
  Raketenkrypta, the Raketen and the Abfangraketen are not offered
  (`offered`, as the Handelsposten), the launch in the Sternenkarte and
  „Verschrotten“ are hidden. Switched off, missiles in flight go back into
  the stock of their planet, and their build and shipyard orders are
  cancelled with the whole cost back. Stocks and silo levels stay.
* `jumpGateOn` „Warp-Tor“: `jump` is refused and the box of the fleet view
  hidden; the gates stay.
* `endzeitOn` „Endzeit“: the admin action is refused and its box hidden.
  Gift fleets already out keep flying (they have no origin to return to).
* The scan of the Auspex-Phalanx has the switch of the interception already.
* **[E]** (owner, 2026-12-10, decided for him by the coordinator on his
  word) The fleet recognition is core: no switch, `rule-vision` stands on
  the core list.
