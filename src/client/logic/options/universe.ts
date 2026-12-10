// „Optionen“, the data of the link to the rules of this universe in the
// Lexicanum, which replaced the box „Regeln dieses Universums“ (#288, B4).
import { articleHref } from '../address.ts';
import { lexicanumOn } from '../../../core/comfort.ts';
import type { V } from '../../views/common.ts';

/** The article of the Lexicanum it links. */
const UNIVERSE_ARTICLE = 'rule-universe';

/** The part of the page the line shows. */
export interface UniversePart {
  universe: { article: string; href: string; shown: boolean };
}

/** The article and its address; shown while the Lexicanum is on (#465). */
export const universePart = (shown: V): UniversePart => ({
  universe: {
    article: UNIVERSE_ARTICLE,
    href: articleHref(UNIVERSE_ARTICLE),
    shown: lexicanumOn(shown.s.round),
  },
});
