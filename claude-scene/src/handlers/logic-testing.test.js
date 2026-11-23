import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { handlePropertyTestScout } from './logic-testing.js';

let dir;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'pts-'));
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

const pkg = (deps) => writeFileSync(
  join(dir, 'package.json'),
  JSON.stringify({ name: 't', version: '1.0.0', devDependencies: deps }),
);

const testFile = (rel, body) => {
  const full = join(dir, rel);
  mkdirSync(join(full, '..'), { recursive: true });
  writeFileSync(full, body);
};

// 第十轮：handlePropertyTestScout 以前还会写 propertyTestSkipped / propertyTestRan，
// 两个键没有任何读者（gate-flags.js 只看 propertyTestPassed）。断言改成看**真正
// 传导到门禁的那个值**：跳过时 propertyTestPassed 必须保持 undefined（门禁会如实记
// skipped），而不应该先把它置成 false 造成「没跑 = 不通过」。
describe('handlePropertyTestScout', () => {
  it('skips when no property library is installed', () => {
    pkg({ vitest: '^4.0.0' });
    const ctx = {};
    const result = handlePropertyTestScout(null, null, dir, ctx);
    expect(result.status).toBe('skip');
    expect(result.message).toContain('跳过');
    expect(result.message).toContain('fast-check');
    expect(ctx.propertyTestPassed).toBeUndefined();
  });

  it('skips when the library is installed but nothing references it', () => {
    pkg({ 'fast-check': '^4.0.0', vitest: '^4.0.0' });
    const ctx = {};
    const result = handlePropertyTestScout(null, null, dir, ctx);
    expect(result.status).toBe('skip');
    expect(result.message).toContain('跳过');
    expect(result.message).toContain('未找到属性测试用例');
    expect(ctx.propertyTestPassed).toBeUndefined();
  });

  it('skips when a file imports the library but declares no test case', () => {
    // A reference without it()/test() makes the runner exit non-zero with
    // "No test files found". That is a missing test, not a failing one.
    pkg({ 'fast-check': '^4.0.0', vitest: '^4.0.0' });
    testFile('src/x.prop.test.js', "import fc from 'fast-check';\n// no cases\n");
    const ctx = {};
    const result = handlePropertyTestScout(null, null, dir, ctx);
    expect(result.status).toBe('skip');
    expect(result.message).toContain('跳过');
    expect(result.message).toContain('没有可执行的');
    expect(ctx.propertyTestPassed).toBeUndefined();
    // Spawns a real runner in a temp project; give it room to boot.
  }, 60000);

  it('skips when no test runner is available', () => {
    pkg({ 'fast-check': '^4.0.0' });
    testFile('src/x.prop.test.js', "import fc from 'fast-check';\n");
    const ctx = {};
    const result = handlePropertyTestScout(null, null, dir, ctx);
    expect(result.status).toBe('skip');
    expect(result.message).toContain('未找到测试运行器');
    expect(ctx.propertyTestPassed).toBeUndefined();
  });

  it('detects hypothesis in a python project', () => {
    writeFileSync(join(dir, 'requirements.txt'), 'hypothesis==6.100.0\npytest\n');
    const ctx = {};
    const result = handlePropertyTestScout(null, null, dir, ctx);
    // Detected, but no property test file exists yet.
    expect(result.status).toBe('skip');
    expect(result.message).toContain('跳过');
    expect(result.message).toContain('hypothesis');
    expect(ctx.propertyTestPassed).toBeUndefined();
  });

  it('never reports pass without having actually run something', () => {
    pkg({ vitest: '^4.0.0' });
    const ctx = {};
    handlePropertyTestScout(null, null, dir, ctx);
    expect(ctx.propertyTestPassed).toBeUndefined();
  });
});

// 上面 6 条都走「没跑起来」的 skip 路径。**跑了**的两条正向路径（真跑通过 / 真跑失败）
// 以前没覆盖 —— 也就是说 `_runTests` 的 ok 分支和「发现缺陷」那句文案
// （不许带「失败」二字，会被 start.js 的 detectHandlerFailure 升格为步骤失败）
// 都没人核过。这里用 vi.doMock 隔离 safeExec，只测这两条。
describe('handlePropertyTestScout：真跑起来的两条正向路径', () => {
  it('跑通 → 写 propertyTestPassed=true，文案不带「失败」', async () => {
    vi.resetModules();
    vi.doMock('../lib/safe-exec.js', () => ({
      safeExec: () => 'Test Files 1 passed\nTests 3 passed (3)',
      escapeArg: String,
    }));
    const { handlePropertyTestScout: run } = await import('./logic-testing.js');

    pkg({ 'fast-check': '^4.0.0', vitest: '^4.0.0' });
    testFile('src/x.prop.test.js', "import fc from 'fast-check';\nimport { it } from 'vitest';\nit('a', () => {});\n");
    const ctx = {};
    const result = run(null, null, dir, ctx);
    expect(result).toContain('全部通过');
    expect(result).not.toMatch(/失败/);
    expect(ctx.propertyTestPassed).toBe(true);
    expect(ctx.propertyTestFiles).toBeGreaterThan(0);
  });

  it('跑出反例 → 写 propertyTestPassed=false，但文案避开「失败」（会被 detectHandlerFailure 升格）', async () => {
    vi.resetModules();
    vi.doMock('../lib/safe-exec.js', () => ({
      safeExec: () => { throw Object.assign(new Error('1 failed'), { stdout: '× a > b\nCounterexample: [3]\n', stderr: '' }); },
      escapeArg: String,
    }));
    const { handlePropertyTestScout: run } = await import('./logic-testing.js');

    pkg({ 'fast-check': '^4.0.0', vitest: '^4.0.0' });
    testFile('src/x.prop.test.js', "import fc from 'fast-check';\nimport { it } from 'vitest';\nit('a', () => {});\n");
    const ctx = {};
    const result = run(null, null, dir, ctx);
    // 文案必须避开「失败」/「阻断」/「abort」/「FAIL」—— start.js 的 detectHandlerFailure
    // 用 /(失败|阻断|abort|FAIL)/i 判 fail，会把「发现缺陷」直接升格为步骤失败。
    expect(result).not.toMatch(/失败|阻断|abort|FAIL/i);
    expect(result).toContain('发现');
    expect(ctx.propertyTestPassed).toBe(false);
    vi.doUnmock('../lib/safe-exec.js');
    vi.resetModules();
  });
});
