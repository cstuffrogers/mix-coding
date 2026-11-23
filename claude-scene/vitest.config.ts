import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.{test,spec}.{js,ts}'],
    exclude: ['node_modules', '.mcp', 'open-design', 'Archon-dev'],
    // git 操作类用例在全量负载下偶发超过默认 5s；与手动全量跑的 --testTimeout=30000 对齐。
    testTimeout: 30000,
  },
});
