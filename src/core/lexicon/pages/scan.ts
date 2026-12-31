// The rule page „Phalanx-Scan“ (#288, #53; a page of its own, owner,
// 2026-12-31): what a scan of the Auspex-Phalanx costs, what it shows and how
// far it reaches; the formula of the range is in the article of the phalanx.
// The numbers come from `src/core/phalanx.ts`; the words are a
// draft of Claude for the owner to check ([V]). The phalanx is part of the
// moons and so of the core: the page does not depend on the Warp-Tor.
import { phalanxRange, SCAN_PRICE } from '../../phalanx.ts';
import { costText, say, section, table } from '../say.ts';
import type { PageDef, PageSection } from '../types.ts';

const LEVELS = [1, 2, 3, 5, 8, 10];

const costSection = (): PageSection =>
  section(
    'cost',
    'Kosten',
    table(
      'Kosten eines Scans',
      ['Stufe', 'Kosten'],
      [['jede', { text: costText(SCAN_PRICE), cost: SCAN_PRICE }]],
    ),
    say(
      'Bezahlt wird vom Vorrat des Mondes, das Promethium muss also dort liegen. Der Scan kostet auch dann, wenn gerade nichts fliegt. Ein abgelehnter Scan kostet nichts.',
    ),
  );

const showsSection = (): PageSection =>
  section(
    'shows',
    'Was der Scan zeigt',
    say(
      'Die [[phalanx|Auspex-Phalanx]] steht nur auf einem Mond. Von dort scannst du auf der Sternenkarte einen fremden Planeten in Reichweite: Sie zeigt alle Flüge von und zu diesem Planeten, von jedem Spieler, nach Ankunft geordnet, mit Schiffen, Herkunft, Ziel und Ankunft, aber ohne Ladung, Besitzer, Auftrag und Treibstoff. Eine Flotte, die dort Wache hält, zeigt sich als haltend, mit dem Ende ihrer Haltezeit. Flüge des Mondes dieses Planeten gehören nicht dazu. Der gescannte Spieler bekommt keinen Bericht und erfährt nichts davon.',
    ),
  );

const rangeSection = (): PageSection =>
  section(
    'range',
    'Reichweite',
    say(
      'Die Reichweite wächst im Quadrat der Stufe. Sie zählt in Systemen, nur in der Galaxie des Mondes und ohne Umlauf um ihr Ende. Nicht scannen lassen sich Monde, eigene Planeten und freie Positionen.',
    ),
    table(
      'Reichweite der Auspex-Phalanx',
      ['Stufe', 'Reichweite in Systemen'],
      LEVELS.map((level) => [level, phalanxRange(level)]),
    ),
  );

const page: PageDef = {
  id: 'rule-scan',
  kind: 'rule',
  title: 'Phalanx-Scan',
  line: 'Was ein Scan der Auspex-Phalanx kostet, was er zeigt und wie weit er reicht.',
  keywords: ['scannen', 'Kosten', 'Radar', 'beobachten'],
  seeAlso: ['phalanx', 'moonbase', 'rule-moons', 'rule-spy'],
  sections: () => [costSection(), showsSection(), rangeSection()],
};

// Its place on the start page of the Lexicanum (#426), after „Monde“.
export const lexiconPage = { order: 55, page };
