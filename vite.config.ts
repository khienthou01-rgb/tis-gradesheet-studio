import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const pkg = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')
) as { version?: string };

const APP_VERSION = pkg.version || '2.0.0';
const BUILD_ID = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);

function writeVersionManifestPlugin() {
  return {
    name: 'tis-version-manifest',
    closeBundle() {
      const payload = JSON.stringify(
        {
          version: APP_VERSION,
          buildId: BUILD_ID,
          builtAt: new Date().toISOString(),
        },
        null,
        2
      );
      const distPath = path.resolve(process.cwd(), 'dist', 'version.json');
      fs.writeFileSync(distPath, payload, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), writeVersionManifestPlugin()],
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
    __BUILD_ID__: JSON.stringify(BUILD_ID),
  },
});
