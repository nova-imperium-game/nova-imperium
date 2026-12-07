// The button „Hier starten“ sends galaxy and system as numbers (#400).
import { afterAll, describe, expect, it, vi } from 'vitest';
import { fakeCtx } from './test-ctx.ts';
import { clientFeature } from './start-choice.ts';

const fields: Record<string, string> = {
  '#sc-galaxy': '2',
  '#sc-system': '17',
};
vi.stubGlobal('document', {
  querySelector: (selector: string) => ({ value: fields[selector] }),
});

// The stub is of this file only: the next file of a shared worker sees the real document.
afterAll(() => vi.unstubAllGlobals());

describe('the choice of the start place in the browser', () => {
  it('sends the chosen galaxy and system as numbers', () => {
    const context = fakeCtx();
    void clientFeature.acts(context).chooseStart!();
    expect(vi.mocked(context.act)).toHaveBeenCalledWith('chooseStart', {
      g: 2,
      s: 17,
    });
  });
});
