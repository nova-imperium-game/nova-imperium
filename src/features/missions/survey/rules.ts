// Vermessung (#190): only Spähschädel and no cargo, to a free position, with
// at least level 1 of „Auspex-Kartographie“; they come home without a report
// of their own unless recalled, like an Auspex-Erkundung.
import { surveySwitch } from '../../../core/fleet-switches.ts';
import { SURVEY_OFF } from '../../../core/fleet-switches-texts.ts';
import type {
  SendError,
  SendFleet,
  TargetKind,
} from '../../../core/missions.ts';

export const order = 90;
export const target: TargetKind = 'free';
export const cargo = false;
export const returns = true;
export const silent = true;
export const alertsGuild = false;
export const holds = false;
/** Without ships the launch names the probes, as the Sternenkarte does (F19, #214). */
export const withoutShips = 'noProbes';
/** Without level 1 of the research the mission is not available (D2); then only Spähschädel fly. */
export const canSend = (fleet: SendFleet): SendError | undefined => {
  if (!fleet.research?.carto) return 'surveyLocked';
  return Object.keys(fleet.ships).some((k) => k !== 'probe')
    ? 'surveyProbesOnly'
    : undefined;
};

/** Offered while its switch of the round is on (#465). */
const missionSwitch = {
  name: surveySwitch.setting.name,
  off: SURVEY_OFF,
  isOn: surveySwitch.isOn,
} as const;
export { missionSwitch as switch };
