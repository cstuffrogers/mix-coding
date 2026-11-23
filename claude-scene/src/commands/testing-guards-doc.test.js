import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * `docs/testing-guards.md` 讲的是「怎么确认脚下的绿色是真的」。
 *
 * 第四十八轮去核它时发现三处陈腐（都属于「写的时候对，之后没人回来核」）：
 *   · §7「当前基线（2026-06 记录）」写着 725 测试 / 64 文件 / 守卫 35 例 ——
 *     现场是 1582 / 126 / 39，翻了一倍多，那几个数字一个都没改过；
 *   · 同节的「`npx knip` 无 unused」—— 命令是真的（`claude-scene` 里装了 knip、也有 `knip.json`），
 *     但「无 unused」是当天的结果，写成常设结论就会过期；改成「给命令、不给结论」；
 *   · §1「第 2 节那 5 份」—— `test:guards` 一加文件，手写的条数就过期。
 *
 * 一份教人「别信假绿」的文档自己写着过期的绿，比不写更糟。所以这里守四条：
 *   ① §2 的表格 = `package.json` 的 `test:guards` 名单（真值只有脚本那一份），且文件都存在；
 *   ② 文档点名的 npm script / npx 可执行文件都真存在（两种包管理面的脚本都算：引擎的与仓库根的）；
 *   ③ 文档说的两个 `/review` 接入点（2.7 `detectorReport` / 2.68 询问 `withSweep`）真在场景 JSON 里；
 *   ④ 不许再写死测试例数（会过期又没人核 —— ADR-030）。要数字就现场取。
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const ENGINE = join(HERE, '..', '..');
const ROOT = join(ENGINE, '..');
const DOC = join(ROOT, 'docs', 'testing-guards.md');
const REVIEW_SCENE = join(ROOT, 'claude-scene', 'scenes', 'review.json');

const docLines = () => readFileSync(DOC, 'utf-8').split('\n');

const pkgJson = () => JSON.parse(readFileSync(join(ENGINE, 'package.json'), 'utf-8'));
const rootPkgJson = () => JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf-8'));

/** 两份 package.json 的 script 合并：文档里既有 `claude-scene/` 的，也有仓库根的（`scan:deadcode`）。 */
const allScripts = () => ({ ...pkgJson().scripts, ...rootPkgJson().scripts });

/** `test:guards` 真正要跑的测试文件 —— 「第 2 节有哪几份」的唯一真值。 */
function guardScriptFiles() {
  const script = pkgJson().scripts['test:guards'] ?? '';
  return script.split(/\s+/u).filter((token) => token.endsWith('.test.js'));
}

/** §2 表格里列的测试文件（第一列是 `src/…test.js`）。 */
function documentedGuardFiles(lines) {
  const start = lines.findIndex((line) => line.startsWith('## 2.'));
  expect(start, '文档里找不到第 2 节，解析失效').toBeGreaterThan(-1);
  const files = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('## ')) break;
    const cell = line.match(/^\|\s*`([^`]+\.test\.js)`/u);
    if (cell) files.push(cell[1]);
  }
  return files;
}

/** 文档里出现的 `npm test` / `npm run <x>` / `npx <bin>`。 */
function documentedCommands(text) {
  const npm = Array.from(text.matchAll(/`npm (?:run )?([a-z][a-z0-9:.-]*)`/gu), (m) => ({ kind: 'npm', name: m[1] }));
  const npx = Array.from(text.matchAll(/`npx ([a-z][a-z0-9:@/.-]*)`/gu), (m) => ({ kind: 'npx', name: m[1] }));
  return [...npm, ...npx];
}

/** 关键词前面紧跟数字（允许隔空格）→ 说明文档里又写死了数量。 */
function frozenCount(text, keyword) {
  let at = text.indexOf(keyword);
  while (at !== -1) {
    let i = at - 1;
    while (i >= 0 && text[i] === ' ') i -= 1;
    if (i >= 0 && text[i] >= '0' && text[i] <= '9') return true;
    at = text.indexOf(keyword, at + keyword.length);
  }
  return false;
}

describe('docs/testing-guards.md 说的必须是现场事实', () => {
  it('§2 的表格与 test:guards 名单是同一份，且文件都存在', () => {
    const script = guardScriptFiles();
    const documented = documentedGuardFiles(docLines());

    // 判据有效性：两边都读出来东西，否则「集合相同」毫无意义
    expect(script.length, 'test:guards 一个测试文件都没解析出来').toBeGreaterThan(2);
    expect(documented.length, '§2 表格一个文件都没解析出来').toBeGreaterThan(2);

    expect(documented, '文档列的守卫文件与 test:guards 名单不一致').toEqual(script);

    const missing = script.filter((rel) => !existsSync(join(ENGINE, rel)));
    expect(missing, '文档点名的守卫测试文件不存在').toEqual([]);
  });

  it('点名的 npm script / npx 可执行文件都真的存在', () => {
    const text = readFileSync(DOC, 'utf-8');
    const scripts = allScripts();
    const devDeps = new Set([
      ...Object.keys(pkgJson().dependencies ?? {}),
      ...Object.keys(pkgJson().devDependencies ?? {}),
      ...Object.keys(rootPkgJson().devDependencies ?? {}),
    ]);
    const commands = documentedCommands(text);
    expect(commands.length, '一个命令都没扫到 = 正则失效').toBeGreaterThan(3);

    const missing = commands
      .filter(({ kind, name }) => (kind === 'npm' ? !(name in scripts) : !devDeps.has(name)))
      .map(({ kind, name }) => (kind === 'npm' ? `npm run ${name}` : `npx ${name}`));
    expect(missing, '文档点名的命令不存在 —— 读者照抄会失败').toEqual([]);
  });

  it('/review 的 2.7 与 2.68 这两个接入点真的在场景 JSON 里', () => {
    const { flow } = JSON.parse(readFileSync(REVIEW_SCENE, 'utf-8'));
    expect(Array.isArray(flow), 'review.json 里没有 flow').toBe(true);

    const step27 = flow.find((step) => String(step.step) === '2.7');
    expect(step27?.action, '2.7 不再是 detectorReport，文档那段就过期了').toBe('detectorReport');

    const step268 = flow.find((step) => String(step.step) === '2.68');
    expect(step268?.action, '2.68 不再是 askUser，文档那段就过期了').toBe('askUser');
    expect(step268.params?.context_flag, '2.68 的旗标不是 withSweep').toBe('withSweep');
    expect(step268.params?.ask_even_in_auto, '2.68 不再在无 TTY 时也问，文档说「会先弹一问」就假了').toBe(true);
  });

  it('不再写死测试例数（要数字就现场取）', () => {
    const text = readFileSync(DOC, 'utf-8');
    const frozen = ['测试', '例', '个注入用例'].filter((keyword) => frozenCount(text, keyword));
    expect(frozen, '文档又把「N 测试 / N 例 / N 个注入用例」写成定值了（ADR-030）').toEqual([]);
    expect(text, '「N/M 个探测器有效」里的 M 被写成了定值 —— 探测器一加就过期').toContain('N/M');
  });
});
