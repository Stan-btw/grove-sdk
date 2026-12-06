import type { GroveExtensionModule } from './types';

export * from './types';

declare global {
  interface Window {
    __GROVE_HOST_MODULES__?: Record<string, unknown>;
  }
}

/**
 * Identity helper providing full TypeScript inference for an external
 * Grove extension's default export (`export default defineExtension({ ... })`).
 */
export function defineExtension(module: GroveExtensionModule): GroveExtensionModule {
  return module;
}

/**
 * Access a host-provided shared module (e.g. `@grove/ui` or `lucide-react`)
 * exposed by Grove Core at runtime.
 */
export function getHostModule<T = Record<string, unknown>>(specifier: string): T {
  const registry = typeof window !== 'undefined' ? window.__GROVE_HOST_MODULES__ : undefined;
  const mod = registry?.[specifier];
  if (!mod) {
    throw new Error(
      `[@grove/sdk] Host module "${specifier}" is not available. Ensure the extension is running inside Grove Core.`
    );
  }
  return mod as T;
}
