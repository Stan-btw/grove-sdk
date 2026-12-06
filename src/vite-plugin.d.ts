export interface GroveExtensionPluginOptions {
  entry?: string;
  extraHostModules?: string[];
}

export declare function groveExtensionPlugin(options?: GroveExtensionPluginOptions): {
  name: string;
  enforce: 'pre';
  config(): Record<string, unknown>;
  resolveId(source: string): string | null;
  load(id: string): string | null;
};
