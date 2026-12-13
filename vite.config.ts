import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react()],
  // GitHub Pages serves the site from /<repo>/; the dev server stays at /.
  base: command === 'build' ? '/oksana_popova_Simulmedia_test/' : '/',
}))
