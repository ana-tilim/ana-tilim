import { defineConfig } from 'vite'

export default defineConfig({
  root: 'src',
  // The GitHub Pages workflow sets VITE_BASE to '/<repo-name>/'; locally it stays '/'
  base: process.env.VITE_BASE || '/',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  server: {
    port: 8000,
  },
  preview: {
    port: 8000,
  },
})
