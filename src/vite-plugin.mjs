const DEFAULT_HOST_MODULES = [
  'react',
  'react-dom',
  'react-dom/client',
  'react/jsx-runtime',
  'react/jsx-dev-runtime',
  '@grove/ui',
  '@grove/sdk',
];

const VIRTUAL_PREFIX = '\0grove-host:';

function buildVirtualModuleCode(specifier) {
  const safeKey = JSON.stringify(specifier);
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
      `  Fragment, StrictMode, Suspense, Profiler, lazy, memo, forwardRef, createContext,`,
      `  use, useState, useEffect, useLayoutEffect, useInsertionEffect, useMemo, useCallback,`,
      `  useRef, useReducer, useContext, useId, useDebugValue, useTransition, useDeferredValue,`,
      `  useImperativeHandle, useSyncExternalStore, useActionState, useOptimistic,`,
      `  createElement, cloneElement, createRef, isValidElement, Children, Component,`,
      `  PureComponent, startTransition, cache, version`,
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

  return [
    `const m = window.__GROVE_HOST_MODULES__[${safeKey}] ?? {};`,
    `export default m;`,
  ].join('\n');
}

export function groveExtensionPlugin(options = {}) {
  const entry = options.entry ?? 'src/index.tsx';
  const hostSet = new Set([...DEFAULT_HOST_MODULES, ...(options.extraHostModules ?? [])]);

  return {
    name: 'grove-extension-host-externals',
    enforce: 'pre',

    config() {
      return {
        define: {
          'process.env.NODE_ENV': JSON.stringify('production'),
        },
        build: {
          lib: {
            entry,
            formats: ['es'],
            fileName: () => 'entry.js',
          },
          outDir: 'dist',
          emptyOutDir: true,
          cssCodeSplit: false,
          rollupOptions: {
            output: {
              assetFileNames: (assetInfo) =>
                assetInfo.name?.endsWith('.css') ? 'style.css' : 'assets/[name][extname]',
            },
          },
        },
      };
    },

    resolveId(source) {
      if (hostSet.has(source)) {
        return `${VIRTUAL_PREFIX}${source}`;
      }
      return null;
    },

    load(id) {
      if (id.startsWith(VIRTUAL_PREFIX)) {
        const specifier = id.slice(VIRTUAL_PREFIX.length);
        return buildVirtualModuleCode(specifier);
      }
      return null;
    },
  };
}
