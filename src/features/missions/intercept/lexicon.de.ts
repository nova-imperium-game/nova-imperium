// What the article of the mission „Abfangen“ adds in the Lexicanum (#444):
// what it needs, where it waits and what the battle does, from its rules
// (rules.ts) and its arrival (arrive.server.ts) ([V],
// okf/features/lexicanum-texts.md).
import type { EntryLexicon } from '../../../core/lexicon/types.ts';

export const lexicon: EntryLexicon = {
  keywords: ['abfangen', 'Transport', 'überfallen', 'Phalanx'],
  seeAlso: ['phalanx', 'spy'],
  texts: [
    {
      text: 'Am Ziel wartet die Flotte auf den Transport, den dein Phalanx-Scan als Transport markiert hat. Sie muss vor ihm ankommen und bleibt bis zu seiner Ankunft. Ändert der Besitzer den Kurs oder gibt es den Flug nicht mehr, kehrt sie sofort um. Der Treibstoff für die Wartezeit ist dann verbraucht.',
    },
  ],
};
