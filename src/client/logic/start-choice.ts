// The screen „Neue Runde“ of a player who has no planet yet (#400,
// okf/features/start-choice.md): the look back at the last round and the
// choice of galaxy and system. The server sends this player nothing of the
// game (src/server/game/state.ts), only `startChoice`; the rules of the
// choice are the server's (src/core/start-choice.ts), the browser offers the
// two fields and the button.
import {
  FIELD_GALAXY,
  FIELD_SYSTEM,
  GALAXY_OPTION,
  LOGOUT,
  LOOK_ARCHIVE,
  LOOK_BATTLES,
  LOOK_HEADING,
  LOOK_LENGTH,
  LOOK_PLACES,
  LOOK_PLAYTIME,
  LOOK_POINTS,
  LOOK_RANK,
  LOOK_RESOURCES,
  LOOK_TOP,
  LOOK_YOU,
  SCREEN_BUTTON,
  SCREEN_HEADING,
  SCREEN_OVER,
  SCREEN_ZERO,
  SYSTEM_HINT,
} from '../../core/start-choice-texts.ts';
import type { LookBack } from '../../core/state/start-choice.ts';
import { dur, esc, fmt } from './format.ts';
import type { GameState } from './types.ts';

const tableRow = (label: string, value: string): string =>
  `<tr><td>${label}</td><td class="n">${value}</td></tr>`;

/** The own numbers of the last round; every value is a number or a duration. */
function ownTable(yours: NonNullable<LookBack['yours']>): string {
  const rows = [
    tableRow(LOOK_RANK(yours.rank, yours.among), ''),
    tableRow(LOOK_POINTS, fmt(yours.points)),
    tableRow(LOOK_BATTLES, fmt(yours.battles)),
    tableRow(LOOK_RESOURCES, fmt(yours.resources)),
    tableRow(LOOK_PLACES, `${fmt(yours.planets)} / ${fmt(yours.moons)}`),
    ...(yours.playtime === null
      ? []
      : [tableRow(LOOK_PLAYTIME, dur(yours.playtime))]),
  ];
  return `<h4>${LOOK_YOU}</h4><table>${rows.join('')}</table>`;
}

/** The look back at the last round: its length, the own numbers and the best three; the names go through esc(). */
function lookBackHTML(look: LookBack): string {
  const bestList = look.best
    .map((entry) => `<li>${esc(entry.name)}: ${fmt(entry.points)}</li>`)
    .join('');
  return `<h3>${LOOK_HEADING(look.round)}</h3><p>${LOOK_LENGTH(look.days)}</p>
${look.yours ? ownTable(look.yours) : ''}
<h4>${LOOK_TOP}</h4><ol>${bestList}</ol><p>${LOOK_ARCHIVE}</p>`;
}

/** The two fields and the button: the galaxy with the number of players in it, and the system. */
function chooseForm(
  choice: NonNullable<GameState['startChoice']>,
  systems: number,
): string {
  const galaxies = choice.galaxies
    .map(
      (entry) =>
        `<option value="${entry.galaxy}">${GALAXY_OPTION(entry.galaxy, entry.players)}</option>`,
    )
    .join('');
  return `<p><label>${FIELD_GALAXY} <select id="sc-galaxy">${galaxies}</select></label>
<label>${FIELD_SYSTEM} <input id="sc-system" type="number" min="1" max="${systems}" value="1" inputmode="numeric"></label></p>
<p>${SYSTEM_HINT(choice.distance)}</p>
<p><button data-act="chooseStart">${SCREEN_BUTTON}</button> <button type="button" data-act="logout">${LOGOUT}</button></p>`;
}

/** The whole screen. */
export function startChoiceHTML(
  choice: NonNullable<GameState['startChoice']>,
  systems: number,
): string {
  const look = choice.lookBack;
  return `<h2>${SCREEN_HEADING}</h2>
<div class="box"><div class="bd">${look ? `<p>${SCREEN_OVER}</p>${lookBackHTML(look)}` : ''}
<p>${SCREEN_ZERO}</p>${chooseForm(choice, systems)}</div></div>`;
}
