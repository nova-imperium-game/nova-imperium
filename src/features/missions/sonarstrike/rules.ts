// Sondenschiff angreifen (#782, okf/features/auspex-probe-ship.md; owner,
// 2026-12-04 and 2026-12-06): a fleet flies to the position where an
// Auspex-Sondenschiff stands and fights the ship alone, without loot and
// without a Trümmerfeld. It is offered while the Sondenschiff is on in the
// round, like the ship itself.
import { SONAR_OFF_REFUSAL } from '../../../core/sonar-texts.ts';
import type { SendError, TargetKind } from '../../../core/missions.ts';
import { sonarOpen, sonarSwitch } from '../../../core/sonar.ts';

export const order = 130;
export const target: TargetKind = 'ship';
export const cargo = false;
export const returns = true;
export const silent = false;
export const alertsGuild = false;
export const holds = false;
/** No check of its own beyond the target kind. */
export const canSend = (): SendError | undefined => undefined;

const missionSwitch = {
  name: sonarSwitch.setting.name,
  off: SONAR_OFF_REFUSAL,
  isOn: sonarOpen,
} as const;
export { missionSwitch as switch };
