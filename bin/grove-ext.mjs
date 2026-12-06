#!/usr/bin/env node
/**
 * grove-ext CLI — validate, pack (.grovepack), and link external Grove extensions.
 *
 * Usage:
 *   grove-ext validate [dir]
 *   grove-ext pack [dir] [--out <path>]
 *   grove-ext link [dir]
 */

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, lstatSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

const VALID_CATEGORIES = new Set([
  'essentials',
  'workspace',
  'creative',
  'media',
  'devops',
  'games',
  'utilities',
  'learning',
]);

const VALID_CAPABILITIES = new Set([
  'read_files',
  'write_files',
  'spawn_windows',
  'settings_panel',
  'register_agent_tools',
  'use_tts',
  'use_stt',
  'access_network',
  'dashboard_tab',
  'dashboard_tile',
  'native_webview',
  'storage',
  'keychain',
  'sidecar',
  'system_metrics',
  'hotkeys',
]);

export function validateExtensionDir(extDir) {
  const errors = [];
  const manifestPath = path.join(extDir, 'manifest.json');
  if (!existsSync(manifestPath)) {
    return { valid: false, errors: [`Missing manifest.json in ${extDir}`], manifest: null };
  }

  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch (err) {
    return { valid: false, errors: [`Invalid JSON in manifest.json: ${err.message}`], manifest: null };
  }

  if (manifest.schema_version !== 1 && manifest.schema_version !== 2) {
    errors.push(`Unsupported schema_version: ${manifest.schema_version} (expected 1 or 2)`);
  }
  if (!manifest.id || typeof manifest.id !== 'string' || !/^[a-z0-9-]+$/.test(manifest.id)) {
    errors.push(`Invalid or missing id (expected kebab-case): ${manifest.id}`);
  }
  if (!manifest.name || typeof manifest.name !== 'string') {
    errors.push('Missing required field: name');
  }
  if (!manifest.version || !/^\d+\.\d+\.\d+/.test(manifest.version)) {
    errors.push(`Invalid or missing semver version: ${manifest.version}`);
  }
  if (manifest.category && !VALID_CATEGORIES.has(manifest.category)) {
    errors.push(`Unknown category "${manifest.category}"`);
  }
  if (Array.isArray(manifest.capabilities)) {
    for (const cap of manifest.capabilities) {
      if (!VALID_CAPABILITIES.has(cap)) {
        errors.push(`Unknown capability "${cap}"`);
      }
    }
  }
  if (manifest.schema_version === 2) {
    if (!manifest.entry) {
      errors.push('Manifest v2 requires "entry" (e.g. "dist/entry.js")');
    } else if (!existsSync(path.join(extDir, manifest.entry))) {
      errors.push(`Entry file not found: ${manifest.entry} (did you run build?)`);
    }
    if (manifest.style && !existsSync(path.join(extDir, manifest.style))) {
      errors.push(`Style file declared in manifest not found: ${manifest.style}`);
    }
  }

  return { valid: errors.length === 0, errors, manifest };
}

export function packExtensionDir(extDir, outFile) {
  const { valid, errors, manifest } = validateExtensionDir(extDir);
  if (!valid || !manifest) {
    throw new Error(`Validation failed:\n- ${errors.join('\n- ')}`);
  }

  const include = ['manifest.json'];
  for (const candidate of ['dist', 'assets', 'bin', 'README.md', 'LICENSE']) {
    if (existsSync(path.join(extDir, candidate))) {
      include.push(candidate);
    }
  }

  const targetOut = path.resolve(
    outFile || path.join(extDir, `${manifest.id}-v${manifest.version}.grovepack`)
  );
  mkdirSync(path.dirname(targetOut), { recursive: true });

  execFileSync('tar', ['-czf', targetOut, '-C', extDir, ...include], { stdio: 'inherit' });

  const sha256 = createHash('sha256').update(readFileSync(targetOut)).digest('hex');
  return { outPath: targetOut, sha256, manifest };
}

export function linkExtensionDir(extDir) {
  const { valid, errors, manifest } = validateExtensionDir(extDir);
  if (!valid || !manifest) {
    throw new Error(`Validation failed:\n- ${errors.join('\n- ')}`);
  }
  const destRoot = path.join(homedir(), '.grove', 'extensions');
  mkdirSync(destRoot, { recursive: true });
  const dest = path.join(destRoot, manifest.id);
  if (existsSync(dest)) {
    const st = lstatSync(dest);
    if (st.isSymbolicLink()) {
      rmSync(dest);
    } else {
      throw new Error(`Refusing to overwrite non-symlink directory at ${dest}`);
    }
  }
  symlinkSync(path.resolve(extDir), dest, 'dir');
  return { id: manifest.id, dest };
}

// Run as CLI when invoked directly (resolving symlinks created by npm/npx .bin)
const invokedAsCli = (() => {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]).endsWith('grove-ext.mjs');
  } catch {
    return path.resolve(process.argv[1]).endsWith('grove-ext.mjs');
  }
})();

if (invokedAsCli) {
  const [, , cmd, dirArg = '.', ...rest] = process.argv;
  const targetDir = path.resolve(dirArg);

  try {
    if (cmd === 'validate') {
      const res = validateExtensionDir(targetDir);
      if (!res.valid) {
        console.error('Validation failed:\n' + res.errors.map((e) => `  - ${e}`).join('\n'));
        process.exit(1);
      }
      console.log(`OK: ${res.manifest.id}@${res.manifest.version} (schema v${res.manifest.schema_version})`);
    } else if (cmd === 'pack') {
      const outIdx = rest.indexOf('--out');
      const outArg = outIdx >= 0 ? rest[outIdx + 1] : undefined;
      const { outPath, sha256, manifest } = packExtensionDir(targetDir, outArg);
      console.log(`Packed ${manifest.id}@${manifest.version}`);
      console.log(`  Archive: ${outPath}`);
      console.log(`  SHA-256: ${sha256}`);
    } else if (cmd === 'link') {
      const { id, dest } = linkExtensionDir(targetDir);
      console.log(`Linked "${id}" -> ${dest}`);
    } else {
      console.log('Usage: grove-ext <validate|pack|link> [dir] [--out <file>]');
      process.exit(cmd ? 1 : 0);
    }
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
