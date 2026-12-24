import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pwaPlugin } from './scripts/pwa/plugin.mjs';

function commitSha() {
  const env = process.env.WORKERS_CI_COMMIT_SHA || process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA;
  if (env) return env;
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'dev0';
  }
}

const VERSION = 'v.' + commitSha().slice(0, 4);

export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    define: {
      __APP_VERSION__: JSON.stringify(VERSION),
      __SINGLE_FILE__: JSON.stringify(single),
    },
    plugins: [
      {
        name: 'fs-html-version',
        transformIndexHtml: (html) => html.replaceAll('%APP_VERSION%', VERSION),
      },
      pwaPlugin({ version: VERSION.slice(2) + '-' + Date.now().toString(36), enabled: !single }),
      single && viteSingleFile({ removeViteModuleLoader: true }),
      single && {
        name: 'fs-copy-single',
        closeBundle() {
          const src = path.resolve('dist-single/index.html');
          if (!fs.existsSync(src)) return;
          fs.mkdirSync('dist', { recursive: true });
          fs.copyFileSync(src, path.resolve('dist/fruit-slicer.html'));
          fs.rmSync('dist-single', { recursive: true, force: true });
        },
      },
    ].filter(Boolean),
    build: {
      outDir: single ? 'dist-single' : 'dist',
      emptyOutDir: true,
      target: 'es2020',
      copyPublicDir: !single,
      reportCompressedSize: true,
    },
    test: {
      environment: 'node',
      include: ['tests/**/*.test.js'],
    },
  };
});
