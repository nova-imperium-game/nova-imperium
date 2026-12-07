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

// The screen „Neue Runde“ (#400). The four texts in the first block are the
// ones the owner confirmed on 2026-11-30; the rest is proposed [V].
export const SCREEN_HEADING = 'Neue Runde';
export const SCREEN_OVER =
  'Die letzte Runde ist vorbei. Eine neue Runde hat begonnen.';
export const SCREEN_ZERO =
  'Du fängst bei null an. Such dir deinen Startplatz aus und leg los.';
export const SCREEN_BUTTON = 'Hier starten';

export const LOOK_HEADING = (round: number): string =>
  `Rückblick auf Runde ${round}`;
export const LOOK_LENGTH = (days: number): string =>
  `Die Runde dauerte ${days} ${days === 1 ? 'Tag' : 'Tage'}.`;
export const LOOK_YOU = 'Dein Ergebnis';
export const LOOK_TOP = 'Die Besten';
export const LOOK_RANK = (rank: number, among: number): string =>
  `Platz ${rank} von ${among}`;
export const LOOK_POINTS = 'Punkte';
export const LOOK_BATTLES = 'Kämpfe';
export const LOOK_RESOURCES = 'Rohstoffe am Ende';
export const LOOK_PLACES = 'Planeten und Monde';
export const LOOK_PLAYTIME = 'Spielzeit';
export const LOOK_ARCHIVE =
  'Den ganzen Bericht findest du im Rundenarchiv, sobald du gestartet hast.';

export const FIELD_GALAXY = 'Galaxie';
export const FIELD_SYSTEM = 'System';
export const GALAXY_OPTION = (galaxy: number, players: number): string =>
  `Galaxie ${galaxy} (${players} ${'Spieler'})`;
export const SYSTEM_HINT = (distance: number): string =>
  distance === 0
    ? 'Die Position im System wird ausgelost.'
    : `Die Position im System wird ausgelost. Zum nächsten Startplaneten gilt ein Abstand von mindestens ${distance} ${distance === 1 ? 'System' : 'Systemen'}.`;
export const LOGOUT = 'Logout';
