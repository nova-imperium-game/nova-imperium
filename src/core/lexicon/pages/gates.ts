// The rule page „Warp-Tor“ (#288, #53, #230): the jump through the Warp-Tor
// with its cooldown. The numbers come from `src/core/jump-gate.ts`; the words
// are a draft of Claude for the owner to check ([V], #288). The scan of the
// Auspex-Phalanx has its own page (scan.ts).
import { gateCooldown, gateCooldownMs } from '../../jump-gate.ts';
import { gateFormula } from '../parts.ts';
import { duration, formulas, say, section, table } from '../say.ts';
import type { LexState, PageDef, PageSection } from '../types.ts';

const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 20];

const jumpSection = (): PageSection =>
  section(
    'jump',
    'Der Sprung',
    say(
      'Das [[jumpgate|Warp-Tor]] steht nur auf einem Mond. Ein Sprung geht vom Tor des Mondes, auf dem du gerade bist, zu einem anderen eigenen Mond, auf dem ein Warp-Tor bereit ist. Er verlegt Schiffe sofort und ohne Treibstoff; Rohstoffe bleiben zurück. Es springen nur Schiffe, die fliegen können, also keine Sonnenreliquiare, und du wählst sie aus, höchstens so viele, wie auf dem Mond stehen. Flotten anderer Spieler, die dort Wache halten, bleiben und verteidigen weiter ([[rule-allies]]).',
    ),
    say(
      'Geprüft wird in dieser Reihenfolge: zuerst das Starttor (ein Mond, ein Tor darauf, nicht in Abkühlung), dann das Ziel (ein anderer eigener Mond mit einem Tor, das nicht in Abkühlung ist), dann die Schiffe (mindestens eines, alle fliegend).',
    ),
  );

const cooldownSection = (s: LexState): PageSection =>
  section(
    'cooldown',
    'Wartezeit nach dem Sprung',
    say(
      'Nach einem Sprung kühlen beide Tore ab, das Starttor und das Zieltor, und zwar so lange, wie die Stufe des Starttors es verlangt; die Stufe des Zieltors ändert nichts daran. Die Zeit sinkt mit der Stufe, aber nicht gleichmäßig, und ab einer Stufe nicht mehr. Die Minuten der Tabelle teilt das Universum durch sein Tempo; ein schnelleres kühlt die Tore also schneller ab. Solange ein Tor abkühlt, kann es weder starten noch Ziel eines Sprungs sein.',
    ),
    formulas(gateFormula()),
    table(
      'Wartezeit nach der Stufe des Starttors',
      ['Stufe', 'Minuten', 'Zeit in diesem Universum'],
      LEVELS.map((l) => [l, gateCooldown(l), duration(gateCooldownMs(l, s.u))]),
    ),
  );

const page: PageDef = {
  id: 'rule-gates',
  kind: 'rule',
  // Hidden while its switch is off in the round (#465).
  switch: 'jumpGateOn',
  title: 'Sprung durch das Warp-Tor',
  line: 'Wie Schiffe zwischen eigenen Monden springen und wie lange die Tore danach abkühlen.',
  keywords: ['Warp', 'springen', 'Wartezeit'],
  seeAlso: ['jumpgate', 'moonbase', 'rule-moons', 'rule-allies'],
  sections: (s) => [jumpSection(), cooldownSection(s)],
};

// Its place on the start page of the Lexicanum (#426).
export const lexiconPage = { order: 60, page };
