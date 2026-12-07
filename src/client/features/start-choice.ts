// The browser side of the start place choice (#400): the button „Hier
// starten“ of the screen „Neue Runde“ sends galaxy and system; the server
// draws the position and refuses a taken or too close system with a message.
import type { ClientFeature } from './contract.ts';

const value = (selector: string): number =>
  Number(document.querySelector<HTMLInputElement>(selector)?.value);

/** The data-act handler of the screen „Neue Runde“. */
export const clientFeature = {
  acts: (context) => ({
    chooseStart: () =>
      context.act('chooseStart', {
        g: value('#sc-galaxy'),
        s: value('#sc-system'),
      }),
  }),
} satisfies ClientFeature;
