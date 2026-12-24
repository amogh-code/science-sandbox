import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, rolldownOptions: { input: ['index.html', 'product.html', 'about.html', 'made.html', 'play.html', 'how.html'] } },
  test: { include: ['test/**/*.test.ts'], testTimeout: 60000 },
});
