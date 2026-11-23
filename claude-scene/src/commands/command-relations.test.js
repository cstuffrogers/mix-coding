import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * `.claude/commands/` 是「**场景的用法说明书**」，不是一批各自为政的独立命令。
 *
 * 三种关系，一种一个目录，错了都看得见：
 *
 *   1. **有场景**（26 个）：文件名必须就是场景 id —— 命令名 = 场景名，没有别名
 *      （`CLAUDE.md` 明写「命令名 = 场景名，一个场景一份，没有别名」）。
 *   2. **非场景入口**（`others` `docs` `report` `report-fix` `build`）：说明的是别的东西
 *      （工具菜单 / 文档生成器 / 报告 / 实现入口），刻意不是场景 —— 正文里必须**自称**非场景。
 *   3. **一个场景的子动作**（`loop-start` `loop-status`）：是 `loop` 场景的两个入口，
 *      自己不是场景，但必须指向一个**真的场景**。
 *
 * 取证（2026-10-31）：三类里，第二、三种关系一个字都没写在文件里 —— 六份命令
 * （`others` `docs` `report` `report-fix` `loop-start` `loop-status`）全都被当成「四不靠」。
 * 同一批顺手把 `build` 也交代清楚了：它描述的是 speckit 那套 skill 的实现流程，
 * 而那套 skill 已经全部退役（`retired-commands.test.js`），不写清楚就是让人照着跑
 * 一套已经不在的东西。
 *
 * 判据：**每一份命令文件都必须落在上面三类里，且三类各自的关系写在文件里**——
 * 不写清楚就当作第四类（幽灵），当场点名。`classify()` 认不出来就是认不出来，
 * 新增命令不许靠「改一下正则就过了」蒙混。
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');
const COMMANDS = join(ROOT, '.claude', 'commands');
const SCENES = join(ROOT, 'claude-scene', 'scenes');

/** 自称非场景入口的措辞。 */
const NON_SCENE_MARKER = /非场景入口|工具菜单入口|报告命令|文档生成器|独立于场景/;

/** 自称「某个场景的子动作」的措辞。 */
const SUBACTION_MARKER = /子动作|子命令/;

/** 四不靠命令。钉进去之后应该为空；非空就说明还有没交代清楚的命令。 */
const EXPECTED_GHOSTS = [];

function sceneIds() {
  return new Set(
    readdirSync(SCENES)
      .filter((f) => f.endsWith('.json'))
      .map((f) => f.slice(0, -'.json'.length)),
  );
}

/** 分类。认不出来就返回 '幽灵' —— 宁可红一次，也不要「看起来是命令」。 */
function classify(id, body, scenes) {
  if (scenes.has(id)) return '场景';
  if (NON_SCENE_MARKER.test(body)) return '非场景入口';
  if (SUBACTION_MARKER.test(body)) return '子动作';
  return '幽灵';
}

function commandIds() {
  return readdirSync(COMMANDS)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.slice(0, -'.md'.length))
    .sort();
}

describe('.claude/commands 每一份都必须是三种关系之一', () => {
  const scenes = sceneIds();
  const ids = commandIds();

  it('扫到 25 份以上（路径写错时下面会「因为空而全绿」）', () => {
    expect(scenes.size).toBeGreaterThanOrEqual(20);
    expect(ids.length).toBeGreaterThan(24);
  });

  it('每份命令都落在三类之一，幽灵只剩取证过的那几份', () => {
    const byKind = { 场景: [], 非场景入口: [], 子动作: [], 幽灵: [] };
    for (const id of ids) {
      const body = readFileSync(join(COMMANDS, `${id}.md`), 'utf-8');
      byKind[classify(id, body, scenes)].push(id);
    }
    expect(byKind.幽灵.sort(), '既没有场景、也没交代自己是非场景入口或子动作').toEqual(EXPECTED_GHOSTS);
    expect(byKind.场景.length).toBeGreaterThanOrEqual(20);
  });

  it('幽灵清单只许变少（新出现的四不靠命令要当场报，不能悄悄挪进清单）', () => {
    for (const id of EXPECTED_GHOSTS) expect(ids, `清单里的 ${id} 已经不存在了，从 EXPECTED_GHOSTS 划掉`).toContain(id);
  });

  it('自称子动作的，必须指向一个真实场景（场景名一改就成了孤儿）', () => {
    const orphans = [];
    for (const id of ids) {
      const body = readFileSync(join(COMMANDS, `${id}.md`), 'utf-8');
      if (!SUBACTION_MARKER.test(body)) continue;
      const mentioned = [...body.matchAll(/`?\/([a-z][a-z0-9-]{2,})`?/g)].map((m) => m[1]);
      const targets = [...new Set(mentioned)].filter((t) => t !== id);
      if (targets.every((t) => !scenes.has(t))) orphans.push(id);
    }
    expect(orphans, '自称子动作，却没提到任何一个真实场景的命令名').toEqual([]);
  });

  it('场景命令名 = 场景 id（没有别名、没有第二份）', () => {
    const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(duplicates, '同名命令出现了两次').toEqual([]);
    for (const id of ids) {
      if (!scenes.has(id)) continue;
      const head = readFileSync(join(COMMANDS, `${id}.md`), 'utf-8').split('\n').slice(0, 6).join('\n');
      const others = [...head.matchAll(/`?\/([a-z][a-z0-9-]{2,})`?/g)].map((m) => m[1]).filter((t) => t !== id);
      expect(others.filter((t) => scenes.has(t)), `${id}.md 的标题里出现了别的场景名`).toEqual([]);
    }
  });
});
