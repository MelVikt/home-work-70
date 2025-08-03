import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
    build: {
    outDir: 'dist',
  },
  server: {
    proxy: {
      '/api': 'http://localhost:4000',
      '/login': 'http://localhost:4000',
      '/logout': 'http://localhost:4000',
      '/register': 'http://localhost:4000',
      '/toggle-theme': 'http://localhost:4000',
      '/users': 'http://localhost:4000',
      '/articles': 'http://localhost:4000',
      '/auth': 'http://localhost:4000',
      '/style.css': 'http://localhost:4000', 
    }
  }
});