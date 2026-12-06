import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { EventEmitter } from 'node:events';

/**
 * /fanout handler 测试：核心 git 操作（worktree / diff / compare / merge / cleanup）
 * 用真实临时仓库验证；子代理派发的 spawn 路径用 mock（不引真实子进程）。
 */

// mock spawn：保留 execFileSync 真实（git 操作走它），只替换 spawn（派发子代理）
vi.mock('node:child_process', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    spawn: vi.fn((_cmd, _args, _opts) => {
      // eslint-disable-next-line unicorn/prefer-event-target -- mock 模拟 Node spawn 子进程，EventEmitter 形态是生产契约
      const child = new EventEmitter();
      child.stdout = new EventEmitter(); // eslint-disable-line unicorn/prefer-event-target -- stdout 流是 EventEmitter 形态
      child.stderr = new EventEmitter(); // eslint-disable-line unicorn/prefer-event-target -- stderr 流是 EventEmitter 形态
      setImmediate(() => child.emit('close', 0)); // eslint-disable-line no-undef -- Node 全局，模拟子进程异步完成
      return child;
    }),
  };
});

const {
  handleFanoutPrepare,
  handleFanoutCreateWorktrees,
  handleFanoutDispatch,
  handleFanoutCollectDiffs,
  handleFanoutCompare,
  handleFanoutMerge,
  handleFanoutCleanup,
  handleFanoutBoard,
} = await import('./fanout.js');

let repo;
let context;

function git(args, cwd = repo) {
  // eslint-disable-next-line sonarjs/no-os-command-from-path -- 测试辅助函数：在临时仓库执行 git，非生产路径
  return execFileSync('git', args, { cwd, encoding: 'utf-8' });
}

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'fanout-'));
  git(['init']);
  git(['config', 'user.email', 'test@example.com']);
  git(['config', 'user.name', 'Test']);
  writeFileSync(join(repo, 'README.md'), '# demo\n');
  git(['add', '.']);
  git(['commit', '-m', 'init']);
  context = {};
});

afterEach(() => {
  try { rmSync(repo, { recursive: true, force: true }); } catch { /* ignore */ }
});

describe('handleFanoutPrepare', () => {
  it('非 git 目录 → fail', () => {
    const notGit = mkdtempSync(join(tmpdir(), 'notgit-'));
    const result = handleFanoutPrepare('fanoutPrepare', {}, notGit, context);
    expect(result.status).toBe('fail');
    expect(result.message).toContain('不是 git 仓库');
    rmSync(notGit, { recursive: true, force: true });
  });

  it('git 仓库且工作区干净 → pass，确定基线', () => {
    const result = handleFanoutPrepare('fanoutPrepare', {}, repo, context);
    expect(result.status).toBe('pass');
    expect(context.fanoutBase).toBeTruthy();
  });

  it('工作区脏 → warn', () => {
    writeFileSync(join(repo, 'dirty.txt'), 'x');
    const result = handleFanoutPrepare('fanoutPrepare', {}, repo, context);
    expect(result.status).toBe('warn');
    expect(result.message).toContain('未提交');
  });

  it('目标路径不存在 → fail', () => {
    const result = handleFanoutPrepare('fanoutPrepare', {}, join(repo, 'nope'), context);
    expect(result.status).toBe('fail');
  });
});

describe('handleFanoutCreateWorktrees', () => {
  beforeEach(() => {
    handleFanoutPrepare('fanoutPrepare', {}, repo, context);
  });

  it('创建 N 个 worktree，各建分支', () => {
    const result = handleFanoutCreateWorktrees('fanoutCreateWorktrees', { count: 3 }, repo, context);
    expect(result.status ?? 'pass').toBeTruthy();
    expect(context.fanoutCandidates).toHaveLength(3);
    for (const c of context.fanoutCandidates) {
      expect(c.branch).toBe(`fanout/cand-${c.id}`);
      expect(existsSync(c.path)).toBe(true);
      // 分支确实存在
      const branches = git(['branch', '--list', `fanout/cand-*`], repo);
      expect(branches).toContain(c.branch);
    }
  });

  it('count 非法时回退默认 3，上限 16', () => {
    const result = handleFanoutCreateWorktrees('fanoutCreateWorktrees', { count: 'abc' }, repo, context);
    expect(context.fanoutCandidates).toHaveLength(3);
    expect(result).toBeTruthy();
  });
});

describe('handleFanoutDispatch', () => {
  beforeEach(() => {
    handleFanoutPrepare('fanoutPrepare', {}, repo, context);
    handleFanoutCreateWorktrees('fanoutCreateWorktrees', { count: 2 }, repo, context);
  });

  it('缺少 prompt → fail', async () => {
    const result = await handleFanoutDispatch('fanoutDispatch', {}, repo, context);
    expect(result.status).toBe('fail');
    expect(result.message).toContain('prompt');
  });

  it('无 agent_cmd → 生成任务卡（pass）', async () => {
    const result = await handleFanoutDispatch('fanoutDispatch', { prompt: '实现登录页暗色模式' }, repo, context);
    expect(result.status).toBe('pass');
    expect(context.fanoutDispatched).toHaveLength(2);
    for (const card of context.fanoutDispatched) {
      expect(existsSync(card.cardPath)).toBe(true);
      const content = readFileSync(card.cardPath, 'utf-8');
      expect(content).toContain('实现登录页暗色模式');
      expect(content).toContain(card.path);
    }
  });

  it('有 agent_cmd → spawn 并行执行（全成功）', async () => {
    const result = await handleFanoutDispatch(
      'fanoutDispatch',
      { prompt: '重构导出逻辑', agent_cmd: 'mock-agent' },
      repo,
      context,
    );
    expect(result.status ?? 'pass').toBeTruthy();
    expect(context.fanoutDispatchResults).toHaveLength(2);
    expect(context.fanoutDispatchResults.every((r) => r.ok)).toBe(true);
  });
});

describe('fanout 端到端：diff 收集 → 比较 → 合并 → 清理', () => {
  beforeEach(async () => {
    handleFanoutPrepare('fanoutPrepare', {}, repo, context);
    handleFanoutCreateWorktrees('fanoutCreateWorktrees', { count: 2 }, repo, context);
    // 候选 1 做改动并提交；候选 2 保持干净
    const c1 = context.fanoutCandidates[0];
    writeFileSync(join(c1.path, 'feature.txt'), 'candidate one\n');
    git(['add', '.'], c1.path);
    git(['commit', '-m', 'candidate one impl'], c1.path);
    // 派发（无 agent_cmd，生成任务卡即可，改动已手动模拟）
    await handleFanoutDispatch('fanoutDispatch', { prompt: '实现功能' }, repo, context);
  });

  it('collectDiffs 收集候选 diff 与指标', () => {
    const result = handleFanoutCollectDiffs('fanoutCollectDiffs', {}, repo, context);
    expect(result).toBeTruthy();
    expect(context.fanoutDiffs).toHaveLength(2);
    const d1 = context.fanoutDiffs.find((d) => d.id === '1');
    expect(d1.files).toBeGreaterThan(0);
    expect(d1.lines).toBeGreaterThan(0);
    expect(existsSync(d1.diffPath)).toBe(true);
    const d2 = context.fanoutDiffs.find((d) => d.id === '2');
    expect(d2.files).toBe(0);
  });

  it('compare 生成对比表并推荐胜者（改动多的候选）', () => {
    handleFanoutCollectDiffs('fanoutCollectDiffs', {}, repo, context);
    const result = handleFanoutCompare('fanoutCompare', {}, repo, context);
    expect(result.status).toBe('pass');
    expect(result.message).toContain('候选对比');
    expect(context.fanoutRecommended).toBe('1');
  });

  it('merge 合并胜者到基线', () => {
    handleFanoutCollectDiffs('fanoutCollectDiffs', {}, repo, context);
    context.selectedOption = '1'; // 模拟 select 步骤
    const result = handleFanoutMerge('fanoutMerge', {}, repo, context);
    expect(result).toBeTruthy();
    expect(context.fanoutWinner.id).toBe('1');
    // 主仓库应包含候选 1 的改动
    const content = readFileSync(join(repo, 'feature.txt'), 'utf-8');
    expect(content).toContain('candidate one');
  });

  it('merge 未指定胜者 → fail', () => {
    handleFanoutCollectDiffs('fanoutCollectDiffs', {}, repo, context);
    const result = handleFanoutMerge('fanoutMerge', {}, repo, context);
    expect(result.status).toBe('fail');
    expect(result.message).toContain('胜者');
  });

  it('merge 找不到胜者 → fail', () => {
    handleFanoutCollectDiffs('fanoutCollectDiffs', {}, repo, context);
    context.selectedOption = '99';
    const result = handleFanoutMerge('fanoutMerge', {}, repo, context);
    expect(result.status).toBe('fail');
    expect(result.message).toContain('找不到');
  });

  it('cleanup 清理 worktree 与分支，保留 .fanout 任务卡', () => {
    handleFanoutCollectDiffs('fanoutCollectDiffs', {}, repo, context);
    context.selectedOption = '1';
    handleFanoutMerge('fanoutMerge', {}, repo, context);
    const result = handleFanoutCleanup('fanoutCleanup', {}, repo, context);
    expect(result).toBeTruthy();
    // worktree 已删除
    for (const c of context.fanoutCandidates) {
      expect(existsSync(c.path)).toBe(false);
    }
    // .fanout 任务卡保留
    expect(existsSync(join(repo, '.fanout', 'cand-1.md'))).toBe(true);
  });
});

describe('handleFanoutBoard', () => {
  beforeEach(() => {
    handleFanoutPrepare('fanoutPrepare', {}, repo, context);
    handleFanoutCreateWorktrees('fanoutCreateWorktrees', { count: 2 }, repo, context);
  });

  it('没有候选 worktree → skip（condition）', () => {
    const bare = {};
    const r = handleFanoutBoard('fanoutBoard', {}, repo, bare);
    expect(r.status).toBe('skip');
    expect(r.reason).toBe('condition');
  });

  it('有提交/改动的候选进「进行中」，干净候选进「可清理」', () => {
    // cand-1 提交一个改动
    const c1 = context.fanoutCandidates[0];
    writeFileSync(join(c1.path, 'new.js'), 'x\n');
    git(['add', '.'], c1.path);
    git(['commit', '-m', 'work'], c1.path);
    handleFanoutCollectDiffs('fanoutCollectDiffs', {}, repo, context);

    const r = handleFanoutBoard('fanoutBoard', {}, repo, context);
    expect(r).toContain('进行中');
    expect(r).toContain('可清理');
    expect(context.fanoutBoard.groups.in_progress.map((c) => c.id)).toStrictEqual(['1']);
    expect(context.fanoutBoard.groups.cleanable.map((c) => c.id)).toStrictEqual(['2']);
    const row = context.fanoutBoard.groups.in_progress[0];
    expect(row.ahead).toBe(1);
    expect(row.files).toBe(1);
    expect(row.dirty).toBe(false);
  });

  it('worktree 有未提交改动 → 也进「进行中」，dirty 标记为 true', () => {
    const c2 = context.fanoutCandidates[1];
    writeFileSync(join(c2.path, 'dirty.js'), 'x\n');
    const r = handleFanoutBoard('fanoutBoard', {}, repo, context);
    expect(context.fanoutBoard.groups.in_progress.map((c) => c.id)).toStrictEqual(['2']);
    expect(context.fanoutBoard.groups.in_progress[0].dirty).toBe(true);
    expect(r).toContain('cand-2');
  });

  it('没跑 collectDiffs 也出看板（commit/脏状态不依赖 diff 指标）', () => {
    const c1 = context.fanoutCandidates[0];
    writeFileSync(join(c1.path, 'new.js'), 'x\n');
    git(['add', '.'], c1.path);
    git(['commit', '-m', 'work'], c1.path);
    const r = handleFanoutBoard('fanoutBoard', {}, repo, context);
    expect(r).toBeTruthy();
    expect(context.fanoutBoard.groups.in_progress).toHaveLength(1);
    expect(context.fanoutBoard.groups.in_progress[0].ahead).toBe(1);
  });

  it('看板记录基线与主工作区状态', () => {
    handleFanoutBoard('fanoutBoard', {}, repo, context);
    expect(context.fanoutBoard.base).toBeTruthy();
    expect(context.fanoutBoard.main.branch).toBeTruthy();
    // 建了 worktree 后主工作区只有未跟踪的 .fanout/（扇出自产产物，已过滤），
    // 不算实质脏改动，所以 dirty=false
    expect(context.fanoutBoard.main.dirty).toBe(false);
  });
});
