import { describe, expect, it } from 'vitest';
import { indexElements, type RawElement, slug } from './ui-index.ts';

const element = (over: Partial<RawElement>): RawElement => ({
  tagName: 'button',
  role: null,
  testId: null,
  id: null,
  name: '',
  title: null,
  describedBy: null,
  disabled: false,
  value: null,
  centerX: 1,
  centerY: 2,
  ...over,
});

describe('slug', () => {
  it('writes accented names as ASCII words', () => {
    expect(slug('Flotte senden!')).toBe('flotte-senden');
    expect(slug('  Ärger über Öl  ')).toBe('arger-uber-ol');
  });
  it('cuts at 40 characters', () => {
    expect(slug('a'.repeat(60))).toHaveLength(40);
  });
});

describe('the index of the page', () => {
  it('takes data-testid first, then the element id, then role and name', () => {
    const [byTestId, byId, byRole] = indexElements([
      element({ testId: 'send', id: 'x', name: 'Senden' }),
      element({ id: 'y', name: 'Senden' }),
      element({ role: 'tab', name: 'Flotte senden' }),
    ]);
    expect(byTestId?.id).toBe('send');
    expect(byId?.id).toBe('#y');
    expect(byRole?.id).toBe('tab:flotte-senden');
  });

  it('numbers a repeated id in page order so that ids are unique', () => {
    const found = indexElements([
      element({ name: 'Bauen' }),
      element({ name: 'Bauen' }),
      element({ name: 'Bauen' }),
    ]).map((entry) => entry.id);
    expect(found).toEqual(['button:bauen', 'button:bauen~2', 'button:bauen~3']);
  });

  it('describes with the title when it says more than the name', () => {
    const [same, more] = indexElements([
      element({ name: 'Bauen', title: 'Bauen' }),
      element({ name: 'B', title: 'Bauen: kostet Metall' }),
    ]);
    expect(same?.description).toBe('');
    expect(more?.description).toBe('Bauen: kostet Metall');
  });

  it('keeps the state: enabled, the value of a field and the place', () => {
    const [entry, plain] = indexElements([
      element({
        tagName: 'input',
        name: 'Menge',
        disabled: true,
        value: '5',
        centerX: 7,
        centerY: 9,
      }),
      element({ name: 'OK' }),
    ]);
    expect(entry).toMatchObject({
      enabled: false,
      value: '5',
      centerX: 7,
      centerY: 9,
      role: 'input',
    });
    expect(plain && 'value' in plain).toBe(false);
  });
});
