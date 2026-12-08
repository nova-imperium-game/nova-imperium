// The German texts of „Transporte abfangen“ (#444, okf/features/interception.md).
// All [V] until the owner confirms them.
export const HEADING = 'Transporte abfangen';
export const SWITCH_LABEL = 'Transporte abfangen';
export const SWITCH_EXPLAIN =
  'Aus: Der Phalanx-Scan markiert keinen Flug als Transport, der Auftrag „Abfangen“ wird nicht angeboten, ein Start wird abgelehnt, und alle laufenden Abfangflüge kehren sofort um, mit einem Bericht an ihre Besitzer. An: Ein Scan markiert Transporte, die abgefangen werden können.';
export const LEVEL_LABEL = 'Abfangen ab Auspex-Lehre';
export const LEVEL_EXPLAIN =
  'Ab welcher Auspex-Lehre des scannenden Spielers ein Phalanx-Scan einen Transport markiert. Die Lehre des Scannenden muss außerdem mindestens so hoch sein wie die des Besitzers des Flugs. Gilt für Scans ab jetzt.';
export const levelRefusal = (least: number, most: number): string =>
  `Bitte für „${LEVEL_LABEL}“ eine ganze Zahl von ${least} bis ${most} angeben.`;
