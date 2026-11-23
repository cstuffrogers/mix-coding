# Vendored skills（第三方技能落地记录）

三条互不相干的许可线，别混：

- **Trail of Bits 四个**（`property-based-testing` / `variant-analysis` / `sharp-edges` / `insecure-defaults`）—— **CC BY-SA 4.0**
- **`landing-page-design`** —— **MIT**（elayadesign/ai-design-skills）
- **`awesome-skills/mobile-app-design`** —— **无 LICENSE**，因此**一个字的原文都没 vendor**，
  只在本仓库措辞下重写了判据（见文末「设计侧：mobile-app-design」）

Four skills from [trailofbits/skills](https://github.com/trailofbits/skills) are
vendored under `.claude/skills/`. They fill the **logic / IO** detection
dimension that static analyzers cannot cover — see
[tool-versions.md](./tool-versions.md) §3.1.

| Skill | Dimension | Wired into |
|---|---|---|
| `property-based-testing` | Logic — writes/reviews property tests (Hypothesis, fast-check, proptest, jqwik, Echidna, Medusa) | `setup` 2.35 (after the executable `propertyTestScout` step) |
| `variant-analysis` | IO — after one confirmed bug, hunt the same pattern repository-wide | `review` 4.62 (after semgrep) |
| `sharp-edges` | IO — error-prone APIs, dangerous config surfaces, 12-language footgun table | `review` 4.63 |
| `insecure-defaults` | IO — fallback secrets, seeded credentials, fail-open switches, weak crypto, permissive access, debug leakage (6 grep-ready seed sets) | `review` 4.61 (deterministic scan) → 4.64 (skill) |

## Why these four

The project already had three of the four dimensions:

- **Static analysis** — `semgrep` with the offline rule pack (`review` 4.6)
- **Runtime property testing** — `propertyTestScout` (`setup` 2.3)
- **Runtime mutation testing** — `stryker` (`qa` 6.5)

## `insecure-defaults`: from prompt to deterministic detector

A skill is a prompt — non-deterministic, and it can only refute what it happens
to think of. `insecure-defaults` ships **6 machine-readable seed sets**
(`references/*.json`, grep `-E` syntax), so that half of it can be executed
deterministically. Two steps, in this order:

1. **`review` 4.61 `insecure-defaults-scan`** — `src/handlers/security/insecure-defaults.js`
   reads the seeds **from the vendored skill directory at runtime** (no copy in
   `src/`, so the two can never drift), compiles them with JS `RegExp`, scans the
   project source + config manifests (`.yml/.toml/.json/.tf/.env/Dockerfile/…`),
   applies a deterministic refutation pass, and emits **candidates** into
   `context.insecureDefaultsCandidates`. It also lands in the review report.
2. **`review` 4.64** — the skill then does what only an LLM can: read each
   candidate in context and decide with its Report when / Skip when rules.

Discipline that keeps the two steps honest:

- **Seed hit ≠ vulnerability.** Every message says 候选 and 需逐条证伪; the
  handler never emits 失败/阻断 for a candidate list (that wording would turn
  `detectHandlerFailure` into a merge block).
- **Seeds are compiled case-sensitively**, as `grep -E` does. Upstream lists
  `md5|MD5` and `(True|true|1)` — enumerating both cases is the proof that `/i`
  is wrong. Compiling with `/i` made `let hasVerify = false` match the fail-open
  seed; on this repository it was the difference between 28 candidates and 1.
- **POSIX classes inside a character class** (`[^:@[:space:]]`) must be translated
  structurally, not by string replacement — naive replacement yields
  `[^:@[\s]]`, which requires a literal `]` and silently never matches.
- **Deterministic refutation** runs before anything is reported: whole-line
  comments, docs/vendor/test paths (reversed for `scope: tests`), template
  interpolation (`${…}`, `#{…}`), rule-definition lines, object-field
  assignments (vs config keys), hex colors / escape sequences, standard file
  modes (755/644 …), plus per-category rules (non-secret env suffixes like
  `PORT`/`TMPDIR`, path-like fallbacks, placeholder credentials, role keys whose
  value is not a known default, checksum/temp-filename `md5`, `0.0.0.0` bind vs
  CIDR `0.0.0.0/0`, log sinks for stack traces).
- **Zero scanned files is a failure**, same as semgrep (`assertSources`); a
  missing rule corpus is a `noop` (`未找到`).

Known recall limit (upstream seed shape, not a bug here): `tls_verify: false` in
YAML is not matched by the fail-open seeds, which expect `TLS_VERIFY = false` or
`verify = False`. That is exactly what step 4.64 exists for.

Trail of Bits splits their own marketplace the same way
(`static-analysis`, `property-based-testing`, `mutation-testing`,
`dimensional-analysis`), which independently confirms the split. What was
missing on the LLM-review side was *method*: the vendored skills carry
catalogues and refutation rules that this repo did not have — 9 property
categories plus the two "asserts nothing" fake-test shapes, and per-category
**Report when / Skip when** rules for insecure defaults.

These are prompts, not engines. They never replace semgrep: an LLM pass can miss
and can hallucinate, semgrep is deterministic in two seconds. They sit at the
same layer as the existing `sec-bug-hunt` / `mp-review` / `review-checklist`
skills.

## License（以下为 Trail of Bits 四个）

**CC BY-SA 4.0**, © Trail of Bits. These files are **not** covered by this
repository's Elastic License 2.0. Each directory carries a `NOTICE.md` with the
upstream path, fetch date, per-file SHA-256, and whether the file is verbatim or
adapted. Only `insecure-defaults/SKILL.md` is adapted — upstream drives it
through a Claude-plugin `Workflow` tool and `${CLAUDE_PLUGIN_ROOT}`, neither of
which exists here, so the same method was rewritten against Grep/Read.

Treat the CC BY-SA boundary as load-bearing: do not present these directories as
Elastic-licensed. `skill-runner.test.js` asserts each `NOTICE.md` still states
the CC BY-SA terms.

## Updating

`github.com` is unreachable from this host, but jsDelivr proxies the same
repository content:

```
https://cdn.jsdelivr.net/gh/trailofbits/skills@main/plugins/<plugin>/skills/<plugin>/SKILL.md
```

Pin nothing at `@main` if you care about reproducibility — record the fetch date
and file hashes in `NOTICE.md` (the generator does this automatically). Skills
reference sibling `.md` files; copy every reference and keep the relative layout,
otherwise links dangle. `.claude/skills/*` has no dangling-link allowance: the
test suite fails if a reference is missing.

## 设计侧：`landing-page-design`（MIT，另一条许可线）

前端工作流里唯一一个「既管结构又管数值」的设计技能，来自
[elayadesign/ai-design-skills](https://github.com/elayadesign/ai-design-skills)
（commit `ded7efc`，**MIT**，作者 Elaya；其内容部分改编自 MIT 的
[Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill)，署名在上游 SKILL.md
的 Credits 段）。

| 层 | 内容 | 接进哪里 |
|---|---|---|
| Part A | intake 问题 → 页面结构 → 版式选择（A/B/C/D）→ 转化规则 → 文案公式 → 构建顺序 → SEO/AEO → 8 个坑 | `ui-polish` **0.07** |
| Part B | 字体/字号刻度吸附/间距表/嵌套圆角公式/边框与背景/hero 680px/图标/动效曲线/内容真实感/状态集/交付要求（B10）/tagline reveal（B11） | `ui-polish` **0.07** |
| Quick checklist + B10 | 交付前逐条核对（首屏不抢 CTA、字号全落刻度、无单边边框与背景渐变、404/法务/meta/alt…） | `ui-polish` **9.53** |

两步都挂在 `landing_page && landing_page_design_available`：这个模式**默认不开**。
它和已有四个设计技能（`web-design-engineer` 的 oklch 基线、`impeccable` 的 27 条反
AI 模式、`awesome-design-md` 的 5 品牌预设、Liquid Glass 主题）在同一批维度上给值，
上游原文是「this file wins，任何时候都先查它」——直接用会把这些预设整套压掉。

所以 vendored 副本做了两处、且**只有**两处改动（`NOTICE.md` 里逐条列全）：

1. frontmatter `description` 收窄成「构建/审查落地页时使用」；
2. 文末追加「本项目集成约定」附录，给出五方冲突的裁决顺序：用户当轮明说的 > 落地页
   专项数值 > 品牌预设（调色板/字体/材质）> `impeccable`（只保留批判职责）> 禁止项。

正文（Part A / Part B / Output format / Quick checklist / Credits）逐字节未改，
`skill-runner.test.js` 断言：三件套（SKILL.md / NOTICE.md / LICENSE）都在、NOTICE 写的是
MIT 而不是 CC BY-SA、文末附录仍在、目录内无悬空链接、`invokeSkill` 能把清单载进
context。

```bash
# 取法（本机 github 时通时不通，jsDelivr 亦可）
git clone --depth 1 https://github.com/elayadesign/ai-design-skills.git /tmp/aids
# 上游 SKILL.md 是 LF；Windows clone 会是 CRLF，抄进来前统一成 LF
```

## 设计侧：`mobile-app-design`（无 LICENSE，未 vendor）

[awesome-skills/mobile-app-design](https://github.com/awesome-skills/mobile-app-design)
是移动端设计 Skill（iOS HIG / Material / RN / a11y / 性能 / 组件架构 / 库选型），
**单 commit、没有 LICENSE 文件**。所以这里只做一件事：**吸收判据，不搬原文**。

| 吸了什么 | 落到哪里 | 为什么放这儿 |
|---|---|---|
| 平台约定（iOS / Android / 跨平台 / Flutter 四行） | `.claude/skills/mobile-ui-review/SKILL.md` §Design Baseline | 仓库原本只有审查侧清单，没有「新画屏幕按什么做」的基线 |
| 数值口径表（触控 44pt/48dp、正文 16sp、标签 11pt、对比 4.5:1、tab 3-5、FAB 56dp） | 同上，且**只此一处定义** | 两个移动端技能会让数字双源真相（同 ADR-041 拒 vendor `ub-mode`） |
| 高频反例 8 条 | 同上 §高频反例 ❌/✅ | 审查时要能一眼定性，不靠通读 |
| 源码级性能反模式 | `.claude/agents/mobile-perf.md` + `.codex/agents/mobile-perf.toml` | 归 agent 判，**不进** `mobile-optimize` step 6（handler 只是 5 条固定打印，写进描述就是假绿） |

**没有带来的**：上游三个脚本（无障碍审计 / 触控尺寸校验 / 对比度计算）——仓库已有
axe-core MCP `a11y` + `pa11y-ci` + `web-design-guidelines`，再进 bash+python 双栈是净负担；
上游 Flutter 章节本就缺失，本项目在 Design Baseline 里自己补了一行。

接线：`/mobile-review` L3.5（`step 5.5`）把它当判据，`/ui-polish` `step 0.05` 命中
RN/Flutter/原生时改用它。决策与复核命令见 `DECISIONS.md` ADR-042。

## Where they load from

`invokeSkill` resolves a skill name through this chain, first hit wins
(`resolveSkillCandidates` in `src/handlers/skill-runner.js`):

1. `<target project>/.claude/skills/…` — project-local override
2. `<target project>/../.claude/skills/…` — legacy compatibility
3. `<package root>/../.claude/skills/…` — this repository (npm link flow)
4. `~/.mix-coding/.claude/skills/…` — global install (`install-global.sh` §6)
5. `<package root>/.claude/skills/…` — skills shipped inside the package

Steps 1–2 mean an analysed project can override any skill. Steps 3–5 are what
make the same scenes work from any directory.

## Discovery outside this repo

- **Claude Code** reads `.claude/skills/` directly.
- **pi / percho** discover from `.agents/skills/`, which is git-ignored and
  local-only. `scripts/pi-setup.sh` mirrors the vendored skills into it, so they
  appear in the skill list rather than only being reachable through
  `invokeSkill`.
- **`findResourceDir` 与 `resolveSkillCandidates` 看同一批目录**（`<project>/.claude`、
  `<project>/.agents`、`~/.mix-coding/.claude`、`~/.mix-coding`、包内）。条件与执行器
  一旦看不同目录，就会重演「条件恒假 → 步骤静默跳过，而下一条 invokeSkill 明明读得到
  文件」——`src/lib/paths.test.js` 锁这条不变式。
