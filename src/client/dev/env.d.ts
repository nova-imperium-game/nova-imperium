// The one build flag of the client (#891): `1` only in a dev build.
interface ImportMeta {
  readonly env: { readonly VITE_NOVA_DEV?: string };
}
