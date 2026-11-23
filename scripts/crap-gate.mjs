#!/usr/bin/env node
/**
 * crap-gate.mjs — 函数级 CRAP 门禁（独立命令；判据与 /review 的 crap 步骤共用 lib）
 *
 * CRAP = CC² × (1 − coverage)³ + CC  （Alberto Savoia 的 CRAP 指数）
 *   CC       = 圈复杂度（tree-sitter 数分支）
 *   coverage = 函数被测试覆盖的比例
 *   CRAP>10 值得看、>30 复杂度高且测不足、1–5 低风险。
 *
 * 本命令用「基线回归」而非绝对值门禁：真覆盖率下全仓 454/1200 函数 CRAP>10，
 * 一次性全红会卡死。首次跑落基线（退出 0，只报告），之后只对「新增 / 超基线」报红。
 * /review 里勾选「CRAP 门禁」跑的是同一套判据（见 handlers/external-tool-checks.js handleCrap），
 * 差别只在于 /review 那步永远 warn、不阻断审查。
 *
 * 调用链（findCrapper / parseEdn / runCrapperEdn / evaluate …）只有一处实现：
 *   claude-scene/src/lib/crap-tool.js
 *
 * 用法：
 *   node scripts/crap-gate.mjs                   # 生成覆盖率 + 对比基线（无基线=落基线）
 *   node scripts/crap-gate.mjs --update-baseline # 重新落基线（有意改动/重构后）
 *   node scripts/crap-gate.mjs --no-coverage     # 只算复杂度（CRAP=N/A）
 *   node scripts/crap-gate.mjs --no-test         # 复用现有 lcov，不重跑测试（快）
 *   node scripts/crap-gate.mjs --top             # 按 CRAP 排序列最该重构的函数（/refactor 辅助）
 *   node scripts/crap-gate.mjs --threshold 15    # 基线写入/回归判定阈值（默认 10）
 *   node scripts/crap-gate.mjs --json            # 机器可读输出
 *
 * 依赖：crapper（Python，0BSD）。发现顺序见 lib/crap-tool.js findCrapper。
 * 基线文件：claude-scene/src/data/crap-baseline.json
 * 退出码：0 通过 / 1 有回归 / 2 环境缺失或覆盖率没生成
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CRAP_INSTALL_HINT,
  baselinePath,
  evaluate,
  findCrapper,
  loadBaseline,
  runCrapperEdn,
} from '../claude-scene/src/lib/crap-tool.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TARGET = join(ROOT, 'claude-scene'); // crapper 的 target 根
const LCOV = join(TARGET, 'coverage', 'lcov.info');
const BASELINE = baselinePath(TARGET);

const argv = process.argv.slice(2);
const has = (flag) => argv.includes(flag);
const optVal = (flag, def) => {
  const i = argv.indexOf(flag);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : def;
};

const UPDATE = has('--update-baseline');
const NO_COVERAGE = has('--no-coverage');
const NO_TEST = has('--no-test');
const AS_JSON = has('--json');
const TOP = has('--top');
const THRESHOLD = Number(optVal('--threshold', '10'));

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const color = (() => {
  const wrap = (code) => (s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : String(s));
  return { green: wrap('32'), red: wrap('31'), yellow: wrap('33'), cyan: wrap('36'), gray: wrap('90') };
})();

const die = (msg, code = 2) => {
  if (AS_JSON) process.stdout.write(JSON.stringify({ ok: false, exit: code, error: msg }, null, 2) + '\n');
  else process.stderr.write(`${color.red('✖')} ${msg}\n`);
  process.exit(code);
};

// 生成覆盖率（lcov）。crapper 的 --use-existing-coverage 吃这个文件。
function genCoverage() {
  process.stderr.write(`${color.cyan('▸')} 生成覆盖率（vitest v8 → lcov）…\n`);
  try {
    execSync(
      'npx --no-install vitest run --coverage --coverage.reporter=lcov ' +
        '--coverage.reportsDirectory=coverage --testTimeout=60000',
      { cwd: TARGET, stdio: 'pipe', shell: true, encoding: 'utf8', timeout: 900_000 }
    );
  } catch (e) {
    const tail = String((e.stdout || '') + (e.stderr || '')).split('\n').slice(-15).join('\n');
    die(`测试未全绿，覆盖率不可信 —— 先修测试再跑 CRAP 门禁。\n${tail}`);
  }
  if (!existsSync(LCOV)) die(`覆盖率没生成：${relative(ROOT, LCOV)} 不存在`);
}

function writeBaseline(entries) {
  const byEntry = {};
  for (const e of entries) if (e.crap != null && e.crap > THRESHOLD) byEntry[e.key] = Number(e.crap.toFixed(2));
  const data = {
    note:
      'CRAP 冻结基线：这批是「已接受、未修复」的高 CRAP 函数（历史债）。判据只有一处 —— ' +
      'scripts/crap-gate.mjs / lib/crap-tool.js（/review 的 crap 步骤共用）。' +
      '规则：只对「新增」或「超过本表分值」的函数报红，本表里的历史高分不挡路。' +
      '有意重构/降低覆盖后，按需 `npm run crap:update` 重落基线。键 = namespace.name，值 = CRAP 分。',
    tool: 'crapper',
    target: 'claude-scene',
    formula: 'CRAP = CC^2 * (1-coverage)^3 + CC',
    threshold: THRESHOLD,
    capturedAt: new Date().toISOString().slice(0, 10),
    total: entries.length,
    overThreshold: Object.keys(byEntry).length,
    byEntry,
  };
  mkdirSync(dirname(BASELINE), { recursive: true });
  writeFileSync(BASELINE, JSON.stringify(data, null, 2) + '\n');
  return data;
}

function fmt(rows, withReason) {
  const head = withReason ? ['CRAP', 'CC', 'Cov%', 'Function', '原因'] : ['CRAP', 'CC', 'Cov%', 'Function'];
  const body = rows.map((r) => {
    const base = [r.crap.toFixed(1), String(r.cc), r.cov == null ? 'N/A' : r.cov.toFixed(1), r.key];
    return withReason ? [...base, r.reason] : base;
  });
  const widths = head.map((h, i) => Math.max(h.length, ...body.map((b) => [...b[i]].length)));
  const line = (cells) => cells.map((c, i) => String(c).padEnd(widths[i])).join('  ');
  return [line(head), widths.map((w) => '-'.repeat(w)).join('  '), ...body.map(line)].join('\n');
}

function main() {
  const crap = findCrapper();
  if (!crap) die(CRAP_INSTALL_HINT);

  if (!NO_COVERAGE && !NO_TEST) genCoverage();
  if (!NO_COVERAGE && NO_TEST && !existsSync(LCOV)) {
    die(`--no-test 需要已有 lcov，但 ${relative(ROOT, LCOV)} 不存在 —— 去掉 --no-test 或先跑一次`);
  }

  let entries;
  try {
    entries = runCrapperEdn(crap, TARGET, { noCoverage: NO_COVERAGE, scanPath: 'src' });
  } catch (e) {
    die(e.message);
  }
  const baseline = loadBaseline(TARGET);

  // /refactor 辅助：按 CRAP 排序列最该重构的函数，绕过门禁。
  if (TOP) {
    const scored = entries.filter((e) => e.crap != null).sort((a, b) => b.crap - a.crap);
    const rows = scored.slice(0, 25);
    if (AS_JSON) {
      process.stdout.write(JSON.stringify({ ok: true, mode: 'top', rows }, null, 2) + '\n');
      return 0;
    }
    process.stdout.write(
      `${color.cyan('▸')} CRAP 重构优先级（最高 ${rows.length} 个，阈值 ${THRESHOLD}）\n` +
        `  CRAP>10: ${scored.filter((e) => e.crap > 10).length} / >30: ${scored.filter((e) => e.crap > 30).length}\n\n` +
        `${fmt(rows, false)}\n\n` +
        `  ${color.gray('建议：CRAP 高且 CC 高的先拆；cov=0 的先补测试往往性价比更高。')}\n`
    );
    return 0;
  }

  // 生成/更新基线（无基线且非 --no-coverage 时自动落基线）
  if (UPDATE || (!baseline && !NO_COVERAGE)) {
    const data = writeBaseline(entries);
    if (AS_JSON) {
      process.stdout.write(JSON.stringify({ ok: true, mode: 'baseline-written', ...data }, null, 2) + '\n');
    } else {
      process.stdout.write(
        `${color.green('✔')} 已落基线 ${relative(ROOT, BASELINE)}\n` +
          `  函数 ${data.total} 个，超阈值(${THRESHOLD})写入 ${data.overThreshold} 个\n` +
          `  以后新增/超基线的函数会被报红；历史债已豁免。\n`
      );
    }
    return 0;
  }

  if (NO_COVERAGE) {
    const ccSorted = [...entries].sort((a, b) => b.cc - a.cc);
    if (AS_JSON) {
      process.stdout.write(
        JSON.stringify({ ok: true, mode: 'no-coverage', total: entries.length, maxCC: ccSorted[0]?.cc ?? 0 }, null, 2) + '\n'
      );
    } else {
      process.stdout.write(
        `${color.yellow('•')} 无覆盖率模式：CRAP=N/A，只统计复杂度。函数 ${entries.length} 个，最高 CC=${ccSorted[0]?.cc ?? 0}\n` +
          `  CC≥10: ${entries.filter((e) => e.cc >= 10).length} / CC≥15: ${entries.filter((e) => e.cc >= 15).length}\n`
      );
    }
    return 0;
  }

  // enforce：对比基线
  const res = evaluate(entries, baseline, THRESHOLD);
  if (AS_JSON) {
    process.stdout.write(JSON.stringify({ ok: res.regressions.length === 0, mode: 'enforce', ...res }, null, 2) + '\n');
    return res.regressions.length === 0 ? 0 : 1;
  }

  process.stdout.write(
    `${color.cyan('▸')} CRAP 门禁（阈值 ${THRESHOLD}，基线 ${relative(ROOT, BASELINE)}）\n` +
      `  函数 ${res.total} 个（计分 ${res.scored}）：CRAP>10 ${res.over10} / >15 ${res.over15} / >30 ${res.over30}\n`
  );

  if (res.regressions.length === 0) {
    process.stdout.write(`${color.green('✔')} 无新增/超基线高 CRAP 函数 —— 通过\n`);
    return 0;
  }

  process.stdout.write(
    `\n${color.red('✖')} ${res.regressions.length} 个函数有 CRAP 回归（新增或超过基线）：\n\n` +
      `${fmt(res.regressions.slice(0, 20), true)}\n\n` +
      `  ${color.gray('修法：拆函数 / 补测试把 CRAP 压回阈值内；若确属有意，跑 npm run crap:update 重落基线。')}\n`
  );
  return 1;
}

process.exit(main());
