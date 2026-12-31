// The views and Lexicanum pages without a switch (owner, 2026-12-01, #579;
// okf/ops/feature-switches.md): the core of the game, always on (263a), and
// the features that wait for their switch from the collection issue (260a).
// Every other view and page names its switch; the test of the switches
// (src/test/feature-switches.test.ts) fails for one that does neither. The
// lists are [V] until the owner confirms them.

/** The core (263a): planets, resources, buildings, research, shipyard, defense; galaxy, attacks, espionage, transports, colonization; sign-in, account and admin. */
export const CORE = {
  views: [
    'overview',
    'resources',
    'buildings',
    'research',
    'shipyard',
    'defense',
    'fleet',
    'galaxy',
    // The reports of attacks, espionage and transports, and the mail.
    'messages',
    // „Optionen“: the account.
    'help',
    'admin',
    // The news of the server version: no switch (owner, 2026-11-28, #465).
    'news',
    // Friends are core: other parts use them (owner, 2026-12-10, #465).
    'friends',
  ],
  pages: [
    'rule-battle',
    'rule-spy',
    'rule-flight',
    'rule-debris',
    'rule-planets',
    'rule-colonies',
    'rule-production',
    'rule-queues',
    'rule-protection',
    'rule-universe',
    'rule-fair',
    'faq-intel',
    'faq-attack',
    'faq-slots',
    'faq-aftermath',
    'faq-colony',
    'faq-mine',
    'faq-resources',
    'faq-defend',
    'guide-start',
    'guide-colony',
    'guide-fleet',
    'guide-defense',
    'guide-next',
    // Moons with the debris are core (owner, 2026-12-10, #465).
    'rule-moons',
    // The Auspex-Phalanx is a building of the moons, without a switch.
    'rule-scan',
    // The points: the noob protection reads them (core); the page stays
    // while the highscore shows nothing (#422).
    'rule-highscore',
    // The fleet recognition is core (owner, 2026-12-10, #465).
    'rule-vision',
  ],
} as const;

/** Features outside the core without a switch yet (260a): the list may only shrink. */
export const AWAITING_SWITCH = {
  views: [],
  pages: [],
} as const;

/**
 * Views and pages switched by a setting that is no on/off switch: the
 * highscore by „Highscore zeigt: nichts“ (`highscoreOffered`; owner,
 * 2026-12-10, #465: the setting stays its switch).
 */
export const BOUND_BY_SETTING = {
  views: ['highscore'],
  pages: [],
} as const;
