import type { ComponentType } from 'react';

export const GROVE_SDK_VERSION = '1.0.0' as const;

export type Capability =
  | 'read_files'
  | 'write_files'
  | 'spawn_windows'
  | 'settings_panel'
  | 'register_agent_tools'
  | 'use_tts'
  | 'use_stt'
  | 'access_network'
  | 'dashboard_tab'
  | 'dashboard_tile'
  | 'native_webview'
  | 'storage'
  | 'keychain'
  | 'sidecar'
  | 'system_metrics'
  | 'hotkeys';

export type ExtensionCategory =
  | 'essentials'
  | 'workspace'
  | 'creative'
  | 'media'
  | 'devops'
  | 'games'
  | 'utilities'
  | 'learning';

export type ExtensionRuntime = 'host-esm' | 'sandbox-iframe';

export type ExtensionIcon =
  | string
  | {
      lucide?: string;
      sfSymbol?: string;
      asset?: string;
      emoji?: string;
    };

export interface WindowDescriptor {
  id: string;
  label: string;
  icon?: string;
  width?: number;
  height?: number;
  frameless?: boolean;
  singleInstance?: boolean;
  glassTone?: 'default' | 'dark' | string;
}

export interface DashboardContribution {
  section: ExtensionCategory;
  label?: string;
  order?: number;
  embedded?: boolean;
  popoutWindowId?: string;
  badge?: string;
}

export type LauncherCommandAction =
  | { type: 'open_window'; windowId: string }
  | { type: 'open_dashboard_tab'; tabId?: string }
  | { type: 'invoke_action'; actionId: string };

export interface LauncherCommandManifest {
  id: string;
  title: string;
  subtitle?: string;
  keywords?: string[];
  icon?: ExtensionIcon;
  action: LauncherCommandAction;
}

export interface TileDescriptor {
  id: string;
  title: string;
  description?: string;
  defaultSpan?: number;
  allowResize?: boolean;
  icon?: ExtensionIcon;
}

export interface BackendDescriptor {
  type: 'none' | 'sidecar';
  protocol?: 'jsonrpc-stdio' | string;
  lazy?: boolean;
  idleTimeoutSec?: number;
  bins?: Record<string, string>;
}

export interface ExtensionManifestV2 {
  schema_version: 2;
  id: string;
  name: string;
  description: string;
  version: string;
  sdk_version: string;
  author: { name: string; url?: string } | string;
  repository?: string;
  category: ExtensionCategory;
  icon?: ExtensionIcon;
  runtime: ExtensionRuntime;
  entry: string;
  style?: string;
  dev_url?: string;
  keywords?: string[];
  capabilities: Capability[];
  windows?: WindowDescriptor[];
  dashboard?: DashboardContribution;
  launcher?: { commands: LauncherCommandManifest[] };
  tiles?: TileDescriptor[];
  backend?: BackendDescriptor;
  legacy_data_paths?: string[];
}

export interface GroveHostAPI {
  readonly sdkVersion: string;
  readonly extensionId: string;
  readonly capabilities: readonly Capability[];
  hasCapability(cap: Capability): boolean;
  openWindow(windowId?: string, params?: Record<string, string>): Promise<void>;
  closeCurrentWindow(): Promise<void>;
  notify(message: string, kind?: 'info' | 'success' | 'error'): void;
  assetUrl(relativePath: string): string;
  events: {
    emit(event: string, payload?: unknown): void;
    on(event: string, handler: (payload: unknown) => void): () => void;
  };
  storage: {
    get<T = unknown>(key: string): Promise<T | null>;
    set(key: string, value: unknown): Promise<void>;
    delete(key: string): Promise<boolean>;
    keys(): Promise<string[]>;
  };
  http: {
    request(req: {
      url: string;
      method?: string;
      headers?: Record<string, string>;
      body?: string;
      timeout_ms?: number;
    }): Promise<{
      status: number;
      ok: boolean;
      headers: Record<string, string>;
      body: string;
    }>;
  };
  keychain: {
    get(account: string): Promise<string | null>;
    set(account: string, secret: string): Promise<void>;
    delete(account: string): Promise<boolean>;
  };
  sidecar: {
    call<T = unknown>(method: string, params?: unknown): Promise<T>;
    stop(): Promise<boolean>;
    status(): Promise<{ running: boolean; pid: number | null; binary: string | null }>;
  };
}

export interface ExtensionWindowProps {
  extensionId: string;
  windowId: string;
  params: Record<string, string>;
  host: GroveHostAPI;
}

export interface ExtensionDashboardProps {
  extensionId: string;
  host: GroveHostAPI;
  onPopout?: () => void;
}

export interface ExtensionTileProps {
  extensionId: string;
  tileId: string;
  host: GroveHostAPI;
  onNavigateToExtension?: () => void;
}

export interface GroveExtensionModule {
  id?: string;
  onActivate?: (host: GroveHostAPI) => void | Promise<void>;
  onDeactivate?: () => void | Promise<void>;
  windows?: Record<string, ComponentType<ExtensionWindowProps>>;
  DashboardView?: ComponentType<ExtensionDashboardProps>;
  tiles?: Record<string, ComponentType<ExtensionTileProps>>;
  SettingsView?: ComponentType<{ host: GroveHostAPI }>;
  actions?: Record<string, (host: GroveHostAPI) => void | Promise<void>>;
}
