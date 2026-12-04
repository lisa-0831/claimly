import { copyFileSync } from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function githubPagesFallback(): Plugin {
  return {
    name: 'github-pages-spa-fallback',
    apply: 'build',
    closeBundle() {
      const directory = path.resolve(__dirname, 'dist')
      copyFileSync(path.join(directory, 'index.html'), path.join(directory, '404.html'))
    },
  }
}

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/claimly/' : '/',
  plugins: [react(), tailwindcss(), githubPagesFallback()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
}))
