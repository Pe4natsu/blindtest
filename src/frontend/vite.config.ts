/// <reference types="vitest/config" />
import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

/**
 * Path the site is served from: "/" locally, "/<repo>/" on GitHub Pages.
 * The Pages workflow sets BASE_PATH; room links (<base><ROOM>) need an absolute base.
 */
function basePath(): string {
  const raw = (process.env.BASE_PATH ?? '').trim().replace(/^\/+|\/+$/g, '')
  return raw ? `/${raw}/` : '/'
}

/**
 * GitHub Pages has no URL rewriting: it answers unknown paths such as /<repo>/K7M2Q with 404.html.
 * Making 404.html a copy of index.html lets the app start there and read the room from the URL.
 */
function spaFallback(): Plugin {
  return {
    name: 'spa-404-fallback',
    apply: 'build',
    writeBundle(options) {
      const dir = options.dir!
      copyFileSync(join(dir, 'index.html'), join(dir, '404.html'))
    },
  }
}

export default defineConfig({
  base: basePath(),
  plugins: [vue(), spaFallback()],
  test: {
    environment: 'node',
  },
})
