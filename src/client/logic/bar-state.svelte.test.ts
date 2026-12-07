// The props of the resource bar (#488, D2): one reactive object that the
// mounted bar keeps reading; a new bar replaces its snapshot.
import { describe, expect, it } from 'vitest';
import { planet } from '../../test/fixtures.ts';
import { barProps } from './bar-state.svelte.ts';
import type { ResourceBar } from './resource-bar.ts';

const barOf = (value: string): ResourceBar => ({
  planet: planet(),
  cells: [],
  energy: { value, short: false },
});

describe('barProps', () => {
  it('starts with the bar it is given', () => {
    expect(barProps(barOf('1/2')).snapshot.energy.value).toBe('1/2');
  });

  it('takes a next snapshot in place, on the same object', () => {
    const props = barProps(barOf('1/2'));
    const same = props;
    props.snapshot = barOf('3/4');
    expect(same.snapshot.energy.value).toBe('3/4');
  });
});
