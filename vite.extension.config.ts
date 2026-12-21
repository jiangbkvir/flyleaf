import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/',
  publicDir: path.resolve(__dirname, './public'),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  define: {
    'import.meta.env.VITE_EXTENSION_BUILD': JSON.stringify('true'),
  },
  build: {
    outDir: 'dist-extension',
    emptyOutDir: true,
    copyPublicDir: false,
    sourcemap: false,
  },
})
