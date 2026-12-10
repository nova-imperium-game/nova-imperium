// The German texts of the list „auffällige Spieler“ (#468, stage 1), apart
// from the rules (pattern 2, okf/architecture/patterns/): the labels and
// explanations of the thresholds, the line of each signal and the words of
// the list in the tab „Automatisierung“. All wordings are proposals [V]
// (okf/features/bot-check.md).

/** The label and the explanation of each threshold, by the key of its setting. */
export const LIST_SETTING_TEXTS = {
  botListMinActions: {
    label: 'Liste: Mindestzahl Aktionen',
    explain:
      'Der Anteil ohne aktive Spielzeit und der regelmäßige Rhythmus zählen erst ab so vielen Aktionen in den letzten 24 Stunden.',
  },
  botListOutsideShare: {
    label: 'Liste: Anteil ohne aktive Spielzeit (%)',
    explain:
      'Ein Spieler kommt auf die Liste, wenn mindestens dieser Anteil seiner Aktionen der letzten 24 Stunden außerhalb aktiver Spielzeit lag.',
  },
  botListLimitHits: {
    label: 'Liste: Treffer der Aktionsgrenze',
    explain:
      'Ein Spieler kommt auf die Liste, wenn er in den letzten 24 Stunden mindestens so oft die Aktionsgrenze getroffen hat (vermerkt höchstens einmal je Stunde).',
  },
  botListSpread: {
    label: 'Liste: Breite der mittleren Hälfte der Abstände (s)',
    explain:
      'Ein Spieler kommt auf die Liste, wenn die mittlere Hälfte der Abstände zwischen seinen Aktionen der letzten 24 Stunden höchstens so viele Sekunden breit ist (ein sehr regelmäßiger Rhythmus).',
  },
  botListHours: {
    label: 'Liste: aktive Stunden von 24',
    explain:
      'Ein Spieler kommt auf die Liste, wenn er in mindestens so vielen der letzten 24 Stunden eine Aktion hatte (kaum eine Pause am Tag).',
  },
} as const;

/** Seconds to a tenth, with the German comma, as the hints of #181 show them. */
const secs = (value: number | null): string =>
  `${(value ?? 0).toFixed(1).replace('.', ',')} s`;

/** The line of each signal: the value of the player and the threshold. */
export const SIGNAL_LINES = {
  outside: (share: number, threshold: number): string =>
    `${share} % der Aktionen ohne aktive Spielzeit (ab ${threshold} %)`,
  limit: (hits: number, threshold: number): string =>
    `${hits} Treffer der Aktionsgrenze (ab ${threshold})`,
  rhythm: (lower: number | null, upper: number | null, threshold: number) =>
    `Sehr regelmäßiger Rhythmus: mittlere Hälfte der Abstände ${secs(lower)} bis ${secs(upper)} (höchstens ${threshold} s breit)`,
  clock: (hours: number, window: number, threshold: number): string =>
    `Aktiv in ${hours} von ${window} Stunden (ab ${threshold})`,
} as const;

/** The words of the list in the tab „Automatisierung“. */
export const BOT_LIST_TEXT = {
  heading: 'Auffällige Spieler',
  intro:
    'Jede Stunde neu berechnet aus den letzten 24 Stunden. Wer neu auf die Liste kommt, wird auf „Prüfen“ gesetzt, ohne Bremse und ohne Nachricht an den Spieler. Die Schwellen stehen unten unter „Automatisierung“.',
  empty: 'Zurzeit ist niemand auffällig.',
} as const;

/** The heading of a player on the list. */
export const listedHeading = (
  name: string,
  since: string,
  stage: string,
): string => `${name}: auf der Liste seit ${since}; Stufe „${stage}“`;
