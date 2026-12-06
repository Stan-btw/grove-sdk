export const GROVE_SDK_VERSION = '1.0.0';

export function defineExtension(module) {
  return module;
}

export function getHostModule(specifier) {
  const registry = typeof window !== 'undefined' ? window.__GROVE_HOST_MODULES__ : undefined;
  const mod = registry?.[specifier];
  if (!mod) {
    throw new Error(
      `[@grove/sdk] Host module "${specifier}" is not available. Ensure the extension is running inside Grove Core.`
    );
  }
  return mod;
}
