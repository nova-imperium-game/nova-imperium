// „Optionen“, the data of the box of the main planet (#221).
import { mainPlanetOn } from '../../../core/social.ts';
import { type MainPlanetBox, mainPlanetBox } from '../main-planet.ts';
import type { OptionsState } from './state.ts';

/** The part of the page the box shows. */
export interface MainPlanetPart {
  main: MainPlanetBox;
  /** The box is shown while the round lets the main planet change (#465). */
  mainOffered: boolean;
}

/** The main planet at the view state. */
export const mainPlanetPart = ({ s, now }: OptionsState): MainPlanetPart => ({
  main: mainPlanetBox(s, now),
  mainOffered: mainPlanetOn(s.round),
});
