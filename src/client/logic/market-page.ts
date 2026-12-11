// The page „Marktplatz“ (#171, okf/features/marketplace.md) of the view
// state, as the component Market renders it (#118): nothing while the server
// sent no prices, the notice while the planet has no Handelsposten, else the
// form of the market. A round with the market off does not offer the view at
// all (#404; owner, 2026-11-25, 112a: hidden, not shown as closed), so the
// page has no closed notice (#375, O47; owner, 2026-12-10: without prices
// only the heading). The fields of the form are the state of
// logic/market-form.svelte.ts (#332). The words are drafts [V] from the issue; the refusals are those of
// src/core/market-text.ts. The preview is MarketPreview.svelte (#337).
import type { Market } from '../../core/market.ts';
import { tradeNote } from '../../core/market-text.ts';
import type { V } from '../views/common.ts';
import { marketOf } from './market.ts';

/** What the page shows: nothing, a notice, or the form of the market of the shown planet. */
export type MarketPage =
  | { kind: 'none' }
  | { kind: 'notice'; text: string }
  | { kind: 'form'; market: Market };

/** The page of the shown planet: nothing before the prices came, the form while the planet has a Handelsposten, else the reason. */
export function marketPage(v: V): MarketPage {
  const m = marketOf(v.s, v.P);
  if (!m) return { kind: 'none' };
  if (m.level < 1)
    return {
      kind: 'notice',
      text: `${tradeNote('noPost', m, undefined)} Baue ihn unter „Gebäude“.`,
    };
  return { kind: 'form', market: m };
}
