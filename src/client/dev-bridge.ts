// Starts the dev control bridge (#891) when, and only when, the build is a dev
// build. Vite replaces `import.meta.env.VITE_NOVA_DEV` while it builds, so in a
// production build the condition is false, the import below is dead code and
// the bridge is not in `dist/` at all (scripts/dev-bridge-gate.ts checks the
// files of the build for its marker). Never read the flag at run time.
import type { ClientPart } from './part.ts';

function startDevBridge(): void {
  if (import.meta.env.VITE_NOVA_DEV === '1')
    void import('./dev/bridge.ts').then((bridge) => bridge.install());
}

/** After everything else started (#614). */
export const clientPart: ClientPart = {
  order: 86,
  name: 'dev-bridge',
  start: startDevBridge,
};
