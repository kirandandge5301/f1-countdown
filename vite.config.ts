import fs from "fs"
import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv, type Plugin } from "vite"
import { gamePageHtml } from "./src/lib/pageHead"
import { buildServiceWorker } from "./src/lib/serviceWorkerBuild"

const SAMPLE_MAX_BYTES = 5 * 1024 * 1024;

/** Dev server only: saves the share-card samples that /?studio&export=samples posts. */
function sampleExport(): Plugin {
  return {
    name: 'share-card-samples',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__samples', (req, res) => {
        const file = (req.url ?? '').replace(/^\//, '');
        const refuse = (code: number) => { res.statusCode = code; res.end(); };
        if (req.method !== 'POST' || !/^[a-z0-9-]+\.png$/.test(file)) return refuse(400);
        // Only this dev site's own page may post here, not another website open in the browser
        if (req.headers.origin !== `http://${req.headers.host}`) return refuse(403);
        const chunks: Buffer[] = [];
        let size = 0;
        req.on('data', (chunk: Buffer) => {
          size += chunk.length;
          if (size <= SAMPLE_MAX_BYTES) chunks.push(chunk);
        });
        req.on('end', () => {
          if (size > SAMPLE_MAX_BYTES) return refuse(413);
          const dir = path.resolve(__dirname, 'docs/share-cards/samples');
          fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, file), Buffer.concat(chunks));
          refuse(204);
        });
      });
    },
  };
}

const DEFAULT_SITE_URL = 'https://gpcountdown.com';

/** Puts the site's full address into index.html's link-preview tags: apps need it written out in full. */
function siteUrl(url: string): Plugin {
  return {
    name: 'site-url',
    transformIndexHtml: html => html.replaceAll('__SITE_URL__', url),
  };
}

/**
 * Build only: writes dist/lights-out.html, the built index.html with the game page's own title,
 * description, address and structured data, so link previews and crawlers see the game page.
 * vercel.json serves it at /lights-out. The page's own code still sets the same tags.
 */
function gamePage(url: string): Plugin {
  return {
    name: 'game-page-html',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const index = bundle['index.html'];
      if (!index || index.type !== 'asset') throw new Error('game page HTML: index.html was not built');
      this.emitFile({ type: 'asset', fileName: 'lights-out.html', source: gamePageHtml(String(index.source), url) });
    },
  };
}

/**
 * Build only: writes dist/sw.js, the service worker, from src/sw/sw.js with this build's
 * file list filled in. It keeps the app's own files for offline use; never race data.
 */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const template = fs.readFileSync(path.resolve(__dirname, 'src/sw/sw.js'), 'utf8');
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: buildServiceWorker(template, Object.keys(bundle)) });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const url = (loadEnv(mode, __dirname, 'VITE_').VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
  return {
    base: './',
    plugins: [
      react(),
      sampleExport(),
      siteUrl(url),
      gamePage(url),
      serviceWorker(),
    ],
    server: {
      port: 3000,
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
