import type { ComponentType, ReactNode } from 'react';
import type { GroveExtensionModule } from './types';

export * from './types';

export declare const GROVE_SDK_VERSION: '1.0.0';
export declare function defineExtension(module: GroveExtensionModule): GroveExtensionModule;
export declare function getHostModule<T = Record<string, unknown>>(specifier: string): T;

declare module '@grove/ui' {
  export interface ContextMenuEntry {
    type?: 'item' | 'separator' | 'submenu' | 'header';
    label?: string;
    icon?: ReactNode;
    sfSymbol?: string;
    shortcut?: string;
    disabled?: boolean;
    danger?: boolean;
    onClick?: () => void;
    items?: ContextMenuEntry[];
  }

  export const WindowFrame: ComponentType<Record<string, unknown>>;
  export const WindowStatusBar: ComponentType<Record<string, unknown>>;
  export const BentoHeader: ComponentType<Record<string, unknown>>;
  export const BentoStatRail: ComponentType<{ children?: ReactNode; className?: string }>;
  export const BentoStatCell: ComponentType<Record<string, unknown>>;
  export const BentoPanel: ComponentType<Record<string, unknown>>;
  export const BentoCard: ComponentType<Record<string, unknown>>;
  export const Button: ComponentType<Record<string, unknown>>;
  export const Input: ComponentType<Record<string, unknown>>;
  export const Badge: ComponentType<Record<string, unknown>>;
  export const Switch: ComponentType<Record<string, unknown>>;
  export const Separator: ComponentType<Record<string, unknown>>;
  export const ContextMenu: ComponentType<Record<string, unknown>>;
  export function openNativeContextMenu(entries: ContextMenuEntry[]): Promise<boolean>;
  export function useToast(): { toast: (message: string, kind?: string) => void };
  export function useI18n(): { locale: string; t: (key: string) => string };
  export function cn(...inputs: unknown[]): string;
}
