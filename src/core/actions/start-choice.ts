// The input of the action of the start place choice (#400); see ../actions.ts.
import { input } from '../action-input.ts';

export const actionInputs = {
  chooseStart: input<{ g: number; s: number }>({
    kind: 'change',
    journal: { g: 'keep', s: 'keep' },
  }),
};
