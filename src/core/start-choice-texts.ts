// The German texts of the start place choice (#400, okf/features/start-choice.md).
// All [V] until the owner confirms them; the texts of the screen „Neue Runde“
// itself are the ones the owner confirmed (2026-11-30) and follow with the browser part.
import type { StartError } from './start-choice.ts';

export const HEADING = 'Startplatz-Wahl';
export const SWITCH_LABEL = 'Startplatz-Wahl';
export const SWITCH_EXPLAIN =
  'Aus: Ein Spieler bekommt zum Start einer Runde und bei der Anmeldung einen zufälligen Heimatplaneten. An: Er sucht sich Galaxie und System selbst aus und sieht bis dahin nur diese Wahl. Der Admin bekommt immer einen Heimatplaneten.';
export const DISTANCE_LABEL = 'Mindestabstand der Startplaneten (Systeme)';
export const DISTANCE_EXPLAIN =
  'Wie viele Systeme in derselben Galaxie mindestens zwischen zwei Startplaneten liegen. Eins heißt: nicht im selben System wie ein anderer Startplanet. Null heißt: keine Grenze.';
export const distanceRefusal = (least: number, most: number): string =>
  `Bitte für den Mindestabstand der Startplaneten ${least} bis ${most} ganze Systeme angeben.`;

/** The German message of each refusal [V]; none names a player. */
export const START_ERROR: Readonly<Record<StartError, string>> = {
  range: 'Dieses System gibt es nicht.',
  close:
    'In diesem System liegt zu nah ein anderer Startplanet. Such dir ein anderes System aus.',
  full: 'In diesem System ist kein Platz mehr frei. Such dir ein anderes System aus.',
};

/** The refusal of every action but the choice while the player has no planet [V]. */
export const START_FIRST = 'Such dir zuerst deinen Startplatz aus.';

/** The refusal of the choice by a player who has a planet. */
export const START_CHOSEN = 'Du hast deinen Startplatz schon gewählt.';

/** The refusal of the choice while the switch is off. */
export const START_CHOICE_OFF = 'Die Startplatz-Wahl ist in dieser Runde aus.';

/** The name of a planet chosen as the start place [V]. */
export const HOME_NAME = 'Heimatplanet';

/** The answer to the choice. */
export const started = (
  galaxy: number,
  system: number,
  position: number,
): string => `Du startest bei ${galaxy}:${system}:${position}.`;
