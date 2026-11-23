/**
 * crapper 调用链的唯一实现 —— 独立命令（scripts/crap-gate.mjs）和
 * /review 的 crap 步骤（handlers/external-tool-checks.js）都走这里，不各写一套。
 *
 * 为什么抽出：ADR-041 规定"CRAP 判据只有一处"。如果 script 与 handler 各拼一次
 * `python -m crapper` 的参数、各自解析 .metrics/crap.edn，两处会漂移（本项目反复
 * 踩过同类坑：同一个概念多份实现，各自跟自己自洽，整体对不上）。
 *
 * crapper 是 Python 包（0BSD，≥3.11）。这里只管"找到它、跑它、解析快照"，
 * 覆盖率的生成（vitest）留在调用方 —— script 需要它，handler 复用已有 lcov。
 */
import { existsSync, readFileSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';
import { spawnSync } from 'child_process';

export const CRAP_INSTALL_HINT = [
  '本机找不到 crapper（Python 包，0BSD 许可）。任选一种安装：',
  '  pipx install "git+https://github.com/unclebob/crapper"',
  '  uv tool install "git+https://github.com/unclebob/crapper"',
  '  (Windows) python -m venv ~/.mix-coding/venvs/crapper && ' +
    '~/.mix-coding/venvs/crapper/Scripts/python.exe -m pip install "git+https://github.com/unclebob/crapper"',
  '装好后重跑；或设 CRAPPER=可执行文件路径。',
].join('\n');

/**
 * 找到 crapper。返回 { cmd, args } 或 null（未安装）。
 * 顺序：$CRAPPER → PATH → ~/.mix-coding/venvs/crapper → python -m crapper → uvx。
 */
export function findCrapper() {
  if (process.env.CRAPPER) return { cmd: process.env.CRAPPER, args: [] };

  const which = process.platform === 'win32' ? 'where' : 'which';
  const onPath = spawnSync(which, ['crapper'], { encoding: 'utf8' });
  if (onPath.status === 0 && onPath.stdout.trim()) {
    return { cmd: onPath.stdout.trim().split(/\r?\n/)[0], args: [] };
  }

  const venv = join(homedir(), '.mix-coding', 'venvs', 'crapper');
  const exe = process.platform === 'win32'
    ? join(venv, 'Scripts', 'crapper.exe')
    : join(venv, 'bin', 'crapper');
  if (existsSync(exe)) return { cmd: exe, args: [] };

  const py = process.platform === 'win32' ? 'python' : 'python3';
  const probe = spawnSync(py, ['-c', 'import crapper'], { encoding: 'utf8' });
  if (probe.status === 0) return { cmd: py, args: ['-m', 'crapper'] };

  // eslint-disable-next-line sonarjs/no-os-command-from-path -- 探测工具是否安装，非用户输入
  const uvx = spawnSync('uvx', ['--version'], { encoding: 'utf8' });
  if (uvx.status === 0) {
    return { cmd: 'uvx', args: ['--from', 'git+https://github.com/unclebob/crapper', 'crapper'] };
  }

  return null;
}

/**
 * 解析 crapper 写出的 .metrics/crap.edn（单行 map 序列）。
 * {:name "x", :namespace "y", :complexity 3, :coverage 75.0, :crap 6.5}
 * 注意：`--no-coverage` 时 :coverage / :crap 都是 nil，这里如实映射成 null。
 */
export function parseEdn(text) {
  const re = /:name "([^"]*)", :namespace "([^"]*)", :complexity (\d+), :coverage ([^,]+), :crap ([^}\s]+)/g;
  const out = [];
  let m;
  while ((m = re.exec(text))) {
    const num = (s) => {
      s = s.trim();
      return s === 'nil' || s === 'N/A' ? null : Number(s);
    };
    out.push({
      name: m[1],
      namespace: m[2],
      key: `${m[2]}.${m[1]}`,
      cc: Number(m[3]),
      cov: num(m[4]),
      crap: num(m[5]),
    });
  }
  return out;
}

/**
 * 在 target 目录跑 crapper，返回解析后的函数条目数组。
 * @param {{cmd:string,args:string[]}} crap  findCrapper() 的返回
 * @param {string} target     要扫的目录（crapper 的 target 根）
 * @param {{noCoverage?:boolean, timeoutMs?:number}} opts
 * @throws 若没写出快照则抛错（调用方决定 skip/warn）
 */
export function runCrapperEdn(crap, target, { noCoverage = false, timeoutMs = 900_000, scanPath = '.' } = {}) {
  const edn = join(target, '.metrics', 'crap.edn');
  const args = [...crap.args];
  args.push(noCoverage ? '--no-coverage' : '--use-existing-coverage');
  args.push(scanPath);
  // Windows 控制台默认 GBK，crapper 输出含 ² 等字符会 UnicodeEncodeError —— 强制 UTF-8
  const env = { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' };
  const r = spawnSync(crap.cmd, args, { cwd: target, encoding: 'utf8', timeout: timeoutMs, env });
  if (!existsSync(edn)) {
    const detail = `${r.stdout || ''}${r.stderr || ''}`.trim();
    throw new Error(`crapper 没写出快照：${edn}${detail ? `\n${detail}` : ''}`);
  }
  const entries = parseEdn(readFileSync(edn, 'utf8'));
  if (entries.length === 0) throw new Error('.metrics/crap.edn 解析出 0 个函数 —— crapper 输出格式变了？');
  return entries;
}

/** .metrics/crap.edn 的落盘位置与清理（供调用方清中间产物） */
export function ednPath(target) {
  return join(target, '.metrics', 'crap.edn');
}

/** 基线文件位置（相对 target 的 src/data/crap-baseline.json） */
export function baselinePath(target) {
  return join(target, 'src', 'data', 'crap-baseline.json');
}

/**
 * 读基线；不存在返回 null。返回结构见 scripts/crap-gate.mjs 的 writeBaseline。
 */
export function loadBaseline(target) {
  try {
    return JSON.parse(readFileSync(baselinePath(target), 'utf8'));
  } catch {
    return null;
  }
}

/**
 * 对比基线：只对「阈值以上的新增 / 超基线」报回归。
 * @param {Array} entries  runCrapperEdn 结果
 * @param {object|null} baseline
 * @param {number} threshold  默认 10
 * @returns {{total,scored,over10,over15,over30,regressions}}
 */
export function evaluate(entries, baseline, threshold = 10) {
  const scored = entries.filter((e) => e.crap != null);
  const regressions = [];
  const base = baseline && baseline.byEntry ? baseline.byEntry : {};
  for (const e of scored) {
    if (e.crap <= threshold) continue;
    const b = base[e.key];
    if (b === undefined) {
      regressions.push({ ...e, reason: '新增高 CRAP' });
    } else if (e.crap > b + 0.01) {
      regressions.push({ ...e, reason: `超基线 ${b.toFixed(1)} → ${e.crap.toFixed(1)}`, baseline: b });
    }
  }
  const over = (t) => scored.filter((e) => e.crap > t).length;
  return {
    total: entries.length,
    scored: scored.length,
    over10: over(10),
    over15: over(15),
    over30: over(30),
    regressions: regressions.sort((a, b) => b.crap - a.crap),
  };
}
