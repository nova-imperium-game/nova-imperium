// The texts of the start place choice are shown by the browser only, so no
// other test reads them: this one pins each text and each function of them,
// so a changed word or a changed branch fails here (the mutation floor of
// start-choice-texts.ts, #400).
import { describe, expect, it } from 'vitest';
import * as texts from './start-choice-texts.ts';

describe('the texts of the start place choice (#400)', () => {
  it('holds the words of the admin settings', () => {
    expect(texts.HEADING).toBe('Startplatz-Wahl');
    expect(texts.SWITCH_LABEL).toBe('Startplatz-Wahl');
    expect(texts.SWITCH_EXPLAIN).toBe(
      'Aus: Ein Spieler bekommt zum Start einer Runde und bei der Anmeldung einen zufälligen Heimatplaneten. An: Er sucht sich Galaxie und System selbst aus und sieht bis dahin nur diese Wahl. Der Admin bekommt immer einen Heimatplaneten.',
    );
    expect(texts.DISTANCE_LABEL).toBe(
      'Mindestabstand der Startplaneten (Systeme)',
    );
    expect(texts.DISTANCE_EXPLAIN).toBe(
      'Wie viele Systeme in derselben Galaxie mindestens zwischen zwei Startplaneten liegen. Eins heißt: nicht im selben System wie ein anderer Startplanet. Null heißt: keine Grenze.',
    );
    expect(texts.distanceRefusal(0, 9)).toBe(
      'Bitte für den Mindestabstand der Startplaneten 0 bis 9 ganze Systeme angeben.',
    );
  });

  it('holds the refusals and the answer', () => {
    expect(texts.START_ERROR).toEqual({
      range: 'Dieses System gibt es nicht.',
      close:
        'In diesem System liegt zu nah ein anderer Startplanet. Such dir ein anderes System aus.',
      full: 'In diesem System ist kein Platz mehr frei. Such dir ein anderes System aus.',
    });
    expect(texts.START_FIRST).toBe('Such dir zuerst deinen Startplatz aus.');
    expect(texts.START_CHOSEN).toBe('Du hast deinen Startplatz schon gewählt.');
    expect(texts.START_CHOICE_OFF).toBe(
      'Die Startplatz-Wahl ist in dieser Runde aus.',
    );
    expect(texts.HOME_NAME).toBe('Heimatplanet');
    expect(texts.started(2, 31, 4)).toBe('Du startest bei 2:31:4.');
  });

  it('holds the words of the screen „Neue Runde“', () => {
    expect(texts.SCREEN_HEADING).toBe('Neue Runde');
    expect(texts.SCREEN_OVER).toBe(
      'Die letzte Runde ist vorbei. Eine neue Runde hat begonnen.',
    );
    expect(texts.SCREEN_ZERO).toBe(
      'Du fängst bei null an. Such dir deinen Startplatz aus und leg los.',
    );
    expect(texts.SCREEN_BUTTON).toBe('Hier starten');
  });

  it('holds the words of the look back', () => {
    expect(texts.LOOK_HEADING(7)).toBe('Rückblick auf Runde 7');
    expect(texts.LOOK_LENGTH(1)).toBe('Die Runde dauerte 1 Tag.');
    expect(texts.LOOK_LENGTH(0)).toBe('Die Runde dauerte 0 Tage.');
    expect(texts.LOOK_LENGTH(12)).toBe('Die Runde dauerte 12 Tage.');
    expect(texts.LOOK_YOU).toBe('Dein Ergebnis');
    expect(texts.LOOK_TOP).toBe('Die Besten');
    expect(texts.LOOK_RANK(3, 40)).toBe('Platz 3 von 40');
    expect(texts.LOOK_POINTS).toBe('Punkte');
    expect(texts.LOOK_BATTLES).toBe('Kämpfe');
    expect(texts.LOOK_RESOURCES).toBe('Rohstoffe am Ende');
    expect(texts.LOOK_PLACES).toBe('Planeten und Monde');
    expect(texts.LOOK_PLAYTIME).toBe('Spielzeit');
    expect(texts.LOOK_ARCHIVE).toBe(
      'Den ganzen Bericht findest du im Rundenarchiv, sobald du gestartet hast.',
    );
  });

  it('holds the words of the choice form', () => {
    expect(texts.FIELD_GALAXY).toBe('Galaxie');
    expect(texts.FIELD_SYSTEM).toBe('System');
    expect(texts.GALAXY_OPTION(3, 12)).toBe('Galaxie 3 (12 Spieler)');
    expect(texts.SYSTEM_HINT(0)).toBe('Die Position im System wird ausgelost.');
    expect(texts.SYSTEM_HINT(1)).toBe(
      'Die Position im System wird ausgelost. Zum nächsten Startplaneten gilt ein Abstand von mindestens 1 System.',
    );
    expect(texts.SYSTEM_HINT(3)).toBe(
      'Die Position im System wird ausgelost. Zum nächsten Startplaneten gilt ein Abstand von mindestens 3 Systemen.',
    );
    expect(texts.LOGOUT).toBe('Logout');
  });
});
