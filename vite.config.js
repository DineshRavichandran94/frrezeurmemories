import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const root = path.dirname(fileURLToPath(import.meta.url));

function installAdminHistoryFallback(server) {
  server.middlewares.use((request, _response, next) => {
    const [pathname, query] = (request.url || '').split('?', 2);
    if (pathname === '/admin' || (pathname.startsWith('/admin/') && !path.extname(pathname))) {
      request.url = `/src/admin/index.html${query ? `?${query}` : ''}`;
    }
    next();
  });
}

const adminHistoryFallback = {
  name: 'admin-history-fallback',
  configureServer: installAdminHistoryFallback,
  configurePreviewServer: installAdminHistoryFallback,
};

const adminOutputPath = {
  name: 'admin-output-path',
  writeBundle(options) {
    const outputDir = options.dir || path.resolve(root, 'dist');
    const source = path.join(outputDir, 'src/admin/index.html');
    const destination = path.join(outputDir, 'admin/index.html');
    if (existsSync(source)) {
      mkdirSync(path.dirname(destination), { recursive: true });
      renameSync(source, destination);
      rmSync(path.join(outputDir, 'src'), { recursive: true, force: true });
    }
  },
};

export default defineConfig({
  plugins: [react(), adminHistoryFallback, adminOutputPath],
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  build: {
    rollupOptions: {
      input: {
        website: path.resolve(root, 'index.html'),
        admin: path.resolve(root, 'src/admin/index.html'),
      },
    },
  },
});
