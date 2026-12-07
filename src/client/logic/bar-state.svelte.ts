// The props of the resource bar as one reactive object (#488, D2): the bar is
// mounted once and every second only the texts that changed are written into
// its nodes, no mount and no new nodes. The mounted component keeps reading
// the same object; a new bar replaces its `snapshot`.
import type { ResourceBar } from './resource-bar.ts';

/** The props the component reads: the bar to show. */
export interface BarProps {
  snapshot: ResourceBar;
}

/** A reactive props object that starts with `current`. */
export const barProps = (current: ResourceBar): BarProps => {
  const props = $state({ snapshot: current });
  return props;
};
