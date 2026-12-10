// The German words of the switches of the social and economy features (#465,
// src/core/social.ts); a draft [V].

/** The heading of the switches in the admin panel (#357). */
export const HEADING = 'Soziales und Wirtschaft';

/** The label of the switch of the private messages. */
export const PM_LABEL = 'Private Nachrichten';

/** Its explanation in the admin panel. */
export const PM_EXPLAIN =
  'Schaltet die privaten Nachrichten ein oder aus. Aus: Posteingang, Gesendet und das Schreiben sind gesperrt und verborgen; gespeicherte Nachrichten, Sperren und Einstellungen bleiben erhalten.';

/** The refusal of the private messages while they are off. */
export const PM_OFF = 'Private Nachrichten sind in dieser Runde ausgeschaltet.';

/** The label of the switch of the vacation mode. */
export const VACATION_LABEL = 'Urlaubsmodus';

/** Its explanation in the admin panel. */
export const VACATION_EXPLAIN =
  'Schaltet den Urlaubsmodus ein oder aus. Aus: Niemand kann ihn beginnen, und ein laufender Urlaub endet sofort.';

/** The refusal of the vacation mode while it is off. */
export const VACATION_OFF =
  'Der Urlaubsmodus ist in dieser Runde ausgeschaltet.';

/** The label of the switch of the choice of the main planet. */
export const MAIN_LABEL = 'Hauptplanet wechseln';

/** Its explanation in the admin panel. */
export const MAIN_EXPLAIN =
  'Erlaubt, einen anderen Planeten zum Hauptplaneten zu machen. Aus: Der Wechsel ist gesperrt; der gewählte Hauptplanet bleibt.';

/** The refusal of the choice while it is off. */
export const MAIN_OFF =
  'Der Hauptplanet kann in dieser Runde nicht gewechselt werden.';

/** The label of the switch of giving up a colony. */
export const ABANDON_LABEL = 'Kolonie aufgeben';

/** Its explanation in the admin panel. */
export const ABANDON_EXPLAIN =
  'Erlaubt, eine Kolonie aufzugeben. Aus: Aufgeben ist gesperrt, und gesperrte Positionen sind wieder frei.';

/** The refusal of giving up while it is off. */
export const ABANDON_OFF =
  'Kolonien können in dieser Runde nicht aufgegeben werden.';

/** The label of the switch of the demolition. */
export const DEMOLITION_LABEL = 'Abriss';

/** Its explanation in the admin panel. */
export const DEMOLITION_EXPLAIN =
  'Erlaubt, Gebäude abzureißen. Aus: Abriss ist gesperrt, und ein laufender Abriss wird abgebrochen; seine Kosten kommen vollständig zurück.';

/** The refusal of the demolition while it is off. */
export const DEMOLITION_OFF = 'Abriss ist in dieser Runde ausgeschaltet.';

/** The notice to a player whose vacation ended because the admin switched it off [V]. */
export const VACATION_OFF_NOTICE = {
  title: 'Urlaubsmodus beendet',
  text: 'Der Urlaubsmodus ist in dieser Runde ausgeschaltet worden. Dein Urlaub ist beendet.',
} as const;
