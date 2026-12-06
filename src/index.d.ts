import type { GroveExtensionModule } from './types';

export * from './types';

export declare const GROVE_SDK_VERSION: '1.0.0';
export declare function defineExtension(module: GroveExtensionModule): GroveExtensionModule;
export declare function getHostModule<T = Record<string, unknown>>(specifier: string): T;
