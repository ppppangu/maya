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
        index: resolve(packageRoot, 'src/index.ts'),
        routes: resolve(packageRoot, 'src/routes.ts'),
        'tokens/theme': resolve(packageRoot, 'src/tokens/theme.ts'),
        workspace: resolve(packageRoot, 'src/workspace.ts'),
      },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rolldownOptions: {
      external: ['@maya/assistant-protocol', 'lucide-react', 'mermaid', 'react', 'react-dom', 'react/jsx-runtime'],
    },
  },
});
