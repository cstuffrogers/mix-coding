import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * 第四十四轮：`.gitignore` 说「每次 review 生成，不入库」，仓库里却躺着 4 份。
 *
 * 被跟踪的那 4 份是：一份 2026-06-29 的 review-reporter 报告（那次唯一的变更是删掉
 * 一个空的内存 JSON，10 项门禁全绿 —— 一份描述「删了一个空文件」的报告），
 * 三份 huashu 打分（分数每次跑都变，还有一份把「创新性 5/10」写成待修项）。
 * 它们描述的是**当时那一次运行**：既不能核（源已变），也不能用（没有结论留下来）。
 * 而 `.gitignore` 早就把整个目录声明成产物 —— 政策与仓库实际内容互相打脸。
 *
 * 判据：**gitignore 说「这是产物」的目录里，`git ls-files` 必须一份都没有。**
 * 手工 `git add -f` 一次就能破，所以这条必须有人盯着。
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');

// 「场景运行产物」区里的目录：.gitignore 第 130 行起那几个。
const ARTIFACT_DIRS = ['.claude/reviews/', '.claude/infographics/', '.claude/logs/', '.claude/memory/'];

function git(args) {
  // eslint-disable-next-line sonarjs/no-os-command-from-path -- 测试里固定调用 git
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf-8' });
}

function trackedUnder(dir) {
  return git(['ls-files', '--', dir]).split('\n').filter(Boolean);
}

describe('运行产物目录不许有文件入库', () => {
  for (const dir of ARTIFACT_DIRS) {
    it(`${dir} 里没有已跟踪文件`, () => {
      expect(trackedUnder(dir)).toStrictEqual([]);
    });

    it(`${dir} 确实被 gitignore 声明过（否则上面那条就失去了依据）`, () => {
      const ignore = readFileSync(join(ROOT, '.gitignore'), 'utf-8');
      expect(ignore.split('\n').map((line) => line.trim())).toContain(dir);
    });
  }

  it('判据本身是有效的：拿一个正常目录试，`git ls-files` 能列出东西来', () => {
    // 若 git 调用失败 / 参数不对，上面几条会「因为空而全绿」——这条防的就是那个假绿。
    expect(trackedUnder('claude-scene/src/handlers').length).toBeGreaterThan(10);
  });
});
