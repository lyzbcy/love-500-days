import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import viteCompression from 'vite-plugin-compression';
import { generateSeoHtml } from './seo-plugin.js';
import { readFileSync } from 'node:fs';

// 构建时把版本号注入 JS（__BUILD_VERSION__），运行时与 version.json 对比检测缓存过期
const buildVersion = JSON.parse(readFileSync('public/version.json', 'utf-8')).version;

// https://vite.dev/config/
export default defineConfig({
  base: '/love-500-days/',
  define: {
    __BUILD_VERSION__: JSON.stringify(buildVersion),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
  },
  plugins: [react(), viteCompression(), generateSeoHtml()],
})
