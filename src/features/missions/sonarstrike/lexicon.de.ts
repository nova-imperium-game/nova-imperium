// What the article of the mission „Sondenschiff angreifen“ adds in the
// Lexicanum (#782): who fights whom and what is left of the battle, from its
// arrival (arrive.server.ts) ([V], okf/features/lexicanum-texts.md).
import type { EntryLexicon } from '../../../core/lexicon/types.ts';

export const lexicon: EntryLexicon = {
  keywords: ['angreifen', 'abschießen', 'Position'],
  seeAlso: ['sonarship', 'sonar'],
  texts: [
    {
      text: 'Am Ziel kämpft die Flotte nur gegen das [[sonarship]], das dort steht, und gegen die [[probe]], die es noch an Bord hat. Es gibt keine Beute und kein Trümmerfeld. Fällt das Schiff, ist es mit seinen Spähschädeln verloren; übersteht es den Kampf, bleibt es stehen. Beide Seiten bekommen einen Kampfbericht. Ist das Schiff beim Eintreffen nicht mehr da, kehrt die Flotte um.',
    },
  ],
};
