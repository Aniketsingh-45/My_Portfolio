import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

/** Copy root static media (`vivo/` hero sequence & `favicon.png`) into `dist/` on build. */
function copyRootMediaPlugin() {
  return {
    name: 'copy-root-media',
    closeBundle() {
      const rootDir = process.cwd();
      const outDir = path.join(rootDir, 'dist');
      if (!fs.existsSync(outDir)) return;

      const faviconSrc = path.join(rootDir, 'favicon.png');
      if (fs.existsSync(faviconSrc)) {
        fs.copyFileSync(faviconSrc, path.join(outDir, 'favicon.png'));
      }

      const vivoSrc = path.join(rootDir, 'vivo');
      if (fs.existsSync(vivoSrc)) {
        fs.cpSync(vivoSrc, path.join(outDir, 'vivo'), { recursive: true, force: true });
      }
    }
  };
}

export default defineConfig({
  plugins: [copyRootMediaPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          motion: ['gsap', 'lenis'],
          physics: ['matter-js']
        }
      }
    }
  }
});
