---
type: feature
title: Intercept transports
description: 'A fleet found by a scan of the Auspex-Phalanx can intercept a marked transport at its target before it lands: the mark (Auspex-Lehre), the mission „Abfangen“, the waiting, the battle without the planet, the loot, the reports, the admin switch and the cut into pull requests (issue #444).'
---

# Intercept transports

Issue #444. The owner asked for it on 2026-11-27 (the Börse, #386, needs a way
to intercept transports). The decisions are those of the issue (264–270) and of
its comment „Geklärt“ (owner, 2026-11-30). Built in several pull requests (see
„Cut“). Related: [Moons](/features/moons.md) (Auspex-Phalanx),
[Espionage defense](/features/espionage-defense.md) (Auspex-Lehre),
[Holding](/features/holding-acs.md) (the waiting), [A switch for every
feature](/ops/feature-switches.md).

# Decisions

* **[E]** (owner, 2026-11-27, 264b) No new building: only a flight that a scan of the
  Auspex-Phalanx shows can be intercepted. (265a) No new research: the
  Auspex-Lehre is used.
* **[E]** (owner, 2026-11-27, 266a) Only a „Transport“ (the mission Versorgungsflug) and a
  „Börsenlieferung“ can be intercepted.
* **[E]** (owner, 2026-11-30, 267c, Geklärt of #444) A scan marks a flight as „Transport“ only
  when both hold: the scanning player's Auspex-Lehre is **at least 8** (value
  per round, set by the admin) and **at least as high as that of the flight's
  owner**. Only a marked flight can be intercepted. The scan's range is the
  range of the Auspex-Phalanx.
* **[E]** (owner, 2026-11-27, 268a) The intercepting fleet flies to the target of the transport,
  must arrive there before it, waits there and fights the transport before it
  lands.
* **[E]** (owner, 2026-11-27, 269a) Only the intercepting fleet and the ships of the transport
  fight. The defense and the held fleets of the target planet do not. If the
  interceptor wins, it takes the cargo up to its free hold, the rest is lost.
  Debris as in every battle.
* **[E]** (owner, 2026-11-30, Geklärt of #444) An interception creates **no moon**. The
  interceptor flies with the fuel of a normal flight and waits at the target
  like „Wache stellen“: a holding time chosen at the launch, its holding fuel,
  the shortest time of #518.
* **[E]** (owner, 2026-11-27, 270b) Its own switch per round.

# Proposals

* **[V]** The switch „Transporte abfangen“ (`interceptOn`, mark „neu“) is
  **off by default**, for new rounds and for running universes (the project's
  standing instruction: risky parts behind an admin switch that is off).
  This departs from 261a on purpose for the first release; „An“ as default is a
  later one-line change once the feature has been played. Off: the mark is
  gone from the scan, the mission is not offered, a launch is refused, and
  every running interception turns home at once with an info report to its
  owner.
* **[V]** The level of the mark is a number setting „Abfangen ab Auspex-Lehre“
  (`interceptLevel`), range 1 to 30, default 8, shown with the switch.
* **[V]** The flight kinds that can be intercepted are one list
  (`INTERCEPTABLE`, now only the transport). The Börse adds its delivery
  mission to that list when #386 is built; until then there is no
  „Börsenlieferung“ to intercept. A lost delivery counts as lost goods for its
  deliverer by 244 of #386 and is part of that issue.
* **[V]** The mission „Abfangen“ is sent from any own planet or moon to a
  marked flight of a scan (the scan result offers it). The fleet flies to the
  place the transport flies to; the server remembers the flight (`prey`, the
  id of the transport's fleet).
* **[V]** Launch checks, repeated at the arrival and at the end of every
  recheck: the switch is on; the flight exists, is on its way out
  (`state: out`) and flies to that target; it is a Transport (or a Börsenlieferung);
  both conditions of 267c hold with the Auspex-Lehre of now; the owner of the
  flight is not the sender and not an ally of the sender (as for „Wache
  stellen“, setting „Verbündete“); the noob protection and the vacation mode
  of the flight's owner apply as for an attack on that player; the
  interceptor arrives **strictly before** the transport; the chosen holding
  time reaches the transport's arrival (`arr(prey) ≤ arr + hold`). A transport on its way
  back is not interceptable: it lands at home and carries nothing it could lose.
* **[V]** The stay at the target ends **with the battle**: when the transport
  arrives, the interceptor fights. The holding time is only an upper bound; it
  is not parking, and the check above makes sure it is never longer than the
  stay needs. The holding fuel is the one of a hold for the chosen time and is
  not refunded.
* **[V]** While it waits, the interceptor is **not** a fleet that holds
  (`holds` stays false for the mission): it does not defend the planet, takes
  no slot of the 15 fleets and 4 players of the planet, and the planet's
  defense does not fight it. The scan shows it as a fleet that holds (as a
  Wache does).
* **[V]** The transport changes course: if it is recalled, ends or is gone
  before the meeting (the arrival of the interceptor or the arrival of the
  transport), the interceptor turns home at once, from where it is, as a hold
  does (`turnHomeAt`), and its owner gets an info report „Abfangen
  abgebrochen“. The owner of the transport gets no report: the transport was
  recalled by him.
* **[V]** The battle: at the arrival of the transport, before it lands, every
  interceptor that waits for that very flight fights as one party of one side
  (as an attack union does, `battleOf`) against the ships of the transport,
  with the weapons, shield and armour research of the owners. The defense and
  held fleets of the target do not take part. Several interceptors fight
  together and split the loot by their free hold (`splitLoot`).
* **[V]** After the battle:
  * The interceptor wins: the transport is gone with its ships; the winners
    take its cargo, each resource as far as the free holds of the surviving
    interceptors carry it; the rest is lost. The interceptors fly home with
    their survivors and the loot.
  * The interceptor loses, or the battle is a draw: the transport lands with
    its survivors; its cargo is cut to what the surviving ships carry
    (capacity), the rest is lost. It unloads at the target as every transport.
    The surviving interceptors fly home, a fleet without survivors is gone.
  * Debris at the position of the target: 30 % of the lost ships of both sides
    (`debrisOf`); the moon chance is not rolled (Geklärt).
* **[V]** Reports: both sides get the battle report (`battleReport`). The
  owner of the transport sees the interceptor by the rules of #228
  (Auspex-Lehre of the transport's owner). The recipient of the transport gets
  no report of an interception: he learns only that the delivery did not
  arrive. The audit log records the battle as every battle.
* **[V]** The battle is in the journal and the round archive as any battle
  at a place (#235), without the planet as a party.
* **[V]** Switching the feature off during the round: running interceptions
  turn home (see above); the mark disappears from the scan; data stays.
* **[V]** Moons off, or the Auspex-Phalanx absent: nothing is offered, because
  no scan exists. The mission itself does not need a moon; the check at the
  launch needs only the mark of the scan the player just made.
* **[V]** Texts: the label of the switch „Transporte abfangen“, the level
  setting „Abfangen ab Auspex-Lehre“, the mission „Abfangen“, the mark „Transport
  (abfangbar)“, the refusals and the reports are in German and proposals [V]
  until the owner changes them; the Lexicanum article of the mission follows
  the structure of #545.

## As built

* **[V]** `src/core/intercept.ts` holds the settings (`interceptOn`, off by
  default; `interceptLevel`, 1 to 30, default 8), `timeError` and `waitMs`;
  `src/core/intercept-booty.ts` the cut of the cargo (`booty`, the cut of an
  attack: `cutLoot` and `splitLoot`). The mark (`markError`) lives with the
  mission, in `src/features/missions/intercept/marks.ts`; the server asks it
  for the scan (`marks`) and again at every launch and arrival (`endReason`).
* **[V]** The mission `intercept` flies to the target of the flight it names
  (`prey`); the server takes target and times from the flight, not from the
  form. At the arrival it waits until the transport lands (a `hold` that ends
  exactly then, `startWaiting`); the end of the holding time is the battle
  (`MissionServer.onHoldEnd`, `src/server/game/intercept-battle.ts`).
* **[V]** The battle: every interception that waits for the transport fights
  as one side, with its owner's research; those that may no longer go on turn
  home first with a report. Winner's cargo by free hold; debris at the target;
  no moon; reports to the owners of the interceptors („Abfangen …“) and to the
  owner of the transport („Feindkontakt!“), none to the recipient; the audit
  log records the battle.
* **[V]** The browser: a marked flight in the scan panel has the button
  „Abfangen“; it opens the fleet form with that flight as the target (the
  mission list shows only „Abfangen“, with the holding time row) and a link
  „Auswahl aufheben“.

## Abuse potential

Checked on 2026-12-07 for the feature alone and with the existing ones.

* **Hiding or parking fleets.** A fleet that waits at a foreign target could be
  parked out of reach (the old pattern of fleets sent to far targets). Rules:
  the interceptor needs a marked, existing transport, must arrive before it, and
  its stay **ends with the transport's arrival**; the holding time is
  accepted only if it reaches that arrival, so choosing 32 hours stays at most
  as long as the transport takes. The scan shows a waiting fleet as one that
  holds. Test: an interception with a holding time that does not reach the
  arrival is refused; the stay ends at the battle whatever the chosen time.
* **Resource gain from nothing.** Loot is only what the transport carried, cut
  to the free hold; the rest is lost, never created. A transport that wins
  keeps its cargo cut to its survivors. Test: loot plus lost plus kept equals
  the cargo, never more.
* **Pushing and multi-accounting.** A second account sends a transport and the
  first intercepts it: the cargo moves, as a transport would move it, minus
  the loss; the interceptor must beat the transport's ships and arrive first.
  Allies (guild, friends by the setting) cannot be intercepted, so an alliance
  gives no hidden transfer route; the account watch
  ([Account watch](/features/account-watch.md)) sees the contact as for a
  transport. No new gap.
* **Attacking a protected player.** The noob protection and the vacation of
  the transport's owner apply as for an attack; a protected player's
  transports cannot be farmed. Test: protected and vacation owners are refused.
* **Information.** The mark shows only that a flight is a transport and
  its id, not the cargo, owner, mission or fuel (#217 stays); the id is needed
  to name the prey and tells nothing else. Both conditions of 267c keep a
  player with a lower Auspex-Lehre from finding transports of a better one.
  Test: a scanner below the level, or below the flight's owner, sees no mark
  and the server refuses a launch against such a flight even with a forged
  id.
* **Forged input.** The launch carries the id of the flight; the server
  recomputes all conditions (mark, level, owner, timing, state). A flight that
  is not a transport, not on its way out, an own or allied one is refused.
  Test: each of these is refused.
* **Timing games.** The interceptor must arrive strictly before the transport; at
  the same instant the transport lands. Several interceptors fight together,
  so the order of the due list decides nothing. A transport recalled in the
  last second sends the interceptors home before the battle. Test: equal times
  refused; a recall before the arrival turns home; two interceptors fight in
  one battle in any order.
* **Cancel and refund.** The holding fuel is not refunded when the interceptor
  turns home early (as for a hold); no loop makes a free interception. Test:
  the fuel of the unused hours is not returned.
* **Combinations.** Holds and Verbandsangriff: the interceptor is not a held
  fleet and not part of an attack union, it neither defends nor lifts the
  noob protection. Sondenschiff and Phalanx: both only read. Expeditions: not
  interceptable (not a transport). Endzeit gift: no mission, no slot, cannot be
  intercepted. Vacation of the sender: as for any mission. Börse (#386): an
  intercepted delivery is lost goods; the Börse must not let that fall back
  on the buyer; this is a rule of #386.
* **Round switch.** Off turns running interceptions home and removes the
  mark, so nobody keeps a protected position through the switch. Test: switch
  off turns every interceptor home and the scan shows no mark.

# Cut

* **[V]** Pull request 1: this page and the log entry, no code.
* **[V]** Pull request 2: the switch and the level setting, the pure rules
  (`core/intercept.ts`: mark, timing, cargo), the mark in the scan.
* **[V]** Pull request 3: the mission „Abfangen“: launch, waiting, turning
  home, recheck, the browser's offer in the scan.
* **[V]** Pull request 4: the battle at the transport's arrival, loot,
  debris, reports, Lexicanum and the German changelog fragment.
* **[V]** All of it off by default, so the release can carry whatever is
  merged until then.
