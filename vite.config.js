import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base 用相對路徑，build 出來的 dist 放在 GitHub Pages 的子路徑或任何靜態主機都能開
export default defineConfig({
  base: './',
  plugins: [react()],
});
