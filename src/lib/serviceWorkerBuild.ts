/**
 * Build step for the service worker (vite.config.ts): fills src/sw/sw.js with the list of the
 * app's own files and a version, so each deploy installs a fresh copy and drops the old files.
 * No DOM and no Node APIs here: vite.config.ts runs it at build time, the tests run it too.
 */

/** The files the app needs to open offline: the page and its built JS/CSS. Pure. */
export function shellFiles(bundleFileNames: string[]): string[] {
  const built = bundleFileNames
    .filter(name => name.startsWith('assets/') && /\.(js|css)$/.test(name))
    .map(name => `/${name}`)
    .sort();
  return ['/', ...built];
}

/** A short fingerprint of some text (FNV-1a): changes whenever the text does. Pure. */
function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

/** Replaces exactly one line, or fails the build: a quiet miss would ship a broken worker. */
function swap(source: string, line: RegExp, replacement: string, what: string): string {
  const found = source.match(new RegExp(line.source, 'gm'));
  if (!found || found.length !== 1) throw new Error(`service worker: expected one ${what} line in src/sw/sw.js, found ${found?.length ?? 0}`);
  return source.replace(new RegExp(line.source, 'm'), () => replacement);
}

/** The finished worker: the template with its file list and version filled in. Pure. */
export function buildServiceWorker(template: string, bundleFileNames: string[]): string {
  const files = shellFiles(bundleFileNames);
  const version = fingerprint(`${files.join('\n')}\n${template}`);
  let source = swap(template, /^const VERSION = .*;$/, `const VERSION = '${version}';`, 'VERSION');
  source = swap(source, /^const SHELL_FILES = .*;$/, `const SHELL_FILES = ${JSON.stringify(files)};`, 'SHELL_FILES');
  return source;
}
