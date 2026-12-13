import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildServiceWorker, shellFiles } from '@/lib/serviceWorkerBuild';

const template = readFileSync('src/sw/sw.js', 'utf8');
const bundle = ['index.html', 'lights-out.html', 'assets/index-AbC123.js', 'assets/index-Zz9.css', 'assets/ShareDialog-Q1.js', 'assets/logo-1.png'];

/** Width and height from a PNG file's header. */
function pngSize(file: string): [number, number] {
  const b = readFileSync(file);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

describe('installable app', () => {
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));

  it('opens full-screen from the home screen, in the brand colours', () => {
    expect(manifest.display).toBe('standalone'); // iPhone push needs standalone (or fullscreen)
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.name).toBe('GPCountdown');
    expect(manifest.background_color).toBe('#0A0A0A');
    expect(manifest.theme_color).toBe('#0A0A0A');
  });

  it('has 192 and 512 icons, one of them maskable, and they are the size they say', () => {
    const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
    expect(manifest.icons.some((i: { purpose: string }) => i.purpose === 'maskable')).toBe(true);
    for (const icon of manifest.icons as Array<{ src: string; sizes: string }>) {
      const [w, h] = pngSize(`public${icon.src}`);
      expect(`${w}x${h}`).toBe(icon.sizes);
    }
    expect(pngSize('public/apple-touch-icon.png')).toEqual([180, 180]);
  });

  it('is linked from the page', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
    expect(html).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png" />');
  });
});

describe('service worker', () => {
  it('keeps only the page and the built JS/CSS', () => {
    expect(shellFiles(bundle)).toEqual(['/', '/assets/ShareDialog-Q1.js', '/assets/index-AbC123.js', '/assets/index-Zz9.css']);
  });

  it('is filled in once, and its version changes with the files', () => {
    const one = buildServiceWorker(template, bundle);
    const two = buildServiceWorker(template, [...bundle, 'assets/index-New.js']);
    expect(one).toContain('const SHELL_FILES = ["/","/assets/ShareDialog-Q1.js","/assets/index-AbC123.js","/assets/index-Zz9.css"];');
    expect(one).not.toContain("const VERSION = 'dev';");
    expect(one.match(/^const VERSION = '([0-9a-f]{8})';$/m)?.[1]).not.toEqual(two.match(/^const VERSION = '([0-9a-f]{8})';$/m)?.[1]);
    expect(() => new Function(one)).not.toThrow(); // still valid JavaScript
  });

  it('fails the build rather than ship a worker without its file list', () => {
    expect(() => buildServiceWorker(template.replace('const SHELL_FILES = [];', ''), bundle)).toThrow(/SHELL_FILES/);
  });

  it('never stores race data or server answers', () => {
    // Only same-site pages and /assets/ files are answered; everything else goes to the network
    expect(template).toContain("if (url.origin !== self.location.origin) return;");
    expect(template).toContain("url.pathname.startsWith('/assets/') && SHELL_FILES.includes(url.pathname)");
    // The one place it saves anything: the app's own pages, by address
    expect(template.match(/cache\.put\(/g)).toHaveLength(1);
    expect(template).toContain("const PAGES = ['/', '/store', '/lights-out', '/privacy'];");
    expect(template).toContain('if (PAGES.includes(url.pathname)) event.respondWith(page(request, url.pathname));');
  });
});
