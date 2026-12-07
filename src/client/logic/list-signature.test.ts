// The signature of a catalog list (#488, D2): it moves exactly when a cost
// turns affordable or the largest order changes, not with the clock.
import { describe, expect, it } from 'vitest';
import { BUILD, SHIPS } from '../../core/catalog.ts';
import { lvlCost } from '../../core/economy.ts';
import { shownView } from '../../test/shown-view.ts';
import { listSignature } from './list-signature.ts';

const stock = (metal: number, crystal: number, deuterium: number) => ({
  stock: { m: metal, c: crystal, d: deuterium },
});

describe('listSignature', () => {
  it('stays while the resources grow but no cost turns affordable', () => {
    const before = listSignature(shownView(stock(1, 1, 1)), 'building');
    const after = listSignature(shownView(stock(1.5, 1.9, 1.1)), 'building');
    expect(after).toBe(before);
    expect(listSignature(shownView(stock(1, 1, 1)), 'ship')).toBe(
      listSignature(shownView(stock(1.2, 1, 1)), 'ship'),
    );
  });

  it('moves when a building becomes affordable', () => {
    const cost = lvlCost(BUILD.metal!, 1);
    const poor = listSignature(
      shownView(stock(cost[0]! - 1, 1e6, 1e6)),
      'building',
    );
    const rich = listSignature(
      shownView(stock(cost[0]!, 1e6, 1e6)),
      'building',
    );
    expect(rich).not.toBe(poor);
  });

  it('uses the research levels for research', () => {
    const none = listSignature(shownView(stock(0, 0, 0)), 'research');
    const rich = listSignature(shownView(stock(1e9, 1e9, 1e9)), 'research');
    expect(rich).not.toBe(none);
    const level = listSignature(
      shownView({ ...stock(1e9, 1e9, 1e9), research: { energy: 30 } }),
      'research',
    );
    expect(level).not.toBe(rich);
  });

  it('moves when the largest order of a unit grows', () => {
    const cost = SHIPS[Object.keys(SHIPS)[0]!]!.cost;
    const times = (factor: number) =>
      shownView({
        ...stock(
          (cost[0] ?? 0) * factor,
          (cost[1] ?? 0) * factor,
          (cost[2] ?? 0) * factor,
        ),
        buildings: { yard: 10 },
      });
    expect(listSignature(times(2), 'ship')).not.toBe(
      listSignature(times(1), 'ship'),
    );
    expect(listSignature(times(2), 'defense')).toBeTypeOf('string');
  });

  it('counts a cost exactly at the stock as affordable', () => {
    const cost = lvlCost(BUILD.metal!, 1);
    const exact = shownView(stock(cost[0]!, cost[1]!, cost[2]!));
    const short = shownView(stock(cost[0]! - 0.5, cost[1]!, cost[2]!));
    expect(listSignature(exact, 'building')).not.toBe(
      listSignature(short, 'building'),
    );
  });

  it('reads the levels of the buildings for buildings and of the research for research', () => {
    const rich = stock(1e3, 1e3, 1e3);
    const poorLevel = listSignature(shownView(rich), 'building');
    const highBuilding = shownView({ ...rich, buildings: { metal: 40 } });
    expect(listSignature(highBuilding, 'building')).not.toBe(poorLevel);
    expect(listSignature(highBuilding, 'research')).toBe(
      listSignature(shownView(rich), 'research'),
    );
  });

  it('tells the four lists apart', () => {
    const view = shownView(stock(1e3, 1e3, 1e3));
    const kinds = ['building', 'research', 'ship', 'defense'] as const;
    expect(new Set(kinds.map((kind) => listSignature(view, kind))).size).toBe(
      4,
    );
  });
});
