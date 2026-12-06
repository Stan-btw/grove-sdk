/**
 * Vite plugin for building external Grove extensions (`dist/entry.js` + `dist/style.css`).
 *
 * Rewrites imports of host-shared libraries (`react`, `react-dom`, `react/jsx-runtime`,
 * `lucide-react`, `@grove/ui`, `@grove/sdk`) to tiny ESM virtual modules backed by
 * `window.__GROVE_HOST_MODULES__`. This guarantees:
 *   1. Zero duplicate React instances (Hooks & Context work across Host ↔ Extension).
 *   2. Tiny `.grovepack` archives (tens of KB instead of megabytes).
 *   3. Consistent Graphite & Zinc UI components & native macOS NSMenu.
 */

export interface GroveExtensionPluginOptions {
  /** Entry source file (default: "src/index.tsx"). */
  entry?: string;
  /** Additional module specifiers provided by the Grove Host. */
  extraHostModules?: string[];
}

const DEFAULT_HOST_MODULES = [
  'react',
  'react-dom',
  'react-dom/client',
  'react/jsx-runtime',
  'react/jsx-dev-runtime',
  '@grove/ui',
  '@grove/sdk',
] as const;

const VIRTUAL_PREFIX = '\0grove-host:';

function buildVirtualModuleCode(specifier: string): string {
  const safeKey = JSON.stringify(specifier);
  // Common named exports for React & JSX runtime so static ESM named imports resolve cleanly.
  if (specifier === 'react/jsx-runtime' || specifier === 'react/jsx-dev-runtime') {
    return [
      `const m = window.__GROVE_HOST_MODULES__[${safeKey}];`,
      `export const Fragment = m.Fragment;`,
      `export const jsx = m.jsx;`,
      `export const jsxs = m.jsxs;`,
      `export const jsxDEV = m.jsxDEV ?? m.jsx;`,
      `export default m;`,
    ].join('\n');
  }

  if (specifier === 'react') {
    return [
      `const m = window.__GROVE_HOST_MODULES__[${safeKey}];`,
      `export const {`,
      `  Fragment, StrictMode, Suspense, lazy, memo, forwardRef, createContext,`,
      `  useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef,`,
      `  useReducer, useContext, useId, useTransition, useDeferredValue,`,
      `  useImperativeHandle, useSyncExternalStore, createElement, cloneElement,`,
      `  isValidElement, Children, Component, PureComponent, startTransition`,
      `} = m;`,
      `export default m;`,
    ].join('\n');
  }

  if (specifier === 'react-dom') {
    return [
      `const m = window.__GROVE_HOST_MODULES__[${safeKey}];`,
      `export const { createPortal, flushSync } = m;`,
      `export default m;`,
    ].join('\n');
  }

  if (specifier === '@grove/ui') {
    return [
      `const m = window.__GROVE_HOST_MODULES__[${safeKey}];`,
      `export const {`,
      `  WindowFrame, WindowStatusBar, BentoHeader, BentoStatRail, BentoStatCell,`,
      `  BentoPanel, BentoCard, Button, Input, Badge, Switch, Separator,`,
      `  ContextMenu, openNativeContextMenu, useToast, useI18n, cn`,
      `} = m;`,
      `export default m;`,
    ].join('\n');
  }

  if (specifier === '@grove/sdk') {
    return [
      `const m = window.__GROVE_HOST_MODULES__[${safeKey}];`,
      `export const { GROVE_SDK_VERSION, defineExtension, getHostModule } = m;`,
      `export default m;`,
    ].join('\n');
  }

  // Generic Proxy fallback for lucide-react or custom host modules.
  return [
    `const m = window.__GROVE_HOST_MODULES__[${safeKey}] ?? {};`,
    `export default m;`,
  ].join('\n');
}

export function groveExtensionPlugin(options: GroveExtensionPluginOptions = {}) {
  const entry = options.entry ?? 'src/index.tsx';
  const hostSet = new Set<string>([...DEFAULT_HOST_MODULES, ...(options.extraHostModules ?? [])]);

  return {
    name: 'grove-extension-host-externals',
    enforce: 'pre' as const,

    config() {
      return {
        build: {
          lib: {
            entry,
            formats: ['es' as const],
            fileName: () => 'entry.js',
          },
          outDir: 'dist',
          emptyOutDir: true,
          cssCodeSplit: false,
          rollupOptions: {
            output: {
              assetFileNames: (assetInfo: { name?: string }) =>
                assetInfo.name?.endsWith('.css') ? 'style.css' : 'assets/[name][extname]',
            },
          },
        },
      };
    },

    resolveId(source: string) {
      if (hostSet.has(source)) {
        return `${VIRTUAL_PREFIX}${source}`;
      }
      return null;
    },

    load(id: string) {
      if (id.startsWith(VIRTUAL_PREFIX)) {
        const specifier = id.slice(VIRTUAL_PREFIX.length);
        return buildVirtualModuleCode(specifier);
      }
      return null;
    },
  };
}
