import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const root = path.dirname(fileURLToPath(import.meta.url));

function installAdminHistoryFallback(server) {
  server.middlewares.use((request, _response, next) => {
    const [pathname, query] = (request.url || '').split('?', 2);
    if (pathname === '/admin' || (pathname.startsWith('/admin/') && !path.extname(pathname))) {
      request.url = `/admin/index.html${query ? `?${query}` : ''}`;
    }
    next();
  });
}

const adminHistoryFallback = {
  name: 'admin-history-fallback',
  configureServer: installAdminHistoryFallback,
  configurePreviewServer: installAdminHistoryFallback,
};

export default defineConfig({
  plugins: [react(), adminHistoryFallback],
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  build: {
    rollupOptions: {
      input: {
        website: path.resolve(root, 'index.html'),
        admin: path.resolve(root, 'admin/index.html'),
      },
    },
  },
});
