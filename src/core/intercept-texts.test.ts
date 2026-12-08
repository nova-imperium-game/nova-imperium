// The texts of „Transporte abfangen“ are shown by the browser and in reports
// only, so no other test reads each word: this one pins each text and each
// function of them (the mutation floor of intercept-texts.ts, #444).
import { describe, expect, it } from 'vitest';
import * as texts from './intercept-texts.ts';

describe('the texts of „Transporte abfangen“ (#444)', () => {
  it('holds the words of the admin settings', () => {
    expect(texts.HEADING).toBe('Transporte abfangen');
    expect(texts.SWITCH_LABEL).toBe('Transporte abfangen');
    expect(texts.SWITCH_EXPLAIN).toBe(
      'Aus: Der Phalanx-Scan markiert keinen Flug als Transport, der Auftrag „Abfangen“ wird nicht angeboten, ein Start wird abgelehnt, und alle laufenden Abfangflüge kehren sofort um, mit einem Bericht an ihre Besitzer. An: Ein Scan markiert Transporte, die abgefangen werden können.',
    );
    expect(texts.LEVEL_LABEL).toBe('Abfangen ab Auspex-Lehre');
    expect(texts.LEVEL_EXPLAIN).toBe(
      'Ab welcher Auspex-Lehre des scannenden Spielers ein Phalanx-Scan einen Transport markiert. Die Lehre des Scannenden muss außerdem mindestens so hoch sein wie die des Besitzers des Flugs. Gilt für Scans ab jetzt.',
    );
    expect(texts.levelRefusal(1, 20)).toBe(
      'Bitte für „Abfangen ab Auspex-Lehre“ eine ganze Zahl von 1 bis 20 angeben.',
    );
  });

  it('holds the refusals of a start', () => {
    expect(texts.INTERCEPT_SEND_ERROR).toEqual({
      preyNone: 'Wähle einen markierten Transport im Phalanx-Scan.',
      preyGone: 'Dieser Flug ist nicht mehr unterwegs oder fliegt woandershin.',
      preyUnmarked: 'Dieser Flug lässt sich nicht abfangen.',
      preyOwn: 'Eigene Flüge kannst du nicht abfangen.',
      preyAlly: 'Flüge von Verbündeten kannst du nicht abfangen.',
      preyTime: 'Deine Flotte käme nicht vor dem Transport an.',
      preyStay:
        'Die Haltezeit reicht nicht bis zur Ankunft des Transports. Wähle eine längere.',
    });
  });

  it('holds the reasons and the text of the report of an aborted interception', () => {
    expect(texts.INTERCEPT_END_TEXT).toEqual({
      off: 'Transporte abfangen wurde ausgeschaltet',
      gone: 'der Transport ist nicht mehr unterwegs',
      bond: 'der Besitzer des Transports ist jetzt ein Verbündeter',
      vacation: 'der Besitzer des Transports ist im Urlaubsmodus',
      weaker: 'die Auspex-Lehre des Besitzers übertrifft jetzt deine',
      level: 'der Admin hat die nötige Auspex-Lehre angehoben',
    });
    expect(texts.INTERCEPT_REPORT_TITLE).toBe('Abfangen abgebrochen');
    expect(texts.abortText('2:5:3', 'grund')).toBe(
      'Dein Abfangen bei 2:5:3 wurde abgebrochen: grund. Deine Flotte kehrt zurück.',
    );
  });

  it('holds the words of the battle reports and of the fleet form', () => {
    expect(texts.INTERCEPT_BATTLE.place).toBe('Orbit');
    expect(texts.INTERCEPT_BATTLE.attack('Orbit 2:5:3', 'Sieg')).toBe(
      'Abfangen Orbit 2:5:3 – Sieg',
    );
    expect(texts.INTERCEPT_BATTLE.contact('2:5:3', 'Alpha')).toBe(
      'Feindkontakt! Dein Transport bei 2:5:3 wird von Alpha abgefangen',
    );
    expect(texts.PREY_NOTE('2:5:3')).toBe(
      'Abfangen: markierter Transport nach 2:5:3',
    );
    expect(texts.PREY_CLEAR).toBe('Auswahl aufheben');
  });
});
