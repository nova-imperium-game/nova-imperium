// The index of the page for an AI agent (dev only, #891): every element a
// player can use gets one stable id and a German description. The pure part
// of the dev bridge; src/client/dev/bridge.ts reads the page into `RawElement`s.

/** What the bridge reads of one element before it is named. */
export interface RawElement {
  tagName: string;
  role: string | null;
  testId: string | null;
  id: string | null;
  /** The accessible name: aria-label, then the visible text, then the placeholder. */
  name: string;
  title: string | null;
  describedBy: string | null;
  disabled: boolean;
  value: string | null;
  centerX: number;
  centerY: number;
}

/** One entry of the index as the agent sees it. */
export interface UiEntry {
  id: string;
  role: string;
  name: string;
  description: string;
  enabled: boolean;
  value?: string;
  centerX: number;
  centerY: number;
}

/** Lower-case ASCII words joined by hyphens, at most 40 characters; accents are dropped. */
export function slug(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '')
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== '')
    .join('-')
    .slice(0, 40);
}

/** The base id: data-testid, else the element id, else role and name. */
function baseOf(element: RawElement): string {
  if (element.testId) return element.testId;
  if (element.id) return `#${element.id}`;
  return `${element.role ?? element.tagName}:${slug(element.name)}`;
}

/**
 * Names every element. The same base gets `~2`, `~3` … in page order, so an
 * id is unique within one index and stays the same while the page does not
 * change.
 */
export function indexElements(raws: readonly RawElement[]): UiEntry[] {
  const seen = new Map<string, number>();
  return raws.map((element): UiEntry => {
    const base = baseOf(element);
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return {
      id: count > 1 ? `${base}~${count}` : base,
      role: element.role ?? element.tagName,
      name: element.name,
      description:
        element.title && element.title !== element.name ? element.title : '',
      enabled: !element.disabled,
      centerX: element.centerX,
      centerY: element.centerY,
      ...(element.value === null ? {} : { value: element.value }),
    };
  });
}
