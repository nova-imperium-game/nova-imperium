// „Optionen“: Web Push on this device (features/push.ts switches it).
import BrowserPushBox from './BrowserPushBox.svelte';
import { optionBox } from './contract.ts';
import { pushOn } from '../../../core/comfort.ts';
import type { V } from '../common.ts';

export const optionBoxes = [
  optionBox({
    key: 'browserPush',
    order: 110,
    section: 'device',
    component: BrowserPushBox,
    // Gone while push is off in the round (#465).
    data: (shown: V) => ({ pushRound: pushOn(shown.s.round) }),
    shown: (page) => page.pushRound,
  }),
];
