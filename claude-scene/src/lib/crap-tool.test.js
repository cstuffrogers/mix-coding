import { describe, it, expect, vi, afterEach } from 'vitest';

import { parseEdn, evaluate, findCrapper, baselinePath } from './crap-tool.js';

// 判据只有一处：lib/crap-tool.js。这里锁死它的纯逻辑（EDN 解析 + 基线回归判定），
// 防止「单独命令」与「/review 的 crap 步骤」共用的这套规则在重构时悄悄漂移。
// 不测 runCrapperEdn（真跑 crapper 的 IO 编排，靠集成验证），只测能被廉价证伪的核心。

describe('parseEdn — 解析 crapper 的 .metrics/crap.edn', () => {
  it('普通行：name/namespace/complexity/coverage/crap 全取到，key=namespace.name', () => {
    const text = '{:name "foo", :namespace "a.b", :complexity 7, :coverage 42.5, :crap 88.13}';
    expect(parseEdn(text)).toEqual([
      { name: 'foo', namespace: 'a.b', key: 'a.b.foo', cc: 7, cov: 42.5, crap: 88.13 },
    ]);
  });

  it('--no-coverage 行：coverage/crap 是 nil → 映射成 null（不猜 0）', () => {
    const [e] = parseEdn('{:name "bar", :namespace "x", :complexity 3, :coverage nil, :crap nil}');
    expect(e.cov).toBeNull();
    expect(e.crap).toBeNull();
    expect(e.key).toBe('x.bar');
  });

  it('多行 / 夹杂噪声：只抓格式匹配的行，不因一行坏掉就丢全部', () => {
    const text = [
      'random noise',
      '{:name "a", :namespace "n", :complexity 1, :coverage 0.0, :crap 2.0}',
      'more noise',
      '{:name "b", :namespace "n", :complexity 9, :coverage 100.0, :crap 9.0}',
    ].join('\n');
    expect(parseEdn(text).map((e) => e.key)).toEqual(['n.a', 'n.b']);
  });

  it('空输入 → 空数组', () => {
    expect(parseEdn('')).toEqual([]);
  });
});

describe('evaluate — 基线回归判定（只报「新增 / 超基线」，历史债豁免）', () => {
  const entry = (key, crap) => ({ key, name: key.split('.').pop(), namespace: key, cc: 1, cov: 0, crap });

  it('阈值以下一律不算回归（哪怕基线里没有）', () => {
    const res = evaluate([entry('a.f', 9)], { byEntry: {} }, 10);
    expect(res.regressions).toEqual([]);
  });

  it('阈值以上 + 基线里没有 → 「新增高 CRAP」', () => {
    const res = evaluate([entry('a.f', 40)], { byEntry: {} }, 10);
    expect(res.regressions).toHaveLength(1);
    expect(res.regressions[0].reason).toBe('新增高 CRAP');
  });

  it('等于基线 → 不报（容差 0.01，历史高分不挡路）', () => {
    const res = evaluate([entry('a.f', 40)], { byEntry: { 'a.f': 40 } }, 10);
    expect(res.regressions).toEqual([]);
  });

  it('超过基线 → 报「超基线」', () => {
    const res = evaluate([entry('a.f', 55)], { byEntry: { 'a.f': 40 } }, 10);
    expect(res.regressions).toHaveLength(1);
    expect(res.regressions[0].reason).toContain('超基线');
    expect(res.regressions[0].baseline).toBe(40);
  });

  it('低于基线的改善不报（允许重构把 CRAP 压下来）', () => {
    const res = evaluate([entry('a.f', 20)], { byEntry: { 'a.f': 40 } }, 10);
    expect(res.regressions).toEqual([]);
  });

  it('结果按 CRAP 降序（最该看的排前面）', () => {
    const res = evaluate(
      [entry('a.lo', 20), entry('a.hi', 90), entry('a.mid', 50)],
      { byEntry: {} },
      10
    );
    expect(res.regressions.map((r) => r.key)).toEqual(['a.hi', 'a.mid', 'a.lo']);
  });

  it('统计口径：total 含未计分（无覆盖率）函数，scored 只数有 CRAP 的', () => {
    const res = evaluate([entry('a.f', 40), { key: 'a.g', cc: 5, cov: null, crap: null }], { byEntry: {} }, 10);
    expect(res.total).toBe(2);
    expect(res.scored).toBe(1);
  });
});

describe('findCrapper — 发现顺序', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('$CRAPPER 环境变量优先（不在 PATH 上也认）', () => {
    vi.stubEnv('CRAPPER', '/custom/path/crapper');
    expect(findCrapper()).toEqual({ cmd: '/custom/path/crapper', args: [] });
  });
});

describe('baselinePath — 基线位置固定', () => {
  it('相对 target 落在 src/data/crap-baseline.json', () => {
    expect(baselinePath('/proj')).toMatch(/src[\\/]data[\\/]crap-baseline\.json$/);
  });
});
