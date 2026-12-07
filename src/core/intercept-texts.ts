// The German texts of „Transporte abfangen“ (#444, okf/features/interception.md).
// All [V] until the owner confirms them.
export const HEADING = 'Transporte abfangen';
export const SWITCH_LABEL = 'Transporte abfangen';
export const SWITCH_EXPLAIN =
  'Aus: Der Phalanx-Scan markiert keinen Flug als Transport, der Auftrag „Abfangen“ wird nicht angeboten, ein Start wird abgelehnt, und alle laufenden Abfangflüge kehren sofort um, mit einem Bericht an ihre Besitzer. An: Ein Scan markiert Transporte, die abgefangen werden können.';
export const LEVEL_LABEL = 'Abfangen ab Auspex-Lehre';
export const LEVEL_EXPLAIN =
  'Ab welcher Auspex-Lehre des scannenden Spielers ein Phalanx-Scan einen Transport markiert. Die Lehre des Scannenden muss außerdem mindestens so hoch sein wie die des Besitzers des Flugs. Gilt für Scans ab jetzt.';
export const levelRefusal = (least: number, most: number): string =>
  `Bitte für „${LEVEL_LABEL}“ eine ganze Zahl von ${least} bis ${most} angeben.`;

/** The German message of each refusal of an interception [V]; none names the owner of the flight. */
export const INTERCEPT_SEND_ERROR = {
  preyNone: 'Wähle einen markierten Transport im Phalanx-Scan.',
  preyGone: 'Dieser Flug ist nicht mehr unterwegs oder fliegt woandershin.',
  preyUnmarked: 'Dieser Flug lässt sich nicht abfangen.',
  preyOwn: 'Eigene Flüge kannst du nicht abfangen.',
  preyAlly: 'Flüge von Verbündeten kannst du nicht abfangen.',
  preyTime: 'Deine Flotte käme nicht vor dem Transport an.',
  preyStay:
    'Die Haltezeit reicht nicht bis zur Ankunft des Transports. Wähle eine längere.',
} as const;

/** Why a running interception turns home, in the words of the report [V]. */
export const INTERCEPT_END_TEXT = {
  off: 'Transporte abfangen wurde ausgeschaltet',
  gone: 'der Transport ist nicht mehr unterwegs',
  bond: 'der Besitzer des Transports ist jetzt ein Verbündeter',
  vacation: 'der Besitzer des Transports ist im Urlaubsmodus',
  weaker: 'die Auspex-Lehre des Besitzers übertrifft jetzt deine',
  level: 'der Admin hat die nötige Auspex-Lehre angehoben',
} as const;

export const INTERCEPT_REPORT_TITLE = 'Abfangen abgebrochen';

/** The report to the owner of an interception that turned home [V]. */
export const abortText = (place: string, reason: string): string =>
  `Dein Abfangen bei ${place} wurde abgebrochen: ${reason}. Deine Flotte kehrt zurück.`;

/** The words of the battle reports of an interception [V]. */
export const INTERCEPT_BATTLE = {
  /** The place of the battle in the report: the orbit above the target. */
  place: 'Orbit',
  attack: (place: string, outcome: string): string =>
    `Abfangen ${place} – ${outcome}`,
  contact: (place: string, names: string): string =>
    `Feindkontakt! Dein Transport bei ${place} wird von ${names} abgefangen`,
} as const;

/** The note of the fleet form for a transport chosen in the scan, and the link that drops the choice [V]. */
export const PREY_NOTE = (place: string): string =>
  `Abfangen: markierter Transport nach ${place}`;
export const PREY_CLEAR = 'Auswahl aufheben';
