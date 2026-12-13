import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'https://localhost:51402',
        secure: false,
      },
    },
  },
});
