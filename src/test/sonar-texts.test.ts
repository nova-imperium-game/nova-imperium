// The words that no other test compares letter by letter: the refusal while
// the Auspex-Sondenschiff is off in the round, the label of the time zone of
// the night protection and the titles of the reports of a ship (#747, #519).
import { describe, expect, it } from 'vitest';
import { ZONE_LABEL } from '../core/night-protection-texts.ts';
import { SONAR_OFF_REFUSAL, sonarTitle } from '../core/sonar-texts.ts';

describe('the words of the Auspex-Sondenschiff and of the night protection', () => {
  it('names the refusal while the ship is off in the round', () => {
    expect(SONAR_OFF_REFUSAL).toBe(
      'Das Auspex-Sondenschiff ist in dieser Runde abgeschaltet.',
    );
  });

  it('titles the report of a ship that was taken or that stands at a place', () => {
    expect(sonarTitle('taken', '[1:8:9]')).toBe(
      'Auspex-Sondenschiff stationieren [1:8:9] gescheitert',
    );
    expect(sonarTitle('stands', '[1:8:9]')).toBe(
      'Auspex-Sondenschiff steht [1:8:9]',
    );
  });

  it('labels the time zone under a night-protection setting', () => {
    expect(ZONE_LABEL).toBe('Zeitzone: ');
  });
});
