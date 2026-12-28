import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const phonePage = process.env.PHONE_PAGE;
const appTarget = process.env.APP_TARGET; // 'singularity' | 'ielts' | undefined

// Avoids copying 25k+ pre-rendered .ogg clips (147 MB) into build outputs on every build.
// Phone builds never read outDir/audio (build-apk.cjs caches & merges audio directly).
// Standard dist/ builds link dist/audio -> public/audio via an instant NTFS junction / symlink.
function fastPublicAssets(linkAudio: boolean): Plugin {
  let outDir = '';
  let publicDir = '';
  return {
    name: 'fast-public-assets',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
      publicDir = config.publicDir || '';
    },
    buildStart() {
      if (!fs.existsSync(outDir)) return;
      for (const entry of fs.readdirSync(outDir)) {
        const full = path.join(outDir, entry);
        // Unlink junctions/symlinks directly so recursive removal never touches public/audio.
        if (fs.lstatSync(full).isSymbolicLink()) fs.unlinkSync(full);
        else fs.rmSync(full, { recursive: true, force: true });
      }
    },
    closeBundle() {
      if (!publicDir || !fs.existsSync(publicDir)) return;
      fs.mkdirSync(outDir, { recursive: true });
      for (const entry of fs.readdirSync(publicDir)) {
        const src = path.join(publicDir, entry);
        const dest = path.join(outDir, entry);
        if (entry === 'audio') {
          if (linkAudio && fs.existsSync(src)) {
            if (fs.existsSync(dest)) {
              if (fs.lstatSync(dest).isSymbolicLink()) fs.unlinkSync(dest);
              else fs.rmSync(dest, { recursive: true, force: true });
            }
            fs.symlinkSync(src, dest, process.platform === 'win32' ? 'junction' : 'dir');
          }
          continue;
        }
        fs.cpSync(src, dest, { recursive: true });
      }
    },
  };
}

const shared = {
  root: '.', base: './', json: { stringify: true },
  // Set by scripts/owl-model.cjs while developing with an AI model on this computer
  define: { __OWL_SERVER__: JSON.stringify(process.env.OWL_SERVER ?? '') },
};

const inputMap: Record<string, string> = {
  singularity: path.resolve(__dirname, 'index.html'),
};

export default defineConfig(phonePage ? {
  ...shared,
  plugins: [fastPublicAssets(false)],
  build: {
    outDir: `release/phone-build/${phonePage.replace(/\.html$/, '')}`,
    emptyOutDir: false,
    copyPublicDir: false,
    target: ['es2020', 'chrome80'],
    sourcemap: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 10000,
    rollupOptions: {
      input: path.resolve(__dirname, phonePage),
      output: { inlineDynamicImports: true },
    },
  },
} : {
  ...shared,
  plugins: [fastPublicAssets(true)],
  server: { port: 3000, open: false },
  build: {
    outDir: appTarget ? `dist/${appTarget}` : 'dist',
    emptyOutDir: false,
    copyPublicDir: false,
    target: 'esnext',
    reportCompressedSize: false,
    chunkSizeWarningLimit: 4000,
    sourcemap: process.env.SOURCEMAP === 'true',
    rollupOptions: {
      input: inputMap.singularity,
    },
  },
});
