import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Requests to /api go to the Express backend (added in a later task)
    proxy: { '/api': 'http://localhost:5000' },
  },
});
