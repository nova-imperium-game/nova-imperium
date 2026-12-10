// The list of conspicuous players of the tab „Automatisierung“ (#468, stage
// 1): the intro, a player with the signals that put them on it, or the note
// that nobody is on it.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { BOT_LIST_TEXT } from '../../core/bot-list-texts.ts';
import { stripComments } from '../../test/markup.ts';
import type { BotListLine } from '../logic/admin.ts';
import AdminBotList from './AdminBotList.svelte';

const html = (list: BotListLine[]) =>
  stripComments(render(AdminBotList, { props: { list } }).body);

describe('the list of conspicuous players (#468)', () => {
  it('shows each player with a line per signal', () => {
    const page = html([
      {
        player: 'u_Lea',
        heading: 'Lea: seit gestern',
        lines: ['3 Treffer der Aktionsgrenze (ab 3)', 'Aktiv in 22 von 24'],
      },
    ]);
    expect(page).toContain(`<p class="dim">${BOT_LIST_TEXT.intro}</p>`);
    expect(page).toContain(
      '<ul data-admin="bot-list"><li>Lea: seit gestern <ul><li>3 Treffer der Aktionsgrenze (ab 3)</li><li>Aktiv in 22 von 24</li></ul></li></ul>',
    );
    expect(page).not.toContain(BOT_LIST_TEXT.empty);
  });

  it('says so when nobody is on it', () => {
    const page = html([]);
    expect(page).toContain(
      `<p data-admin="bot-list-empty">${BOT_LIST_TEXT.empty}</p>`,
    );
    expect(page).not.toContain('data-admin="bot-list"');
  });
});
