import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const packageRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: false,
    emptyOutDir: false,
    lib: {
      entry: {
        auth: resolve(packageRoot, 'src/auth.ts'),
        composer: resolve(packageRoot, 'src/composer.ts'),
        dialog: resolve(packageRoot, 'src/dialog.ts'),
        index: resolve(packageRoot, 'src/index.ts'),
        menu: resolve(packageRoot, 'src/menu.ts'),
        'route-list': resolve(packageRoot, 'src/route-list.ts'),
        'render-runtime': resolve(packageRoot, 'src/render-runtime.ts'),
        routes: resolve(packageRoot, 'src/routes.ts'),
        share: resolve(packageRoot, 'src/share.ts'),
        'settings-dialog': resolve(packageRoot, 'src/settings-dialog.ts'),
        tokens: resolve(packageRoot, 'src/tokens.ts'),
        transcript: resolve(packageRoot, 'src/transcript.ts'),
        workspace: resolve(packageRoot, 'src/workspace.ts'),
      },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rolldownOptions: {
      external: ['lucide-react', 'mermaid', 'react', 'react-dom', 'react/jsx-runtime'],
    },
  },
});
