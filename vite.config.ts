import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // All UI images under src/assets/images/ are statically ES-imported and
      // bundled by Vite into dist/assets/, so duplicating src/assets into dist/
      // is unnecessary.
      // Prevents original research PDFs, archives, videos, temp files, or
      // uploaded chat attachments from inflating the production dist/ bundle.
      {
        name: 'exclude-non-runtime-research-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          if (!fs.existsSync(distDir)) {
            return;
          }
          const aistudioUploadsDir = path.join(distDir, 'assets', 'aistudio');
          if (fs.existsSync(aistudioUploadsDir)) {
            fs.rmSync(aistudioUploadsDir, {recursive: true, force: true});
          }
          const excludedExts = new Set([
            '.pdf',
            '.zip',
            '.tar',
            '.gz',
            '.mp4',
            '.mov',
            '.webm',
            '.avi',
            '.tmp',
            '.bak',
          ]);
          const stripExcluded = (dir: string): void => {
            for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
              const fullPath = path.join(dir, entry.name);
              if (entry.isDirectory()) {
                stripExcluded(fullPath);
              } else if (excludedExts.has(path.extname(entry.name).toLowerCase())) {
                fs.rmSync(fullPath, {force: true});
              }
            }
          };
          stripExcluded(distDir);
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
