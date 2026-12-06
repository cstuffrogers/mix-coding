import { existsSync, mkdirSync, writeFileSync, rmSync } from 'fs';
import { join } from 'path';
import { spawn } from 'child_process';
import { safeExecFile } from '../lib/safe-exec.js';

/**
 * /fanout 场景 —— 参考 orca 的 worktree-per-agent 模型：
 *   为同一任务扇出 N 个候选，每个候选跑在独立 git worktree，子代理并行执行，
 *   量化比较候选 diff，合并胜者，清理其余 worktree。
 *
 * 设计取舍（轻量优先）：
 *   - worktree 创建 / diff 收集 / 比较 / 合并 / 清理都是确定性 git 操作，由 handler 做
 *   - 子代理派发两种模式：
 *       ① CLI spawn 模式（params/context.agent_cmd 提供）：用 spawn 在各 worktree
 *          真正并行跑 `<agent_cmd> -p <prompt>`，可脚本化（对标 orca「CLI 暴露应用本身」）
 *       ② 对话模式（无 agent_cmd）：生成任务卡，由外层 agent 用子代理工具在各 worktree
 *          派发，完成后再跑 collectDiffs
 *   - 状态通过 context 跨步骤传递（fanoutBase / fanoutCandidates / fanoutDiffs ...）
 */

const FANOOUT_DIR = '.fanout';

/** 执行 git 子命令，参数数组不经 shell，路径含空格也安全。失败抛错。 */
function runGit(args, cwd, opts = {}) {
  return safeExecFile('git', args, cwd, {
    encoding: 'utf-8',
    stdio: ['pipe', 'pipe', 'pipe'],
    ...opts,
  });
}

function firstLine(s) {
  return String(s).split('\n')[0].slice(0, 160);
}

/**
 * Step 0：校验目标路径是 git 仓库，确定基线分支，检查工作区状态。
 * worktree 基于「已提交」的基线创建，未提交改动不影响 worktree，但合并时可能冲突，故 warn。
 */
export function handleFanoutPrepare(_action, params, targetPath, context) {
  if (!targetPath || !existsSync(targetPath)) {
    return { status: 'fail', message: `目标路径不存在：${targetPath || '（空）'}` };
  }
  let base;
  try {
    runGit(['rev-parse', '--git-dir'], targetPath);
  } catch {
    return { status: 'fail', message: `目标路径不是 git 仓库：${targetPath}` };
  }
  base = params?.base_branch || runGit(['rev-parse', '--abbrev-ref', 'HEAD'], targetPath).trim();
  if (!base || base === 'HEAD') {
    return {
      status: 'fail',
      message: '无法确定基线分支（当前处于 detached HEAD），请用 base_branch 指定',
    };
  }
  const dirty = runGit(['status', '--porcelain'], targetPath).trim().length > 0;
  if (context) {
    context.fanoutBase = base;
    context.fanoutTarget = targetPath;
    context.fanoutDirty = dirty;
  }
  if (dirty) {
    return {
      status: 'warn',
      message: `工作区有未提交改动。worktree 基于已提交的 ${base} 创建，但合并胜者时可能冲突——建议先提交或暂存。基线：${base}。`,
    };
  }
  return { status: 'pass', message: `Fanout 就绪：git 仓库已确认，基线分支 ${base}` };
}

/**
 * Step 2：为每个候选创建独立 git worktree。
 * 用 `git worktree add <path> -B <branch> <base>`（-B 强制重置，避免上次残留分支冲突）。
 * 先 prune 清理已删 worktree 元数据，再删 .fanout 目录，保证干净起点。
 */
/**
 * 创建失败时回滚已创建的候选 worktree：删 worktree、删分支。
 * 单独抽出：主函数的认知复杂度来自这里嵌套的双重循环，抽走后主函数只做编排。
 */
function rollbackCandidates(candidates, targetPath) {
  for (const c of candidates) {
    try { runGit(['worktree', 'remove', '--force', c.path], targetPath); } catch { /* 已清理 */ }
    try { runGit(['branch', '-D', c.branch], targetPath); } catch { /* 可能未建 */ }
  }
}

export function handleFanoutCreateWorktrees(_action, params, targetPath, context) {
  const rawCount = params?.count || context?.fanoutCount || context?.asked_fanoutCount;
  const count = Math.max(1, Math.min(16, parseInt(rawCount, 10) || 3));
  const base = context?.fanoutBase || params?.base_branch || 'HEAD';
  const fanoutRoot = join(targetPath, FANOOUT_DIR);

  try {
    runGit(['worktree', 'prune'], targetPath);
  } catch { /* 忽略：prune 失败不影响后续 */ }
  if (existsSync(fanoutRoot)) rmSync(fanoutRoot, { recursive: true, force: true });
  mkdirSync(fanoutRoot, { recursive: true });

  const candidates = [];
  for (let i = 1; i <= count; i++) {
    const id = String(i);
    const wtPath = join(fanoutRoot, `cand-${id}`);
    const branch = `fanout/cand-${id}`;
    try {
      runGit(['worktree', 'add', wtPath, '-B', branch, base], targetPath);
    } catch (e) {
      // 回滚已创建的 worktree，避免残留
      rollbackCandidates(candidates, targetPath);
      return {
        status: 'fail',
        message: `创建候选 ${id} 的 worktree 失败：${firstLine(e.message)}${e.stderr ? `（${firstLine(e.stderr)}）` : ''}。已回滚已创建的 worktree。`,
      };
    }
    candidates.push({ id, path: wtPath, branch });
  }
  if (context) context.fanoutCandidates = candidates;
  const list = candidates.map((c) => `  • 候选 ${c.id} → ${c.branch}（${c.path}）`).join('\n');
  return `已创建 ${count} 个候选 worktree（基线 ${base}）：\n${list}`;
}

/**
 * Step 3：在每个 worktree 派发子代理执行同一任务。
 * - 有 agent_cmd：spawn 并行执行 `<agent_cmd> -p <prompt>`，等待全部完成（CLI 可脚本化模式）
 * - 无 agent_cmd：生成任务卡，返回清单，由外层 agent 用子代理工具派发（对话模式）
 */
export async function handleFanoutDispatch(_action, params, targetPath, context) {
  const prompt = params?.prompt || context?.prompt;
  if (!prompt) {
    return { status: 'fail', message: '缺少任务 prompt：在 /fanout 后提供任务描述，或通过 prompt 传入' };
  }
  const candidates = context?.fanoutCandidates || [];
  if (candidates.length === 0) {
    return { status: 'skip', reason: 'condition', message: '没有候选 worktree，跳过派发（先执行 fanoutCreateWorktrees）' };
  }
  const fanoutRoot = join(targetPath, FANOOUT_DIR);
  const agentCmd = params?.agent_cmd || context?.agent_cmd;

  // 为每个候选生成任务卡（含 prompt + worktree 路径 + 约束）
  const cards = [];
  for (const c of candidates) {
    const cardPath = join(fanoutRoot, `cand-${c.id}.md`);
    writeFileSync(
      cardPath,
      [
        `# 候选 ${c.id} 任务卡`,
        `- worktree: ${c.path}`,
        `- branch: ${c.branch}`,
        `- 基线: ${context?.fanoutBase || 'HEAD'}`,
        '',
        '## 任务',
        prompt,
        '',
        '## 约束',
        '- 仅在本 worktree 内工作，不要切换到其他 worktree',
        '- 完成后提交（commit），不要 push',
        '- 保持与基线一致的代码风格与测试规范',
      ].join('\n'),
      'utf-8',
    );
    cards.push({ id: c.id, cardPath, path: c.path, branch: c.branch });
  }
  if (context) context.fanoutDispatched = cards;

  if (agentCmd) {
    // CLI spawn 模式：真正并行
    const results = await Promise.all(candidates.map((c) => spawnAgent(agentCmd, prompt, c.path, c.id)));
    if (context) context.fanoutDispatchResults = results;
    const failed = results.filter((r) => !r.ok);
    if (failed.length > 0) {
      const detail = failed.map((r) => `候选 ${r.id}: ${r.error}`).join('；');
      return {
        status: 'warn',
        message: `已用「${agentCmd}」并行派发 ${candidates.length} 个候选，部分失败：${detail}。任务卡已生成，可手动续跑后 collectDiffs。`,
      };
    }
    return `已用 CLI「${agentCmd}」并行派发 ${candidates.length} 个候选子代理，全部完成。任务卡见 ${FANOOUT_DIR}/cand-*.md`;
  }

  // 对话模式：生成任务卡，交由外层 agent 派发
  const list = cards.map((c) => `  • 候选 ${c.id}：在 ${c.path} 派发子代理执行任务`).join('\n');
  return {
    status: 'pass',
    message:
      `已生成 ${cards.length} 张任务卡（${FANOOUT_DIR}/cand-*.md）。` +
      `请用子代理工具（Task/subagent）在各 worktree 并行派发执行同一任务：\n${list}\n` +
      `子代理完成后，继续 fanoutCollectDiffs 收集候选 diff。`,
  };
}

/** 在指定 worktree spawn 一个子代理执行 prompt，返回执行结果。 */
function spawnAgent(agentCmd, prompt, cwd, id) {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let done = false;
    const finish = (result) => {
      if (done) return;
      done = true;
      resolve({ id, ...result });
    };
    const child = spawn(agentCmd, ['-p', prompt], { cwd, shell: false });
    child.stdout?.on('data', (d) => { stdout += d; });
    child.stderr?.on('data', (d) => { stderr += d; });
    child.on('error', (err) => finish({ ok: false, error: err.message }));
    child.on('close', (code) =>
      finish({
        ok: code === 0,
        code,
        stdout: stdout.slice(-200),
        stderr: stderr.slice(-200),
      }),
    );
  });
}

/**
 * Step 4：收集每个候选的 diff 与量化指标（文件数 / 行数）。
 * `git diff <base>` 在 worktree 内执行，产出候选的全部改动。
 */
export function handleFanoutCollectDiffs(_action, _params, targetPath, context) {
  const candidates = context?.fanoutCandidates || [];
  if (candidates.length === 0) {
    return { status: 'skip', reason: 'condition', message: '没有候选 worktree，跳过 diff 收集' };
  }
  const base = context?.fanoutBase;
  const fanoutRoot = join(targetPath, FANOOUT_DIR);
  const diffs = [];
  for (const c of candidates) {
    let files = 0;
    let lines = 0;
    try {
      const numstat = runGit(['diff', '--numstat', base], c.path).trim();
      if (numstat) {
        const rows = numstat.split('\n').filter(Boolean);
        files = rows.length;
        for (const row of rows) {
          const [add, del] = row.split('\t');
          lines += (parseInt(add, 10) || 0) + (parseInt(del, 10) || 0);
        }
      }
    } catch { /* numstat 失败则按 0 计 */ }

    const diffPath = join(fanoutRoot, `cand-${c.id}.diff`);
    let diffContent;
    try {
      diffContent = runGit(['diff', '--binary', base], c.path);
    } catch (e) {
      diffContent = `（diff 生成失败：${firstLine(e.message)}）`;
    }
    writeFileSync(diffPath, diffContent, 'utf-8');
    diffs.push({ id: c.id, branch: c.branch, files, lines, diffPath });
  }
  if (context) context.fanoutDiffs = diffs;
  const summary = diffs.map((d) => `  • 候选 ${d.id}：${d.files} 文件 / ${d.lines} 行（cand-${d.id}.diff）`).join('\n');
  return `已收集 ${diffs.length} 个候选的 diff：\n${summary}`;
}

/**
 * Step 4.5：分支看板（借 oil-dev-skills/oil-govern branch-board 手法）。
 * 汇总每个候选的 worktree/分支实况——相对基线提交数、未提交改动、diff 规模——
 * 按「进行中 / 可清理」分组，给用户选胜者的决策依据。纯信息性输出，不阻塞后续比较。
 */
export function handleFanoutBoard(_action, _params, targetPath, context) {
  const candidates = context?.fanoutCandidates || [];
  if (candidates.length === 0) {
    return { status: 'skip', reason: 'condition', message: '没有候选 worktree，跳过分支看板（先执行 fanoutCreateWorktrees）' };
  }
  const base = context?.fanoutBase;
  const baseRef = base || 'HEAD';
  const diffs = new Map((context?.fanoutDiffs || []).map((d) => [d.id, d]));

  const rows = candidates.map((c) => {
    let ahead = 0;
    try {
      ahead = parseInt(runGit(['rev-list', '--count', `${baseRef}..${c.branch}`], targetPath).trim(), 10) || 0;
    } catch { /* 数不出来按 0 计，不挡看板 */ }
    let dirty = false;
    try {
      dirty = runGit(['status', '--porcelain'], c.path).trim().length > 0;
    } catch { /* 读不到状态按干净计 */ }
    const d = diffs.get(c.id);
    const files = d?.files ?? null;
    const lines = d?.lines ?? null;
    // 进行中判据：有提交、有未提交改动、或（已收集 diff 且规模非零）三者任一
    const inProgress = ahead > 0 || dirty || (files !== null && files > 0);
    return { id: c.id, branch: c.branch, path: c.path, ahead, dirty, files, lines, inProgress };
  });

  const groups = {
    in_progress: rows.filter((r) => r.inProgress),
    cleanable: rows.filter((r) => !r.inProgress),
  };

  let mainBranch = '未知';
  let mainDirty = false;
  try {
    mainBranch = runGit(['rev-parse', '--abbrev-ref', 'HEAD'], targetPath).trim();
  } catch { /* 保留默认 */ }
  try {
    // .fanout/ 是扇出自产的未跟踪产物，不算主工作区的实质脏改动，过滤掉
    const porcelain = runGit(['status', '--porcelain'], targetPath);
    mainDirty = porcelain.split('\n').some((line) => {
      if (!line.trim()) return false; // porcelain 末尾空行不算改动
      const f = line.slice(3).trim();
      return f !== '.fanout' && !f.startsWith('.fanout/');
    });
  } catch { /* 保留默认 */ }

  if (context) {
    context.fanoutBoard = {
      base: baseRef,
      main: { branch: mainBranch, dirty: mainDirty },
      groups: {
        in_progress: groups.in_progress.map((c) => pickRow(c)),
        cleanable: groups.cleanable.map((c) => pickRow(c)),
      },
    };
  }

  const renderRow = (r) => {
    const state = r.ahead > 0 ? `领先基线 ${r.ahead} 个提交` : '未领先基线';
    const parts = [`  • 候选 ${r.id} · ${r.branch}`, `    - 状态：${state}${r.dirty ? '，worktree 有未提交改动' : ''}`];
    if (r.files !== null) parts.push(`    - 改动：${r.files} 文件 / ${r.lines} 行`);
    return parts.join('\n');
  };

  return [
    `**分支看板**（基线 ${baseRef}；主工作区在 ${mainBranch}${mainDirty ? '，有未提交改动' : ''}）`,
    `### 进行中（${groups.in_progress.length}）`,
    groups.in_progress.length ? groups.in_progress.map((r) => renderRow(r)).join('\n') : '（无）',
    `### 可清理（${groups.cleanable.length}）`,
    groups.cleanable.length ? groups.cleanable.map((r) => renderRow(r)).join('\n') : '（无）',
  ].join('\n');
}

/** 看板行只保留决策所需字段（去掉 inProgress 标记） */
function pickRow({ id, branch, path, ahead, dirty, files, lines }) {
  return { id, branch, path, ahead, dirty, files, lines };
}

/**
 * Step 5：量化比较候选 diff，生成对比表，给出推荐胜者。
 * 推荐策略：非零改动中行数最多者（覆盖最全）；全为零则取首个。
 */
export function handleFanoutCompare(_action, _params, _targetPath, context) {
  const diffs = context?.fanoutDiffs || [];
  if (diffs.length === 0) {
    return { status: 'skip', reason: 'condition', message: '没有候选 diff，跳过比较' };
  }
  const rows = diffs.map((d) => `| 候选 ${d.id} | ${d.files} | ${d.lines} | ${d.branch} |`);
  const table = [
    '候选对比：',
    '| 候选 | 文件数 | 行数 | 分支 |',
    '|---|---|---|---|',
    ...rows,
  ].join('\n');

  const nonZero = diffs.filter((d) => d.lines > 0);
  let recommended = diffs[0].id;
  let maxLines = -1;
  for (const d of nonZero) {
    if (d.lines > maxLines) {
      maxLines = d.lines;
      recommended = d.id;
    }
  }
  if (context) context.fanoutRecommended = recommended;
  return {
    status: 'pass',
    message: `${table}\n推荐胜者：候选 ${recommended}（覆盖最全）。请用 --choice <编号> 指定最终胜者。`,
  };
}

/**
 * Step 7：合并胜者分支到基线（主工作区）。
 * 胜者由场景 select 步骤的 --choice 指定，存 context.selectedOption。
 */
export function handleFanoutMerge(_action, _params, targetPath, context) {
  const candidates = context?.fanoutCandidates || [];
  const winner = context?.selectedOption;
  if (!winner) {
    return { status: 'fail', message: '未指定胜者：用 --choice <编号> 指定，或交互选择' };
  }
  const w = candidates.find((c) => c.id === String(winner) || c.branch === String(winner));
  if (!w) {
    return {
      status: 'fail',
      message: `找不到胜者候选「${winner}」，可用：${candidates.map((c) => c.id).join(' / ')}`,
    };
  }
  try {
    runGit(['merge', w.branch, '--no-ff', '-m', `fanout: merge winner ${w.id}`], targetPath);
  } catch (e) {
    const err = String(e.message);
    if (err.includes('conflict') || err.includes('CONFLICT') || err.includes('自动合并失败')) {
      return {
        status: 'fail',
        message: `合并候选 ${w.id} 出现冲突，请在主工作区手动解决后继续。冲突信息：${firstLine(err)}`,
      };
    }
    return { status: 'fail', message: `合并候选 ${w.id} 失败：${firstLine(err)}` };
  }
  if (context) context.fanoutWinner = w;
  return `已合并胜者候选 ${w.id}（${w.branch}）到 ${context?.fanoutBase || '当前分支'}`;
}

/**
 * Step 8：清理所有候选 worktree 与分支（胜者已合并，其余放弃）。
 * `git worktree remove --force` + `git branch -D`，保留 .fanout 下的任务卡与 diff 供复盘。
 */
export function handleFanoutCleanup(_action, _params, targetPath, context) {
  const candidates = context?.fanoutCandidates || [];
  const removed = [];
  for (const c of candidates) {
    try {
      runGit(['worktree', 'remove', '--force', c.path], targetPath);
      removed.push(`worktree ${c.id}`);
    } catch { /* 可能已被删 */ }
    try {
      runGit(['branch', '-D', c.branch], targetPath);
      removed.push(`branch ${c.branch}`);
    } catch { /* 可能已合并自动删 */ }
  }
  if (context) context.fanoutCleaned = removed;
  return `已清理 ${removed.length} 项（worktree + 分支），.fanout 任务卡与 diff 已保留供复盘`;
}
