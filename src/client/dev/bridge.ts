// The dev control bridge of the classic interface (#891). DEV ONLY: this
// module is loaded only when the build sets VITE_NOVA_DEV=1
// (src/client/dev-bridge.ts); a production build holds none of it, and the
// gate scripts/dev-bridge-gate.ts proves that. It adds `window.__novaDev`
// for an agent that drives the page with Playwright or Playwright MCP:
//
//   describe()           every usable element with a stable id and a description
//   click(id)            a click with the pointer events a mouse sends
//   fill(id, text)       types into a field
//   state()              the view, its address parameters, the headings shown
//   exec(command, args)  the same by name, for a console or an MCP call
import { setField } from '../dom.ts';
import { client } from '../logic/state.svelte.ts';
import { indexElements, type RawElement, type UiEntry } from './ui-index.ts';

const USABLE =
  'button,a[href],input,select,textarea,summary,[role=button],[role=tab],[role=menuitem],[data-testid]';

const visible = (element: Element): boolean => {
  const bounds = element.getBoundingClientRect();
  if (bounds.width < 2 || bounds.height < 2) return false;
  const style = getComputedStyle(element);
  return style.visibility !== 'hidden' && style.display !== 'none';
};

const nameOf = (element: Element): string =>
  (
    element.getAttribute('aria-label') ??
    (element.textContent || element.getAttribute('placeholder') || '')
  )
    .replaceAll(/\s+/g, ' ')
    .trim()
    .slice(0, 80);

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const isField = (element: Element): element is Field =>
  element instanceof HTMLInputElement ||
  element instanceof HTMLSelectElement ||
  element instanceof HTMLTextAreaElement;

const read = (element: Element): RawElement => {
  const bounds = element.getBoundingClientRect();
  const field = isField(element) ? element : null;
  return {
    tagName: element.tagName.toLowerCase(),
    role: element.getAttribute('role'),
    testId: element.getAttribute('data-testid'),
    id: element.id || null,
    name: nameOf(element),
    title: element.getAttribute('title'),
    describedBy: element.getAttribute('aria-describedby'),
    disabled: field?.disabled === true,
    value: field && field.type !== 'button' ? field.value : null,
    centerX: Math.round(bounds.left + bounds.width / 2),
    centerY: Math.round(bounds.top + bounds.height / 2),
  };
};

/** The elements of the page in the same order as the index. */
const elements = (): Element[] =>
  [...document.querySelectorAll(USABLE)].filter(visible);

/** The index of the page now. */
const describe = (): UiEntry[] => indexElements(elements().map(read));

const target = (id: string): Element => {
  const shown = elements();
  const position = indexElements(shown.map(read)).findIndex(
    (entry) => entry.id === id,
  );
  const element = shown[position];
  if (!element) throw new Error(`unknown ui id ${id}`);
  return element;
};

/** A click with the events of a mouse, on what is at the middle of the element. */
function click(id: string): { id: string } {
  const element = target(id);
  const bounds = element.getBoundingClientRect();
  const clientX = bounds.left + bounds.width / 2;
  const clientY = bounds.top + bounds.height / 2;
  const under = document.elementFromPoint(clientX, clientY) ?? element;
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup'])
    under.dispatchEvent(
      new MouseEvent(type, { clientX, clientY, bubbles: true }),
    );
  if (under instanceof HTMLElement) under.click();
  return { id };
}

/** Types a value into a field and tells the page, as typing does. */
function fill(id: string, value: string): { id: string; value: string } {
  const element = target(id);
  if (!isField(element)) throw new Error(`${id} is no field`);
  setField(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
  return { id, value };
}

/** Where the player is. */
const state = (): Record<string, unknown> => ({
  view: client.ui.view,
  params: client.ui.params,
  signedIn: client.game !== null,
  headings: [...document.querySelectorAll('h1,h2')].filter(visible).map(nameOf),
  address: location.pathname + location.search,
});

const COMMANDS: Record<string, (args: Record<string, string>) => unknown> = {
  describe: () => describe(),
  state: () => state(),
  click: (args) => click(args['id'] ?? ''),
  fill: (args) => fill(args['id'] ?? '', args['value'] ?? ''),
};

/** Runs one command by name. */
function exec(command: string, args: Record<string, string> = {}): unknown {
  const handler = COMMANDS[command];
  if (!handler)
    throw new Error(
      `unknown command ${command}; known: ${Object.keys(COMMANDS).join(', ')}`,
    );
  return handler(args);
}

/** Puts the bridge on the window. */
export function install(): void {
  Object.assign(window, { __novaDev: { describe, click, fill, state, exec } });
}
