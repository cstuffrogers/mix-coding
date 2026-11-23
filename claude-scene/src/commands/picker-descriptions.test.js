import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
// 退役名单只留一份真值（在同步脚本里）：仓库里不许有它的提示词，老安装靠它清理。
import { RETIRED_PROMPTS } from '../../../scripts/sync-prompts.mjs';

/**
 * 第四十五轮：输入框里敲 `/` 弹出来的那行注释，是用户唯一会读到的说明。
 *
 * 改之前它长这样：
 *   - `.pi/prompts/*.md`（pi / percho 的 picker 就读这里）全是同一句英文
 *     「Run Mix-Coding System review workflow via scene engine」—— 33 条注释 33 个命令全一样，
 *     等于没写（用户看不出 /review 和 /refactor 的差别）。
 *   - `.claude/commands/new-project.md` 的注释 804 个字符，把 65 步工作流的每一步都塞进了
 *     「一句话说明」里；`ui-polish.md` 557 字符。picker 只显示一行，剩下全被截掉。
 *
 * 判据（这几条才是「注释有用」的可核形式）：
 *   ① 非空；
 *   ② 有中文 —— 一条纯英文注释给中文用户看等于没写；
 *   ③ 短：≤ 30 个字符（picker 一行装不下更多，写长了就是被截断的假信息）；
 *   ④ 退役命令**没有**提示词文件：提示词集合必须与场景集合一对一。一份 `analyze.md`
 *     就是一份还能被敲响的退役工作流，而且它占着 picker 的一行、让用户以为 `/analyze`
 *     还是个东西。清理老安装靠 `scripts/sync-prompts.mjs` 的 `RETIRED_PROMPTS`。
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');
const PI_PROMPTS = join(ROOT, '.pi', 'prompts');
const CLAUDE_COMMANDS = join(ROOT, '.claude', 'commands');

/** 一行注释的上限：picker 一行放不下更多，超了就是被截断的假信息。 */
const MAX_LEN = 30;


const CJK = /[\u4e00-\u9fa5]/;

function idsIn(dir) {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .map((name) => name.slice(0, -3))
    .sort();
}

/** frontmatter 里那行 `description:`（没有就返回 undefined —— 调用方要能区分「没写」和「空」）。 */
function descriptionOf(dir, id) {
  const lines = readFileSync(join(dir, `${id}.md`), 'utf-8').split('\n').map((line) => line.trim());
  if (lines[0] !== '---') return;
  const end = lines.findIndex((line, index) => index > 0 && line === '---');
  const head = lines.slice(1, end === -1 ? 1 : end);
  const hit = head.find((line) => line.startsWith('description:'));
  return hit?.slice('description:'.length).trim();
}

describe('picker 里那行注释（.pi/prompts 与 .claude/commands）', () => {
  for (const [label, dir] of [['.pi/prompts', PI_PROMPTS], ['.claude/commands', CLAUDE_COMMANDS]]) {
    const ids = idsIn(dir);

    it(`${label} 扫到了 25 份以上（路径写错时下面几条会「因为空而全绿」）`, () => {
      expect(ids.length).toBeGreaterThan(24);
    });

    it(`${label} 每条注释都写了、都有中文、都不超 ${MAX_LEN} 字`, () => {
      const offenders = [];
      for (const id of ids) {
        const desc = descriptionOf(dir, id);
        if (desc === undefined) offenders.push(`${id}: 没有 description`);
        else if (desc.trim() === '') offenders.push(`${id}: description 是空的`);
        else if (!CJK.test(desc)) offenders.push(`${id}: 没有中文 → ${desc}`);
        else if (desc.length > MAX_LEN) offenders.push(`${id}: ${desc.length} 字 > ${MAX_LEN} → ${desc}`);
      }
      expect(offenders).toEqual([]);
    });
  }

  it('退役命令没有提示词文件（提示词与场景一对一）', () => {
    const ids = idsIn(PI_PROMPTS);
    expect(RETIRED_PROMPTS.filter((id) => ids.includes(id)), '退役命令的提示词又回来了').toEqual([]);

    const scenes = new Set(
      readdirSync(join(ROOT, 'claude-scene', 'scenes'))
        .filter((name) => name.endsWith('.json'))
        .map((name) => name.slice(0, -5)),
    );
    expect(ids.filter((id) => !scenes.has(id)), '这些提示词没有对应的场景').toEqual([]);
  });

  it('两套注释不是同一句模板（否则等于没写）', () => {
    const piDesc = idsIn(PI_PROMPTS).map((id) => descriptionOf(PI_PROMPTS, id));
    expect(new Set(piDesc).size, `只有 ${new Set(piDesc).size} 种不同注释`).toBeGreaterThan(20);
  });
});
