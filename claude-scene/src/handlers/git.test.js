import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { handleScopePrecheck } from './git.js';

/**
 * scopePrecheck（/review 步骤，借 oil-dev-skills oil-code-review 的手法）：
 * 收集变更文件（workspace / staged / base + 未跟踪），与计划允许范围（allow globs）
 * 比对，越界文件单独列出。核心判据：没声明 allow = 没数据 ≠ 在范围内，只报告不判定。
 */

let repo;
let context;

function git(args, cwd = repo) {
  // eslint-disable-next-line sonarjs/no-os-command-from-path -- 测试夹具跑真实 git
  return execFileSync('git', args, { cwd, encoding: 'utf-8' });
}

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'scope-'));
  git(['init']);
  git(['config', 'user.email', 'test@example.com']);
  git(['config', 'user.name', 'Test']);
  mkdirSync(join(repo, 'src'), { recursive: true });
  mkdirSync(join(repo, 'tests'), { recursive: true });
  writeFileSync(join(repo, 'src', 'a.js'), 'a\n');
  writeFileSync(join(repo, 'src', 'b.js'), 'b\n');
  writeFileSync(join(repo, 'tests', 'a.test.js'), 't\n');
  git(['add', '.']);
  git(['commit', '-m', 'init']);
  context = {};
});

afterEach(() => {
  try { rmSync(repo, { recursive: true, force: true }); } catch { /* ignore */ }
});

describe('handleScopePrecheck', () => {
  it('干净工作区：0 个变更文件，直接通过', () => {
    const r = handleScopePrecheck('scopePrecheck', { allow: ['src/**'] }, repo, context);
    expect(r).toContain('0 个变更文件');
    expect(context.scopeFiles).toStrictEqual([]);
    expect(context.scopeOutOfScope).toStrictEqual([]);
  });

  it('未声明 allow → warn 只报告变更清单，不判定', () => {
    writeFileSync(join(repo, 'src', 'a.js'), 'a2\n');
    writeFileSync(join(repo, 'src', 'c.js'), 'c\n');
    const r = handleScopePrecheck('scopePrecheck', { mode: 'workspace' }, repo, context);
    expect(r.status).toBe('warn');
    expect(r.message).toContain('只报告');
    expect(context.scopeFiles).toContain('src/a.js');
    expect(context.scopeFiles).toContain('src/c.js');
  });

  it('allow 全命中 → 通过，越界清单为空', () => {
    writeFileSync(join(repo, 'src', 'a.js'), 'a2\n');
    writeFileSync(join(repo, 'src', 'c.js'), 'c\n');
    const r = handleScopePrecheck('scopePrecheck', { allow: ['src/**'] }, repo, context);
    expect(r).toContain('范围预检通过');
    expect(context.scopeOutOfScope).toStrictEqual([]);
  });

  it('allow 未命中 → warn 并列出越界文件', () => {
    writeFileSync(join(repo, 'src', 'a.js'), 'a2\n');
    writeFileSync(join(repo, 'src', 'c.js'), 'c\n');
    writeFileSync(join(repo, 'docs.md'), 'x\n');
    const r = handleScopePrecheck('scopePrecheck', { allow: ['src/**'] }, repo, context);
    expect(r.status).toBe('warn');
    expect(context.scopeOutOfScope).toStrictEqual(['docs.md']);
    expect(r.message).toContain('docs.md');
  });

  it('目录模式（结尾 /）等价于目录通配', () => {
    writeFileSync(join(repo, 'src', 'a.js'), 'a2\n');
    writeFileSync(join(repo, 'docs.md'), 'x\n');
    const r = handleScopePrecheck('scopePrecheck', { allow: ['src/'] }, repo, context);
    expect(r.status).toBe('warn');
    expect(context.scopeOutOfScope).toStrictEqual(['docs.md']);
  });

  it('* 跨目录匹配（fnmatch 语义，非单层通配）', () => {
    // *.js 必须能命中 src/a.js（跨了一层目录），否则这单过不了
    writeFileSync(join(repo, 'src', 'a.js'), 'a2\n');
    const r = handleScopePrecheck('scopePrecheck', { allow: ['*.js'] }, repo, context);
    expect(r).toContain('范围预检通过');
    expect(context.scopeFiles).toContain('src/a.js');
  });

  it('mode=staged 只看暂存区', () => {
    writeFileSync(join(repo, 'src', 'a.js'), 'a2\n');
    writeFileSync(join(repo, 'tests', 'a.test.js'), 't2\n');
    git(['add', 'tests/a.test.js']);
    const r = handleScopePrecheck('scopePrecheck', { mode: 'staged', allow: ['tests/**'] }, repo, context);
    expect(r).toContain('范围预检通过');
    expect(context.scopeFiles).toStrictEqual(['tests/a.test.js']);
  });

  it('mode=base 缺 base 参数 → fail（配置错误要显式报）', () => {
    const r = handleScopePrecheck('scopePrecheck', { mode: 'base' }, repo, context);
    expect(r.status).toBe('fail');
  });

  it('mode=base 按基线范围收集', () => {
    writeFileSync(join(repo, 'src', 'a.js'), 'a2\n');
    git(['commit', '-am', 'change a']);
    writeFileSync(join(repo, 'src', 'b.js'), 'b2\n');
    const r = handleScopePrecheck('scopePrecheck', { mode: 'base', base: 'HEAD~1', allow: ['src/**'] }, repo, context);
    expect(r).toContain('范围预检通过');
    expect(context.scopeFiles).toContain('src/a.js');
    expect(context.scopeFiles).toContain('src/b.js');
  });

  it('非 git 目录 → skip（没查到 ≠ 通过）', () => {
    const plain = mkdtempSync(join(tmpdir(), 'plain-'));
    try {
      const r = handleScopePrecheck('scopePrecheck', { allow: ['**'] }, plain, context);
      expect(r.status).toBe('skip');
      expect(context.scopeFiles).toStrictEqual([]);
    } finally {
      rmSync(plain, { recursive: true, force: true });
    }
  });
});
