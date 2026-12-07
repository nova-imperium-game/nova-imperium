// The screen „Neue Runde“ (#400): the look back, the choice and the escaping of the names.
import { describe, expect, it } from 'vitest';
import {
  SCREEN_BUTTON,
  SCREEN_HEADING,
  SCREEN_OVER,
  SCREEN_ZERO,
} from '../../core/start-choice-texts.ts';
import { HOUR_MS } from '../../core/vacation.ts';
import type { GameState } from './types.ts';
import { startChoiceHTML } from './start-choice.ts';

type Choice = NonNullable<GameState['startChoice']>;

const choice = (over: Partial<Choice> = {}): Choice => ({
  distance: 1,
  galaxies: [
    { galaxy: 1, players: 3 },
    { galaxy: 2, players: 1 },
  ],
  lookBack: null,
  ...over,
});

const LOOK = {
  round: 4,
  days: 1,
  best: [
    { name: 'Anna', points: 900 },
    { name: 'Bert', points: 800 },
    { name: 'Cora', points: 700 },
  ],
  yours: {
    rank: 2,
    among: 5,
    points: 800,
    battles: 7,
    resources: 12345,
    planets: 3,
    moons: 1,
    playtime: 5 * HOUR_MS,
  },
};

describe('the screen „Neue Runde“', () => {
  it('has the heading and the texts the owner confirmed, and the button', () => {
    const html = startChoiceHTML(choice({ lookBack: LOOK }), 10);
    expect(html).toContain(`<h2>${SCREEN_HEADING}</h2>`);
    expect(html).toContain(SCREEN_OVER);
    expect(html).toContain(SCREEN_ZERO);
    expect(html).toContain(
      `<button data-act="chooseStart">${SCREEN_BUTTON}</button>`,
    );
    expect(html).toContain('data-act="logout"');
  });

  it('offers every galaxy with its number of players and a system field up to the size of the universe', () => {
    const html = startChoiceHTML(choice(), 42);
    expect(html).toContain('<option value="1">Galaxie 1 (3 Spieler)</option>');
    expect(html).toContain('<option value="2">Galaxie 2 (1 Spieler)</option>');
    expect(html).toMatch(
      /<input id="sc-system" type="number" min="1" max="42"/,
    );
  });

  it('says what the minimum distance is, in words for 0, 1 and more', () => {
    expect(startChoiceHTML(choice({ distance: 0 }), 5)).not.toContain(
      'Abstand',
    );
    expect(startChoiceHTML(choice({ distance: 1 }), 5)).toContain(
      'mindestens 1 System.',
    );
    expect(startChoiceHTML(choice({ distance: 3 }), 5)).toContain(
      'mindestens 3 Systemen.',
    );
  });

  it('shows no look back in the first round and no sentence about a round that is over', () => {
    const html = startChoiceHTML(choice(), 5);
    expect(html).not.toContain('Rückblick');
    expect(html).not.toContain(SCREEN_OVER);
    expect(html).toContain(SCREEN_ZERO);
  });

  it('shows the own numbers and the best three of the last round', () => {
    const html = startChoiceHTML(choice({ lookBack: LOOK }), 5);
    expect(html).toContain('Rückblick auf Runde 4');
    expect(html).toContain('Die Runde dauerte 1 Tag.');
    expect(html).toContain('Platz 2 von 5');
    expect(html).toContain('<td>Kämpfe</td><td class="n">7</td>');
    expect(html).toContain('3 / 1');
    expect(html).toContain('5h');
    expect(html).toContain('<li>Anna: 900</li>');
    expect(html).toContain('<li>Cora: 700</li>');
  });

  it('says days in the plural and leaves the play time out when it is unknown', () => {
    const html = startChoiceHTML(
      choice({
        lookBack: {
          ...LOOK,
          days: 12,
          yours: { ...LOOK.yours, playtime: null },
        },
      }),
      5,
    );
    expect(html).toContain('Die Runde dauerte 12 Tage.');
    expect(html).not.toContain('Spielzeit');
  });

  it('shows only the best three to a player who did not take part', () => {
    const html = startChoiceHTML(
      choice({ lookBack: { ...LOOK, yours: null } }),
      5,
    );
    expect(html).not.toContain('Dein Ergebnis');
    expect(html).toContain('Die Besten');
  });

  it('escapes the names of the best', () => {
    const html = startChoiceHTML(
      choice({
        lookBack: {
          ...LOOK,
          best: [{ name: '<img src=x onerror=alert(1)>', points: 1 }],
        },
      }),
      5,
    );
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img');
  });

  it('joins the rows without a separator and leaves out what is missing', () => {
    const full = startChoiceHTML(choice({ lookBack: LOOK }), 5);
    expect(full).toContain('</li><li>');
    expect(full).toContain('</tr><tr>');
    expect(full).toContain('</option><option');
    expect(full).toContain('<td class="n"></td>');
    expect(full).not.toContain('Stryker');
    const bare = startChoiceHTML(
      choice({ lookBack: { ...LOOK, yours: null } }),
      5,
    );
    expect(bare).not.toContain('<table>');
    expect(bare).toContain('</h3><p>');
    const noTime = startChoiceHTML(
      choice({
        lookBack: { ...LOOK, yours: { ...LOOK.yours, playtime: null } },
      }),
      5,
    );
    expect(noTime.match(/<tr>/g)).toHaveLength(5);
    const none = startChoiceHTML(choice(), 5);
    expect(none).toContain('<div class="bd">\n<p>');
    expect(none).not.toContain('<h3>');
  });
});
