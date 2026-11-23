import { describe, expect, it } from 'vitest';

import { legacyRows } from './legacy-table.js';

const rows = (lines) => [...legacyRows(lines)].sort((a, b) => a - b);

describe('旧命令表：只认表头，不认散句', () => {
  it('表头写「旧命令」的表格，整表都算交代清楚', () => {
    const doc = ['| 旧命令 | 现在用 |', '|--------|--------|', '| `/hunt` | `/review` |', '| `/audit` | `/review` |'];
    expect(rows(doc)).toEqual([2, 3]);
  });

  it('表头写「旧名 / old command」也算', () => {
    expect(rows(['| 旧名 | 新命令 |', '|---|---|', '| `/design` | `/ui-polish` |'])).toEqual([2]);
    expect(rows(['| Old command | Use |', '|---|---|', '| `/polish` | `/ui-polish` |'])).toEqual([2]);
  });

  it('普通表格不豁免（这一条是判据的有效性）', () => {
    expect(rows(['| Command | Purpose |', '|---|---|', '| `/hunt` | Security scan |'])).toEqual([]);
  });

  it('表格外的散句不豁免', () => {
    expect(rows(['先跑 `/hunt` 再继续'])).toEqual([]);
  });

  it('表格结束后再出现同名行，不算在表里', () => {
    const doc = ['| 旧命令 | 现在用 |', '|---|---|', '| `/hunt` | `/review` |', '', '裸写 `/hunt` 一行'];
    expect(rows(doc)).toEqual([2]);
  });

  it('分隔行之前的那些行只是表头候选，不会被豁免', () => {
    const doc = ['| 旧命令 | 现在用 |', '| `/hunt` | `/review` |', '|---|---|'];
    expect(rows(doc)).toEqual([]);
  });
});
