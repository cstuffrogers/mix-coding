/**
 * 「旧命令表」的豁免规则 —— 一个概念只允许一份实现。
 *
 * 表头自己写着「旧命令 / 旧名 / old command」的表格，表里每一行都算已经交代清楚
 * （左边全是旧名，再逐行写「旧名：」是噪声）。只认表头：普通表格不豁免，散句也不豁免。
 *
 * 两个守卫都用它，因为「旧名可以在文档里出现」这件事只该有一个定义：
 *   · `commands/retired-commands.test.js` —— 活的文档不许把退役命令当现存命令
 *   · `commands/doc-claims.test.js` —— 被点名的 `/命令` 必须真存在，除非写明旧名
 *
 * @param {string[]} lines 文档按行切开（不含换行符）
 * @returns {Set<number>} 被豁免的行下标
 */
const LEGACY_HEADER = /旧命令|旧名|old command/iu;
const TABLE_SEPARATOR = /^\|[\s:|-]+\|$/u;

export function legacyRows(lines) {
  const marked = new Set();
  let header = null;
  let legacy = null;
  for (const [i, line] of lines.entries()) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) {
      header = null;
      legacy = null;
      continue;
    }
    if (TABLE_SEPARATOR.test(trimmed)) {
      legacy = header !== null && LEGACY_HEADER.test(header);
      header = null;
      continue;
    }
    if (legacy === null) {
      header = trimmed;
      continue;
    }
    if (legacy) marked.add(i);
  }
  return marked;
}
