# Mix-Coding System — Architectural Decisions

> 记录所有架构决策，便于后续 Agent 会话理解设计意图。
> 基于 ADR (Architecture Decision Records) 实践。

---

## ADR-001: 三层架构 + Scene 引擎

**Status**: ACCEPTED
**Date**: 2026-06-01
**Decided By**: System Architect

### Context

需要一种可扩展的架构来支持多种 AI 编码场景（新项目、功能开发、bug 修复、代码审查、重构、设计等），
同时保持代码库的可维护性和工具间的零冲突。

### Decision

采用三层架构：
- **交互层**: Scene 引擎 + CLI 命令路由
- **能力层**: 独立 Service (MemoryService, ReviewEngine, TestEngine, DesignService, OpenDiggerService)
- **运行时层**: AI 模型 + MCP 服务器 + 工具链

每个场景由独立的 JSON 文件定义，通过 `node src/index.js start <scene>` 触发。

### Consequences

- 正向: 场景之间完全隔离，添加新场景不修改现有代码
- 正向: 工具命名前缀机制 (memory-*, review-*) 防止命名冲突
- 负向: 场景 JSON 可能膨胀 (audit.json 达 620 行)

---

## ADR-002: 多平台支持 (Claude Code + opencode + Codex + ZCode + pi)

**Status**: ACCEPTED（2026-07-01 修订：opencode 退役）
**Date**: 2026-06-15 (2026-10-24 更新: 新增 pi；2026-07-01 更新: 移除 opencode 全局配置)
**Decided By**: System Architect

### Context

项目需要在多个 AI 编码平台上运行，每个平台有不同的配置格式和命令机制。

### Decision

- `.claude/` 作为共享资源宿主（scenes/skills/rules/memory/plugins）
- 各平台通过环境变量 (CLAUDECODE/OPENCODE/CODEX/ZCODE/AI_AGENT) 自识别
- ~~opencode 采用全局配置 (`~/.config/opencode/opencode.json`) + 项目配置的 双层架构~~
  → **已撤销（2026-07-01）**：opencode 不再使用，生成器/部署脚本/校验器与 `.opencode/` 一并删除；`platform.js` 保留 `OPENCODE=1` 识别仅为了不在 opencode 里跑出不可预期行为
- 共享配置通过 `CLAUDE.md` → `AGENTS.md` 链引用
- pi 使用专属 `.pi/` 目录（官方 CONFIG_DIR_NAME） + 引擎 CLI；percho 是 pi 的桌面端 GUI，共用 `.pi/` 与引擎，不单独识别

### Consequences

- 正向: 一次配置，多平台可用（现为四个平台）
- ~~正向: `.claude/commands/*.md` 38 个工作流在 opencode 中 100% 对齐~~
  → 该对齐靠手写模板维持，多次漂移（指向已删命令、步骤数写错）；平台退役后随之删除
- 负向: ZCode / pi 尚未实测（AI_AGENT=pi 标记已从 pi 源码核验）

---

## ADR-003: Harness Engineering 实践

**Status**: ACCEPTED
**Date**: 2026-06-30
**Decided By**: System Audit

### Context

Harness Engineering Audit 发现 3 个关键状态文件缺失 (feature_list.json, progress.md, DECISIONS.md)，评分 64% (Tier C)。

### Decision

采用基于 [Learn Harness Engineering](https://github.com/walkinglabs/learn-harness-engineering) 的实践：
- `feature_list.json`: 机器可读的功能边界，强制 WIP=1
- `progress.md`: 人类可读的会话历史，跨 Session 恢复上下文
- `DECISIONS.md`: 架构决策记录，让新 Agent 理解设计意图
- `init.sh`: 会话初始化脚本，验证环境健康
- 5 个子系统: Instructions + State + Verification + Scope + Session Lifecycle

### Consequences

- 正向: 严格 WIP=1 控制 Agent 不越界
- 正向: 跨会话上下文不再丢失
- 负向: 需要维护额外文件

---

## ADR-004: 记忆写入侧去重（内容指纹）

**Status**: ACCEPTED
**Date**: 2026-10-26
**Decided By**: Memory audit round 5

### Context

一次结果写 4 个后端（project-memory / claude-mem / agentmemory / NEXO）。
`autoRemember` 的 data 里带 `timestamp: new Date().toISOString()`，而 project-memory
的旧去重是「完整内容 sha256」—— 于是每跑一次场景，4 个后端各多一份完全相同的内容。
清单计数一路涨，召回侧又去重成一条，用户看到的「记忆在变多」是假的。

### Decision

- 统一指纹 `contentFingerprint(value)`：规范化 JSON（键排序 + 忽略
  `timestamp` / `ts` / `created_at` / `updated_at` / `stored_at` / `archived_at`）后 sha256。
- **不忽略 `id`**：它常是 data 里区分两条记录的字段，忽略会导致真实记忆被判重丢失。
- 判重必须带项目路径：否则 B 项目的同名内容被 A 项目的记录「挡住」，B 永远查不到。
- 窗口 7 天（`DEDUPE_WINDOW_MS`）：无限长会让周期性检查永远只留第一天那条。
- 判重失败一律照写；`{skipped:true}` 的消息措辞不得含「失败」（引擎按
  `/失败|阻断|FAIL/` 判步骤失败）。
- 四个后端各自实现：claude-mem items（前 20 条）/ markdown（标题区写指纹，查最近 10 个文件）/
  agentmemory（新增 `content_hash` 列，判定下推 SQL）/ NEXO（事件 JSON 带 `fingerprint`，查 50 个）。

### Consequences

- 正向: 重复跑不再堆副本；消息如实说明「N 个后端命中相同内容未重复写入」
- 负向: 指纹是启发式而非数据库约束，极端并发仍可能各写一份（锁只保证文件不截断）
- 负向: agentmemory 多一次 `SELECT COUNT(*)`（有 `type` 索引，代价可接受）

---

## ADR-005: `.archive` 用压缩收敛，不删

**Status**: ACCEPTED
**Date**: 2026-10-26
**Decided By**: Memory audit round 5

### Context

保留策略一律「归档不删除」，代价是 `.archive` 无限增长。删除用户记忆是不可逆的
（历史审计中已两次因此拒绝删除方案）。

### Decision

`pruneAll` 末尾调用 `compactArchives()`：把 30 天（`archiveOlderThanDays` 可调）以前的
归档文件 gzip 成 `.gz`，覆盖四个归档根。压缩件非空且回读非空才删原文件；已有 `.gz`
不覆盖；单文件 > 64MB 跳过（`gzipSync` 一次性读内存）；失败数 / 超大数必须打印。

### Consequences

- 正向: 空间增长被压住，且数据一条不丢（`gunzip` 即可还原）
- 负向: 归档件的格式从 `.jsonl` 变成 `.jsonl.gz`，外部工具若直接读归档目录需自行解压
- 负向: `.gz` 永不删除，体积增长变慢但不归零

---

## ADR-006: `.codegraph/`（130MB）保留，不重建

**Status**: ACCEPTED
**Date**: 2026-10-26
**Decided By**: Memory audit round 5

### Context

`E:/auto-coding/.codegraph/codegraph.db` 约 130MB（3567 节点），已被 `.gitignore` 忽略，
不随仓库分发。重建需要外部 codegraph MCP 服务，当前环境网络受限（github/Docker Hub 不可达）。

### Decision

保留现状，不做删除/重建。理由：它不是仓库内容，不影响测试与安装；删掉只是把
「下一次查询变慢」提前，且重建能力依赖一个当前不可用的外部工具。

### Consequences

- 正向: 不引入无法验证的破坏性操作
- 负向: 本地磁盘占用 130MB；数据库内容随代码演进会过时（`codegraph` 查询结果可能滞后）

---

## ADR-007: MCP 可用性以配置文件为准，不以「是不是在对话里」为准

**Status**: ACCEPTED
**Date**: 2026-10-26
**Decided By**: 全工作流健康检查

### Context

`conditions.js` 里所有 `*_mcp_available` 都是 `isConversationMode()`。这在 Claude Code 时代
勉强成立（那个宿主会自动加载 `.claude/mcp.json`），但它表达的是「我在对话里，所以什么
MCP 都有」——和真实配置无关。宿主收敛到 pi 之后，配置里只剩 schemaforge / a11y / detox
三个 server，而 github / sentry / tavily / context7 / codegraph / supabase / stripe / resend
的条件依然全部判「满足」，场景于是排了一串「调用不存在的工具」的步骤，跑起来才发现
工具不在，而且步骤状态是 pass。

### Decision

新增 `src/lib/mcp-config.js`，按 `项目 .pi/mcp.json → 用户 ~/.pi/agent/mcp.json →
.claude/mcp.json` 的顺序读配置，`hasMcpServer(kind)` 只认配置里真实存在且未
`enabled: false` 的条目；`conditions.js` 的 MCP 条件改为走它。`memory` / `codeguardian`
是引擎自带 handler，恒为真；`crg_skill_available` 是技能不是 MCP，仍按对话模式判断。

### Consequences

- 正向: 缺工具时步骤显示「跳过」而不是假装可用；`/check` Pass 10 与条件判定使用同一份配置
- 正向: 加装 MCP 后条件自动变真，不需要改代码
- 负向: 同一份配置在两处（项目级 / 用户级）需要同步维护
- 负向: 配置文件写错（JSON 语法错）会被判成「没有 server」，需靠 Pass 10 报错提示

## ADR-008: 检查步骤一律三态（issues/pass/skip），跳过不许报 pass

### Context

`loop` 场景一次 run 报 9 pass / 0 fail，工作区却 0 变更。根因不止一处，但共性是同一个：
**「没跑成」和「跑过且干净」在代码里都是 `false`**。

- `runTypeCheck` 返回 boolean：根目录没有 `tsconfig.json` 时 `npx tsc --noEmit` 打印帮助并
  exit 1，帮助文本里的 `--noEmitOnError` 命中 `/error|Error/` → 判「配置问题，跳过」→
  `return false` → 上层 `deriveStepStatus` 只能从自由文本猜状态，猜成 pass。
- `handleRunReview` 返回纯字符串，状态由 `NOOP_RES` / `WARN_RES` 正则反推，处理器
  无法表达「这步跳过了」。
- `runAislopFixMode` 连 catch 都写 `aislop_fixed = true`，失败也报「修复完成」。

### Decision

1. 检查类 handler 返回 `{ status: 'issues'|'pass'|'skip', detail }`，由 `runQualityGates`
   汇总：有 issues → warn；全部 skip → skip；部分 skip → warn（通过但结论不完整）。
2. `deriveStepStatus` 优先认 `result.status`（白名单 pass/fail/skip/noop/warn），
   正则启发式只作为纯字符串返回值的兜底。
3. 允许多个 tsconfig：根 → 一层子目录探测（跳过 node_modules/dist/coverage 等），
   逐个 `tsc --noEmit -p`，不再假设「根必须有 tsconfig.json」。

### Consequences

- 正向：跳过会显示成 skip/warn 并写明「部分检查未执行」，不再产出假绿
- 正向：本仓库根无 tsconfig.json 的现状被如实覆盖（探到 `claude-scene/tsconfig.json`）
- 负向：返回类型从 string 变成 string|object，所有读 `result` 的调用点需经
  `formatResultForDisplay` / `deriveStepStatus`（已改 `runStep` 的 deploy 分支）

## ADR-009: 自动修复要有上限，超限只报警

### Context

`loop` 场景定位是无人值守自动迭代修复，但 `aislop fix` 没有 `--include`/`--changes`
之类收窄参数。本仓库当前 945 处发现、543 处可自动修复 —— 放它跑就是一次动几百个文件，
而 loop 的每一步都在无人复核的情况下执行。

### Decision

`aislop-fix` handler 分两段：先扫（JSON 解析 + 落盘），可修复数 ≤ `maxFindings`
（循环场景设 200）才执行 `aislop fix --safe` 并复扫对比；超限只返回 warn + 报告路径，
把「要不要批量改」留给人工。

### Consequences

- 正向：无人值守场景不会因为一个工具的默认行为把仓库改乱
- 正向：每次扫描都有 `.claude/reports/aislop-*.json` 存档，超限情况可人工按报告处理
- 负向：945/543 的仓库实际上永远走「只报警」分支，自动修复只在干净项目里生效

## ADR-010: 泄露密钥不轮换、不重写历史，改为抹除全部本机副本

**Status**: ACCEPTED
**Date**: 2026-10-27
**Decided By**: 仓库所有者明确指示（「删除备份，不要轮换密钥了，副本也可以不要」）

### Context

`codewhale-config.toml` 里的明文 key（`sk-SW1…`）自初始提交 `013c00c` 起就在 git 历史里，
且在本机散落多处（pi 会话转录、VS Code 配置与本地历史、一块桌面便签、微信收到的
`API.txt`、aardio 示例、cc-switch 数据库、以及整个 8.0 GB 清理备份目录）。此前文档的
处置建议是「只有轮换有效，其余都是止损」。

所有者决定不轮换。原因：使用这把 key 的工具（codewhale / deepseek / cc-switch /
Claude Code）已全部卸载，已无调用方；轮换需要登录服务商后台人工操作；而重写历史会
打断所有克隆与提交 ID。

### Decision

1. **不轮换密钥**，**不** 执行 `git filter-repo`。风险在 `docs/SECURITY.md` §1.0 书面记录：
   历史里的字符串仍是活凭据，接受它成立的前提是「仓库不公开、无协作者」。
2. **抹除全部本机副本**：12 个文件逐一处理，`grep` 复核残留 = 0。
3. **删除清理备份目录** `E:/ai-tools-backup-20261027/`（8.0 GB，含 20+ 个相同明文）。
   承诺过的「移动不删除 + MANIFEST 还原」到此终止，还原能力随之消失 —— 这是所有者
   明确要求的，但必须在文档里写清楚。

### Consequences

- 正向：本机明文副本 **0**；仓库里只剩占位符 `${CODEWHALE_API_KEY}`
- 正向：抹除手段是**等长字节覆盖**，不改文件长度 —— 会话/trace 正被 pi 追加写，
  整文件重写会截断并发内容。事后校验 8 072 行 JSON **0 坏行**
- 负向：**历史 `013c00c` 仍是活凭据**。仓库一旦公开或加协作者，必须先轮换或先重写历史
- 负向：**备份删除不可逆**。那些已卸载的工具要恢复只能重装，`MANIFEST.md` 的还原命令失去作用
- 负向：`~/Documents/xwechat_files/**/API.txt` 早已外流，抹本机副本不影响对方手里的那份

## ADR-011: aislop 自动修复按「规则会不会删行」门控，而不是按条数

### Context

ADR-009 的判据是「可修复数 ≤ 200 就跑 `aislop fix --safe`」。实测三条事实推翻了它：

1. 543 处可修复里 481 处属 `console-leftover`(325) 与 `narrative/trivial-comment`(156)，
   这两类规则的 fix 动作是**删行**（源码 `fixFileDeadPatterns`）
2. `--safe` 不删 console，但**删注释**——本仓库一次全仓 `--safe` 删掉 494 行
3. `aislop fix` **不读** `.aislop/config.yml`（scan/ci 认），所以「配置里关掉」不等于「fix 不会做」

同时规则前提在本仓库不成立：它判 CLI 靠文件名（`cli.js`/`*-cli.js`）或目录
（`tools|scripts|cli|bin`）或 `#!`/`require.main`，而本引擎的 CLI 是 `src/index.js` +
`src/handlers/*.js`，381 处承担输出的 console 被判成「遗留调试」（aislop 自己归为
`style-policy`，不是 defect）。

### Decision

- `.aislop/config.yml` 关掉三条「fix=删行」规则、排除第三方副本 → 946→422 / fixable 543→42
- `aislop-fix` 先算 `planAutoFix`，只有 `reason === 'ok'`（全部命中安全规则清单、在条数上限内）
  才执行；四种拒跑原因各自说明：`config-ignored`（配置关过规则而 fix 不认配置）、
  `risky-rules`（含删代码规则的明细）、`unverifiable`（拿不到逐条明细，fail-closed）、
  `over-limit`
- 拒绝时不改任何文件，只写报告 + 一句话原因

### Consequences

- 正向：无人值守场景再也不会因为「工具默认修复=删代码」把业务输出/注释删掉
- 正向：报告不再报「543 可修复」这种诱导性数字，而是「422 处问题，42 处安全可修」
- 负向：本仓库的 console/注释类问题永远不会自动修 —— 这是**刻意**的，真解法是收敛到
  `src/lib/logger.js`（aislop 对 `logger.js` 有硬豁免），需单独立项

## ADR-012: 条件求值一律以「目标项目 + 探测结果」为准，禁止读冻结的 PROJECT_ROOT

### Context

同一类 bug 在本仓库出现了四次，每次表现都是「条件恒假 / 检查对象错」：

1. `detectLlmProxyAuditHealth()` 读 `PROJECT_ROOT` → `--target` 别项目时审计引擎自己
2. `checkCePlugin()` 读 `PROJECT_ROOT` → 永远报「CE 插件已安装」
3. `build_artifacts_exist`/`spec_file_exists` 等 6 个文件类谓词读 `PROJECT_ROOT`
4. `mobile_platform`/`ios_platform`/`android_platform` 只读 `ctx.platform`，而
   `detectProject` 写的是 `project_type` + `platforms` → 移动端平台条件永远为假

根因不是疏忽，而是**事实有两个来源**：import 时冻结的 `PROJECT_ROOT`（= cwd 或
`$MIX_CODING_PROJECT_DIR`）和运行时的 `context.targetPath`；外加「用户显式输入」与
「工具探测结果」两套字段名。

### Decision

- 条件谓词里凡是要碰文件系统的，一律 `rootOf(ctx) = ctx.targetPath || PROJECT_ROOT`
- 平台类事实统一走一个 `platformFlags(ctx)`：显式 `ctx.platform`（ios/android/both）
  ∪ 探测结果 `ctx.platforms` ∪ `project_type === 'expo'`（双端）
- 检查类 handler（check 的 Pass）同样跟随 `targetPath`，不再各自读 PROJECT_ROOT
- 新增一条常驻回归：**遍历 `SIMPLE_CONDITIONS` 全部谓词，用空 ctx 逐个求值不得抛**
  （这条直接抓出了 `dependencycheck_available` 漏形参 → 整条 workflow 崩）

### Consequences

- 正向：`--target 别的项目` 时所有条件与检查都指向目标项目，行为可预测
- 正向：谓词漏形参/未定义变量这类错误在 CI 就炸，不再等到某天某条件被求值才炸
- 负向：谓词现在会读 `ctx`，纯函数性下降一格（仍无副作用，只读文件存在性）

## ADR-013: 场景引用的条件/动作必须有静态闭包断言，禁止靠人工 grep 审计

### Context

同一类「悬空引用」缺陷在本仓库出现 5 次，每次形态不同但根因相同：**场景（数据）与
引擎（实现）之间只有约定、没有断言**。

    database_required   → 条件没人写 → 步骤永不执行
    setupConfigured     → 条件读错来源（ctx vs 探测结果）
    ctx.platform        → 字段名没人写（写的是 platforms/project_type）
    7 个文件类谓词       → 读的是 import 时冻结的 PROJECT_ROOT
    plan.json hooks     → 声明了 4 个动作，全引擎无人读（反向悬空）

人工审计抓不住这一类，因为它要求「把 25 个场景 × 60 个条件标识符 × 242 个动作
逐一对上 306 个 context 写入点」——而且我自己的 grep 就误判过两次
（`memoryRecall` 假阳性、`enh_*` 动态写入当悬空）。

### Decision

`src/lib/scene-contract.test.js` 常驻断言（CI 必过）：

1. 扫 `scenes/*.json` + `.claude/scenes/*.json`，收集 `condition`/`skip_if` 里的标识符、
   所有 `action` 值（跳过 `hooks` 子树 —— 引擎不执行它）
2. 收集提供者：`SIMPLE_CONDITIONS` 谓词 ∪ `context.X =` 赋值 ∪ 两处动态写入
   （`enhancements.js` 的 `enh_${key}`、`start.js` 的 `actionMap`）
3. 断言无悬空；并断言扫描规模（场景≥20、谓词≥50、条件≥20、动作≥100），
   防止测试自己空跑变成新一层假绿

### Consequences

- 正向：条件恒假/动作静默 pass 这两类在写场景时就失败，不依赖"谁记得去查"
- 正向：扫描规模下限断言让"规则被清空但仍绿"无法发生
- 负向：新增动态写入机制（如另一种 computed key 铺 flag）必须同步更新提供者集合，
  否则误报 —— 这是刻意代价：新增机制必须显式登记
- 教训（写进流程）：修一次 bug 后必须问「这是个体还是类别」，类别问题当轮就要
  落成断言，否则下一轮会在别处以另一个科目复现

## ADR-014: 每类缺陷配一份「闭合断言 + 活台账」，而不是逐个实例修

### Context

前三轮的缺陷分布呈现同一结构：**少数根因 × 大量实例**。

    「事实有两个来源」       →  恒假条件 × 9（含文件类谓词 7 个）
    「读的没人写 / 写的没人读」→  悬空条件/动作、plan.json hooks
    「默认通过」             →  空结果 pass、skip 记 pass、未知动作 pass、失败仍打绿 ✔
    「文档即承诺」           →  /spec、/setup 无入口，同步功能从未生效

逐实例修的边际收益低：每次修复只减少 1，且下一个实例在别处、以另一副面孔出现。
更糟的是"查"本身不可靠 —— 三轮里我的 grep/正则判断错了 5 次（memoryRecall、
SIMPLE_CONDITIONS 截断、5 个"悬空"全是动态写入、9 个"漂移"是已融入项、enhance-prompt 是 skill）。

### Decision

1. **类别优先**：修完一个 bug 先问「这是个体还是类别」；类别问题当轮必须落一份断言，
   断言文件就是该类缺陷的墓碑（`scene-contract` / `false-green-guard` / `docs-scene-alignment`）。
2. **断言必须能红**：新增断言要跑一次反向验证（注入一个违规 → 必须失败并点名），
   否则就是又一层假绿。已对 `scene-contract` 做过两次注入验证。
3. **默认值原则**：无法判断 → `warn`/`skip`，绝不 `pass`；处理器空返回 → `warn`。
4. **白名单必须活**：任何 allowlist/known-drift 都要配反向断言（条目失效即测试失败），
   否则白名单会成为新掩体。
5. **断言输入要覆盖全部真实形态**：本轮 9 个"漂移"误报，全部因为入口模型只认
   `.claude/commands/*.md`，漏了 skill、合并项、宿主内置。宁可不加断言，也不加会
   把正常报成缺陷的断言（会诱导人去改本来正确的东西）。

### Consequences

- 正向：同类问题复现率→0（新实例直接红在 CI，不依赖谁记得去查）
- 正向：审计从"grep + 人眼"变成"跑测试"，审计成本随断言数下降
- 负向：断言与实现耦合（新增动态写入机制/新入口形态需同步更新提供者集合），
  这被接受为刻意成本：新机制必须显式登记
- 观察指标（而非"bug 归零"这种做不到的目标）：同类复现次数、每类断言数、
  `check` 的 open problems、`KNOWN_DRIFT` 条目数（应单调下降到 0）

## ADR-015: 围栏（fence）= 冻结「现有通过集合」，不生成特征测试

### Context

「圈地修复」方案的核心主张是「先建围栏再施工」，文档给的实现是：每个要改的函数先写
characterization test 锁定现状。这在本仓库不成立：

- 663 个用例已存在，覆盖率不是问题；问题是**改完不知道有没有把原来通过的东西弄坏**
- 对无测试的遗留函数生成特征测试，成本可能高于修复本身，且生成物自身无人审
- 本项目已有一堆「假绿」教训，多一层自动生成物只是多一处可能说谎的地方

### Decision

1. 围栏 = `fenceCapture` 把**现有测试的逐条用例状态**拍成快照（`.claude/reports/fence-*.json`），
   `fenceVerify` 只做一件事：原先 `passed` 的用例不许变 `failed`、不许消失。
2. **只信逐条明细**。跑不起来 → `skip`，绝不 `pass`。JSON 解析成功就以计数为准，
   不再用文本 marker 猜（实测 `Cannot find module` 会出现在被测试断言的字符串里）。
3. 回滚基准优先 `git stash create`，空串则退到 `HEAD`；回滚只碰**已跟踪的改动文件**，
   先 `git cat-file -e` 验证存在，未跟踪文件不删。
4. 越界时的处置是「报红 + 可回滚」，不是自动继续修：无人值守循环里，越界意味着
   这一轮的修改方向错了，继续修只会放大。

### Consequences

- 正向：建围栏无额外测试成本（直接复用现有套件），任何「修 A 坏 B」都会当场点名
- 正向：围栏快照落到 `.claude/reports/`，可复查、可做指标（越界次数/回滚次数）
- 负向：每轮多跑一次全量测试（loop 场景从 1 次变 2 次）；大仓库需按 `--changed` 优化，
  但那会重新引入「跑没跑成」的判定问题，暂不做
- 边界：围栏只保护「已有测试覆盖到的行为」，未覆盖区域仍旧裸奔——这点必须写在文档里，
  不许让围栏给人一种全覆盖的安全感

## ADR-016: 图能力走「产物契约」，不造第二个图查询；缺失不阻断但必须露头

### Context

`codegraph_impact` / `codegraph_trace` 在引擎里是桩（`.claude/settings.json` 允许了
`mcp__codegraph__*`，但 `.mcp.json` 没有 codegraph，也没有 `codegraph` CLI）。
「修复前先看影响域」是真需求，但引擎自己查不了图。

### Decision

1. 引擎侧只做两件事：**消费产物**（`.claude/reports/impact-<stamp>.json`）+ **记账**。
   图查询由 agent 用 MCP 做完落盘，契约写在 `ARCHITECTURE.md`「报告产物契约」一节
   （原本在 `docs/architecture.md`，第三十八轮退役那份文件时迁过去）。
2. 产物不合格（缺文件 / 坏 JSON / `changedFiles` 空 / 缺 `callers` / `riskLevel` 非法）
   一律 `warn`，**不加 `impact_reported` 条件**：加条件 = 没产物就静默跳过，
   警告看不见，等于把「未评估」洗成「无需评估」。
3. `riskLevel: high` 不阻断收 `warn`：阻断会让人绕过它，露头更有效。

### Consequences

- 正向：引擎不需要图数据库也能有「影响域」这一层，且缺失是可见的
- 正向：产物是磁盘文件，可复查、可做指标（缺产物率、高风险占比）
- 负向：产物质量取决于 agent；本 ADR 只保证「缺失/不合格不会伪装成通过」
- 边界：产物不新鲜（旧 stamp）时引擎无法判断是否对应当前改动——目前取最新一份，
  后续可加「mtime 晚于最近一次改动」校验

## ADR-017: 越界处置分两档（默认记账 / strict 中止），指标缺失不报零

### Context

±50 行 / 0 新依赖原本只有一种结局：该步骤判失败。但「判失败」之后工作流照样往下走，
等于在破了的地界上继续施工；而如果直接把默认改成整体中止，又会在正常的多文件重构里
频繁打断人（越界不等于错，可能只是改动大）。

### Decision

1. 两档，默认更松：
   - 默认「记账模式」：该步骤 `fail`，工作流继续，文案明确写出「加 --strict-enclosure 可整体中止」
   - `--strict-enclosure`：判 `shouldAbortOnEnclosure` 为真就整体中止（退出码 1），
     并提示 `git status` / `fenceRestore`
2. 判定抽成**纯函数** `shouldAbortOnEnclosure(context)`：这种「要不要当场停手」的判断
   不能藏在 `process.exit` 里，否则只能靠人肉跑一遍才知道对不对。
3. 指标汇总三态：没有台账 → `skip`（没数据不等于零越界）；越界率或影响域缺失率
   >50% → `warn`；否则 `pass`。比率的分母不存在时给 `null`，不给 0。
4. 台账用 append-only JSONL（`.claude/reports/enclosure-events.jsonl`）：追加不重写历史，
   一次读完就能统计；坏行跳过，记账失败不影响主流程。

### Consequences

- 正向：默认不打断人，想收紧时一条开关；越界与缺失率都进得了报表（P2 的 `enclosureMetrics`）
- 正向：strict 的实跑是可验证的（临时项目 fixture：44 行 > 阈值 20 → 中止、退出码 1、report 未执行）
- 负向：strict 模式下围栏回滚步骤也不会跑（中止发生在 verify 之前），需要人手工
  `fenceRestore`；这是刻意的——中止后应由人确认方向，而不是自动回滚掩盖问题
- 已知限制：引擎自产、落在仓库根的产物（如 `api-consistency-report.md`）会被算进边界，
  因为它不在 `.claude/` 下；后续需要一份「产物白名单」，本轮不动

## ADR-018: 「没跑成」必须由处理器自报状态；长输出折叠但失败不折

### Context

前 8 种假绿都在改「状态是怎么算出来的」，第 9 种出在**状态源头**：一批动作在 CLI 下
根本没执行（子代理、MCP 上传/扫描、UI 测试、安装/构建），处理器却 `return` 一段说明
文字。引擎只能按措辞猜（`不可用/未安装/跳过` 才判 noop），猜不到就记 `pass` —— 于是
「绿色 ✔ 已分析」背后一行分析都没有。同时，`pass` 步骤的长输出（自检报告、扫描明细）
会整段刷屏，人反而更看不见真正的失败。

### Decision

1. **没跑成的动作一律 `return { status: 'skip', message }`**，不用裸字符串，也不指望
   措辞匹配。涉及 `runAgent`、MobSF 上传/静态分析、Bearer 扫描、detox UI 测试、
   移动端安装/构建/源码扫描/依赖扫描。
2. **落成哨兵而不是靠人肉 review**：`src/lib/not-run-status.test.js` 扫所有处理器源码，
   禁止「裸字符串 return + 未执行/需在对话/本轮未/CLI 下未」组合，并要求扫描到
   >40 个处理器文件（防空跑）。正则必须用 `\breturn`（行首锚点会漏掉
   `if (!installed) return '...'`，这个假阴性是实测出来的）。
3. **中间输出折叠**：pass/warn 超过 6 行折叠成「前 6 行 + … 省略 N 行（完整输出：路径）」，
   完整内容落 `.claude/logs/steps-<scene>-<runid>.log`；`--no-fold` 全展开；
   **fail 永不折叠**。

### Consequences

- 正向：绿色 ✔ 重新等于「真的跑过且没发现问题」；折叠后屏幕能一屏看清哪步失败
- 正向：哨兵随代码演进自动生效，新增处理器写裸字符串会被 CI 拦住
- 负向：移动端/子代理场景在 CLI 下的 skip 数会变多（以前是 pass）——这是如实反映
- 负向：折叠会在 pass 步骤里隐藏细节，需要人知道去 `.claude/logs/` 翻；提示行已给出路径
- 修订（第三十轮）：本条把「没跑成」推到 `{ status:'skip', message }`，但**原因分类**当时只有
  两档——布了 `reason` 就用，没布就记 `handler-skip`（标签写「没声明原因」）。
  逐站点点过 196 处才发现：**这个标签在很多地方是假的** —— 129 处把原因写在了 `message`
  里（“未安装 semgrep，跳过”），只有 2 处真的一字未说（还把原因塞进了显示字段 `base:`）。
  现分三档：布了 `reason` → 照用；只布了 `message` → `message-only`（原因在文案里）；
  都没有 → `handler-skip` / `undeclared`。**显示字段（`base`/`tail`）不算声明。**
  同时按 ADR-015 的围栏思路把债务数字冻在 `step-reasons.test.js`（131 / 只许变少）。

---

## ADR-019: 文档自动同步的三条不变量 + 探测能力本身要能被探测

**Status**: ACCEPTED
**Date**: 2026-06-02
**Decided By**: System Architect

### Context

`sync-docs` 每次跑都报「3 个目标缺 AUTO-SYNC 标记、3 个目标文件不存在」。实际核查：

1. `.claude/scenes/README.md` 里标记**明明在**（第 9/37 行）—— 那文件是 CRLF，而实现拿
   `\n` 去匹配 `\r\n` 的内容，正则永远不命中。「同步不了」被报成「没标记」。
2. 三个「文件不存在」的目标全指向 `.claude/rules/workflows.md`，该文件早已删除，
   属于僵尸目标，每次同步都在报假警。
3. `CLAUDE.md` 的两个区块确实没有标记，但那两个区块是**人写的两列表格**（工作流速查），
   生成的表格格式不同，自动改写等于把人排的版推翻 —— 这不是缺陷，是**故意的**。
4. 更根本的问题：`sync-docs` 一行测试都没有。上面的假阴性存在了多久没人知道。
5. 顺着查还发现两个数据/文案缺陷：`new-project.json` 的 `description` 在「Huashu 验证，」
   处被截断（左括号未闭合），sync-docs 把那半句话抄进了 README 表格；
   `docs/tools-inventory.md` 正文改成 26 个场景，目录锚点仍是 `#25-个场景…`（链接静默失效）
   —— 因为计数刷新有「第一个数字已经对了就早退」的优化。

### Decision

1. **行尾归一化**：读入后 CRLF→LF 再匹配，写回时恢复原文件行尾。同步结果只反映内容差异，
   不因行尾风格不同而误判；也不把 CRLF 文件改写成混合行尾（避免整文件 diff）。
2. **人工托管桶（manual）**：区块没有 AUTO-SYNC 标记且属人工维护时归 `manual`（ℹ 提示），
   不再算 `missingMarker`（⚠）。一旦有人加上标记，自动接管。两类信息不许混成一个警告。
3. **计数刷新一律全量重算**：不再因「第一个 `N 个场景` 已经等于目标值」早退，
   否则同一文件里其它位置（目录锚点 `#N-个场景`）的旧数字永远修不了。
4. **场景 `description` 完整性断言**：括号必须配对、不得以 `，、→（+：` 结尾。
   半截话不会让任何测试变红，却会被同步进文档表格 —— 只能靠断言点名。
5. **僵尸目标直接删**：不存在的目标文件、永远为假的正则块一律移除，不留「下次也许会用到」。

### Consequences

- 正向：`sync-docs` 现在真的会同步 CRLF 文件；报表能区分「已同步 / 已最新 / 缺标记 / 缺文件 / 人工维护」
- 正向：`src/lib/sync-docs.test.js` 10 例覆盖行尾、写回、真缺标记、manual 桶、僵尸目标、计数与锚点
- 正向：`claude-scene/scripts/detector-sweep.cjs` 成为常规工具（12 个注入用例），
  「守卫测试是不是空跑」从此可以一条命令回答，而不是靠人肉推断
- 负向：`manual` 桶意味着 `CLAUDE.md` 的表格不再自动跟随场景变化，需人工维护（已明示）
- 负向：探测脚本会临时改写工作区文件（跑完必复原，失败也在 finally 里复原），
  不适合与其它会话并发执行

### 附：探测能力的自检（detector sweep）

`node scripts/detector-sweep.cjs` → 每个用例：注入真实违规 → 跑该守卫测试 → 期望红 →
内存备份复原 → 再跑 → 期望绿。注入点匹配不到会显式报「用例过期」而不是静默跳过。
当前 12/12 有效（含场景契约、假绿哨兵、文档三方对齐、未跑成哨兵、围栏零基线、
指标口径、strict 中止、描述截断、锚点漏改、CRLF 误报）。

---

## ADR-020: 暂不做 logger 全量迁移（393 处 / 54 文件留在 console）

**Status**: ACCEPTED
**Date**: 2026-06-02
**Decided By**: System Architect

### Context

审计时列出过三个候选收口方案：A 维持现状 / B 放开删 / C 新建 `src/lib/logger.js` 后分批替换。
实测规模：`src` 下 54 个非测试文件里有 **393 处** `console.log|warn|error`，
而 `src/lib/logger.js` **根本还不存在**（DECISIONS 旧条目只是把它列为待立项）。

### Decision

选 **A（维持现状）**，并写下触发条件：

1. 393 处远超「±50 行 / 0 新依赖」的改动边界，一次性替换风险与收益不成比例。
2. 这些输出**本身就是 CLI 契约**：`✔ ⚠ ⏭ ℹ`、折叠行、红字中止都由具体行决定。
   套一层 logger 等于把「哪行算 pass、哪行算 warn」的判据挪进间接层，回归风险高。
3. 现有测试靠 spy 捕获 `console.*` 断言输出（如 `fold-output.test.js`），
   引入中间层反而要多写一层转发测试。
4. 真要分级（`--quiet` / `--json`）时再立项：先建 logger + 一条「输出级别可断言」的测试，
   再按文件分批迁移，每批仍需满足 ±50 行边界。

### Consequences

- 正向：不动 393 处输出，零回归风险；本轮修的问题（假绿、围栏、同步）不被无关重构冲淡
- 负向：想加 `--quiet` 之类开关时仍需一次迁移债（已在触发条件里写明入口）
- 负向：`console` 直接调用让「静音测试」只能靠 spy（现状可接受）

---

## ADR-021: 探测器自检接进 /review 走「产物契约」，不在审查里跑变异测试

**Status**: ACCEPTED
**Date**: 2026-06-02
**Decided By**: System Architect

### Context

守卫测试（35 例）和探测器自检（12 例变异扫描）都建好了，但只在人记得跑的时候才跑。
「/review 能不能顺手验一下绿色可不可信」是自然需求。难点：探测器自检**必须临时改写
工作区文件**（注入违规 → 跑测试 → 复原），而 review 过程必须只读 —— 一边审查一边改文件，
等于审查对象在审查中变形，任何结论都不可信。

### Decision

沿用 ADR-016 的产物契约模式，两段式：

1. `scripts/detector-sweep.cjs` 跑完落盘 `.claude/reports/detector-sweep-<stamp>.json`，
   内容含 `gitSha / workingTreeDirty / total / passed / stale[] / failed[]`。
2. `/review` 新增步骤 **2.7 `detectorReport`**（`code_review` / `full_audit` 模式），
   只读产物并核对新鲜度，三态输出：
   - 缺产物 / 坏 JSON / 形状不对 → `skip`（「本轮未验」，绝不记 pass）
   - `failed` / `stale` 非空 → `warn` 并点名到具体用例
   - HEAD 不一致、或产物来自脏工作区 → `warn`（记录过期）
   - 其余 → `pass`（`12/12 有效（<sha>）`）

**不新增** `detector_verified` 条件去门控后续步骤 —— 那会把「未验」洗成「无需验」
（与 ADR-016 同一理由）。

### Consequences

- 正向：review 报告里能看出「这轮绿色是不是可信的」，且审查过程保持只读
- 正向：产物带 HEAD 与脏标记，过期记录会被点名，而不是被当作最新结论
- 负向：想拿 `pass` 必须在干净工作区跑一次 sweep（多一步人工/CI 动作）
- 负向：`skip` 在 review 里会长期存在（CI 目前不跑 sweep）——这是如实反映，不是噪音

### ADR-021 补记：为什么是「交互询问」而不是「默认就跑」

`review` 是只读审查，跑 sweep 要临时改工作区（几秒到一分钟）。把它做成默认动作会让
每次审查都多 1~2 分钟、且和中途失败的复原逻辑耦合。所以：

- 交互模式：step **2.68** 问一句，用户当场决定（默认「否」）
- `--auto`：问不了，默认**不跑**（`auto_default: false`）；要跑就显式 `-S`
- `-S / --with-sweep`：强制跑，不看交互结果

`setContextFlag` 为此新增 `params.auto_default`（默认 `true`，其它场景语义不变），
所以「auto 下默认不跑」必须显式写在场景 JSON 里，不能靠猜。

## ADR-022: 场景真值只有一个来源（层合并 + 覆盖层优先），校验器必须复用同一解析器

**Status**: ACCEPTED
**Date**: 2026-07-01
**Decided By**: System Architect

### Context

仓库里有两份同名场景 JSON：`.claude/scenes/*.json`（项目覆盖层）与
`claude-scene/scenes/*.json`（随包内置），26 个文件逐字节相同。引擎按
`claude-scene/src/lib/paths.js` 的 `getSceneDirs()` / `listSceneIds()` 取「两层合并、
覆盖层优先」，所以真正会跑的是覆盖层那份。但校验脚本分成两派：

- `check-readme-stats` / `check-action-stats` / `check-doc-counts` / `check-tool-steps` → 读内置
- `check-dead-actions` / `find-deadcode-full` / `scan-scenes` → 读覆盖层

实测：往 `.claude/scenes/review.json` 里加一步（运行时立刻变成 44 步），
`check-readme-stats` 仍打印「583 步…全部对得上」——它核的是永远不会被执行的副本。
数字对得上，但它对的不是跑起来的东西。

### Decision

1. 新增 `scripts/lib/scene-dir.cjs`：`sceneTiers()`（层顺序与引擎一致）+ `resolveScenes()`
   （合并视图，同名只取高优先级那份）。所有读场景的脚本必须用它，不许自己拼目录名。
2. **合并**而不是「只读覆盖层」：真实项目的 `.claude/scenes` 只放要覆盖的那几个场景，
   只读覆盖层会把真值缩成「覆盖了几个场景」，校验器会误报「扫描面塌了」。
3. `scripts/scenes-stats.json` 由 `scan-scenes.cjs` 按同一视图生成，并接进 pre-commit
   第四道门禁：重跑后与工作区不一致就拦住提交（陈旧产物不许落地）。
4. 本仓库两份副本必须逐字节相同（`scene-dir.test.js` 守卫）——这是「覆盖层是完整副本」
   这一现状的断言；将来若真要分叉，应当删掉副本或显式豁免，而不是把测试放宽。

### Consequences

- 正向：文档数字与运行时行为锁在一起，覆盖层被改而文档没改会立刻红
- 正向：`scene-dir.test.js` 13 例覆盖「只有一层 / 两层 / 显式覆盖 / 两层都空」四态
- 负向：`MIX_CODING_SCENES_DIR` 成了脚本也认的开关（测试要用），多一个环境变量入口
- 负向：`MIX_CODING_SCENES_DIR` 成了脚本也认的开关（测试要用），多一个环境变量入口
- 负向：两份副本的同步仍需手工（守卫只负责发现不同步，不负责合并）
- 修订（2026-10-30）：「逐字节相同」这条后来在开着 `core.autocrlf` 的机器上假红
  （同一份内容检出成 CRLF、blob 里已带 CR 的还会变成 CRCRLF），改为比较**归一化行尾后的内容**：
  分叉依然会红，行尾差异不再逼人打字节。

---

## ADR-023: 菜单里承诺的能力必须有步骤消费，否则当场披露

### Context

`applyEnhancements()` 的产物只是一个 `context.enh_<key>` 布尔 flag。**它本身不执行任何东西**：
只有场景里存在 `condition: "enh_<key>"` 的步骤时，这个 flag 才会真的多走一步。实测 21 个增强键里
只有 3 个被消费（`ui-polish` step 9.7、`release` step 13.4 / 13.6），其余 18 个是纯 flag。

在此之前：非交互模式（`--auto` / 聊天界面）只打印一行 `⚙ 增强已选（非交互模式）: a, b` ——
读起来就是「这些都被启用了」；交互模式下 3 秒超时替用户选了默认值还什么都不说；
`enhancements-summary.md` 干脆给已退役场景写着完整菜单。三处都在替用户做「已生效」的假设。

### Decision

1. **披露即事实**：选定后按 `consumedEnhKeys(sceneId)` 把选中项分两栏打印 ——
   有消费的写「场景里有步骤消费」，没消费的明写「只是给对话模式 agent 的建议，CLI 下不会执行任何步骤」。
   交互菜单里同样给无消费项加后缀，**在选择的那一刻就说**，不是等跑完。
2. **超时也是选择**：3 秒无操作按默认值勾选，必须把「这是超时后的默认值」打出来，
   不许伪装成用户确认。
3. **文档的单行视图由代码生成**：`enhancements-summary.md` 的每一行（场景、key、默认值、`step N`、`⌾`）
   都由 `enhancements.test.js` 从 `ENHANCEMENT_REGISTRY` + 场景 JSON 重算后逐字比对；
   探测器数量与名单同理。**不许手抄**——第二十七轮就是手抄抄错的。
4. **不做的事**：不把 18 个死项删掉、也不强行给它们接步骤。它们是对话模式 agent 的建议清单，
   删了会丢信息；接步骤是功能开发，不是这一轮的事。这一轮只保证「说了实话」。

### Consequences

- 正向：`review` 这类「勾了也没用」的场景，用户第一眼就知道那两项不执行任何步骤
- 正向：18 个死项变成可追踪的待办（`⌾` 在文档里一眼可数），而不是隐形摆设
- 负向：`⌾` 看起来像「设计缺陷」，但只要没人给它们写 `condition`，它就是**如实**的现状
- 负向：文档现在有两处需要与代码同步（`enhancements.md` 表 + `-summary.md` 行），
  对账测试把它们都钉住了，代价是改 `REGISTRY` 会更麻烦（这是有意的摩擦）

### 修订（第三十一轮）：缺席也是结论 —— 没出现就必须说为什么

ADR-023 原文只管「出现了但没执行」。另一半当时没人管：`when(ctx)` 为 false 的项**根本不出现**，
而 CLI 一句话都不说。这两件事的差别是「你以为你选了」vs「你连它能选都不知道」。

- **`needs` 取代手写 `when`**：21 项各声明 `needs: '<探测器名>'`，`when` 由 `withWhen()` 派生
  （路径型探测器收 `ctx.targetPath`，工具型无参）。依赖关系从函数体挪进数据，才谈得上「缺席时说原因」；
  `needs` 拼错在**加载期**抛 `TypeError`，不许退化成运行期静默 `false`。
- **缺席清单**：不可用项打印 `⚙ 未提供的增强项（本机不满足条件，既不进菜单也不会执行）: N 项`，
  每项一行 `key —— <DETECTOR_HINTS[needs]>`；`--enh` 里点名了不可用项另打一行
  `⚠ --enh 里这些增强项本机不满足条件，没有启用: …`。`REGISTRY[scene]` 非空就必然说话（不再 early return）。
- **`DETECTOR_HINTS` 是与 `DETECTORS` 同权重的真值**：每个探测器必须有一句人话解释（守卫强制），
  这是「到底缺什么」的唯一可核对来源，不是装饰文案。
- **文档不许记录机器状态**：这类句子（「本机没装 X」）必然过期，而且**已经过期过一次** ——
  两份增强文档写着 gepa 未安装，实测 `import gepa` 成功。文档只说明「会打印这段披露」，
  具体名单交给每次运行；守卫断言文档里不出现「工具名 + 未安装 / 没装」。
- 仍不做（同原文第 4 条）：18 个死项不删、不强行接步骤；本轮只保证「不出现时说清为什么」。

## ADR-024：同一个概念只允许一份名单真值（「外部工具」三套名单）

**日期**：2026-10-30　**状态**：已采纳

**背景**：审计「文档里的数字」时撞到一个比错数字更难发现的问题——
同一个概念在仓库里存在 **7 份名单、5 个数字**，而每一份都**跟自己自洽**：

| 名单 | 位置 | 个数 |
|------|------|------|
| 外部安全工具链（真值） | `.claude/rules/conditional/security-toolchain.md` | 33 |
| 正文清单 | `README.md:21` | 29 |
| 正文清单（EN） | `README_EN.md:20` | 26 |
| 逐工具表 | `README.md:~454` | 26 |
| 逐工具表（EN） | `README_EN.md:~236` | 23 |
| 外部工具（按类型，安装清单） | `README.md:~772` | 28 |
| 外部工具（按类型，EN） | `README_EN.md:~464` | 25 |

`check-doc-counts` 全部放行，因为它的判据是「文档声明的数字 vs 文档自己点了几个名」。
**文件跟自己对齐 ≠ 跟真值对齐**：29 个名字里点了 29 个，全是错的名字也照样绿。
三个名字的真实缺口：`Stagehand` / `mythos-agent`（增强探测器，不是安全工具）、
`env-leak-scanner`（**引擎里没有这个动作**，真名 `env-var-leak`）、漏点 7 个真在跑的工具。

**决策**：

1. **一个概念一份真值**。「外部安全工具链」的真值 = `security-toolchain.md` 的工具表；
   两份 README 的正文清单与逐工具表必须跟它**集合相等**（不是「数字相等」）。
2. **两个概念必须两个名字**。「外部安全工具链」（33，安全/检查类，含未接入引擎的）
   与「外部工具（按类型）」（28，安装清单，含 act/restic/specify-cli、不含 codeguardian/critiq）
   以后者命名区分；外部组件算式固定用后者（29+3+23+28 = 83），因为它是「装了多少东西」。
3. **不做同义词映射**。归一化只吃掉大小写、空格、连字符、下划线；
   名字写错就报「真值里没有，这里写了」，映射表只会把错写永久合法化。
4. **校验器必须能报三种结论**：0 相等 / 1 漂移 / 2 扫描面塌了。
   塌面（真值少于 30、文档读不到、标题格式变了）不许降级成 1——
   那会把「格式变了」误报成「名单错了」，下一次就没人信 1 了。
5. **判据只写一处**：`scripts/lib/toolchain.cjs`，CLI 只是它的出口，
   测试既测纯函数也测真仓库（夹具用 `t0…t30` 31 个假工具，跨过下限才分得开两种结论）。

**取舍**：

- 正向：两份 README 与真值表的漂移从此有守卫（6 个探针实测都能红，含「把旧错名写回来」）。
- 负向：把增强探测器从安全工具链清单里赶出去之后，`Stagehand` / `mythos-agent` 的可发现性
  只剩 `enhancements.md` 与场景增强菜单 —— 这是**如实的**：它们不是独立工具，是探测器。
- 负向：英文按类型表被迫补 `ruff` / `hurl` / `biome` 三行，因为中文版有、英文版没有；
  这次是「英文版漏了」，下次可能是反过来，判据取双向差集。
- 不修（登记为债务）：`docs/tools-inventory.md` 是 2026-06-14 的快照（MCP 13 / Skills 37 /
  命令 89 全过期、工具矩阵里还有 `env-leak-scanner`、工作流列写着已退役的 `hunt` / `audit`），
  它不在任何校验器覆盖范围内，整份要么接生成器要么删，不适合混在本轮里改。

---

## ADR-025：死配置与死文档必须死透（删掉 `.claude/mcp-enable.json` 与 `docs/tools-inventory.md`）

**背景**：

第三十二轮把「外部工具」三套名单收成一份真值之后，同一类病还剩两处，都在「文档描述的东西其实不存在」上：

1. `.claude/mcp-enable.json`（`mcp_mappings` 24 条 / `server_definitions` 18 个 / `activation_strategy` 按工作流给 token 预算）
   被 **4 份文档**写成生效机制（`ARCHITECTURE.md` 有整节 + 配置表行、`.claude/scenes/README.md`、`docs/MULTIPLATFORM.md`、
   两份移动端提案），而 `grep -rln "mcp-enable"` 在 `*.js|*.cjs|*.json` 里**一个命中都没有** —— 没有代码读它。
   映射本身也早就烂了：24 条里 6 条指向已退役场景（`design`/`simplify`/`hunt`/`analyze`/`audit`/`prototype`），
   8 个现存场景（`check`/`cicd`/`plan`/`plan-ceo-review`/`qa`/`setup`/`spec`/`update`）没有映射。
2. `docs/tools-inventory.md`（802 行，两份 README 都链它）是 2026-06-14 的手写快照，**自己跟自己都对不上**：
   文件头 MCP 13 / Skills 37 / 命令 89 / 模块 16，目录写 14 MCP，汇总统计写 18 MCP / 39 skills / 95 命令 /
   27–28 场景 / 18 个 Scene JSON（238 步）/ 280+ actions；还引用不存在的 `.claude/mcp.json`、
   已退役的 `simplify`/`hunt`/`analyze`/`design`/`audit`、已删除的 `env-leak-scanner`。

**决策**：

1. **没人读的配置就是死配置，删掉，不「留着以后用」**。`mcp-enable.json` 整份删除；
   真正生效的只有 `.mcp.json`（light，3 个）/ `.mcp.json.full`（full，14 个），
   切换靠 `npm run mcp:switch` 整文件替换（可逆，退出码 0/1/2）。
2. **手写机器状态要么接生成器、要么删，不允许「半同步」**。`sync-docs.js` 只更新 `tools-inventory.md` 的
   场景计数，于是那份 802 行的假清单看起来「还在维护」。整份删除；同步目标只剩活着的
   `.claude/scenes/README.md`。README 两处链接改指向真值（`security-toolchain.md` / 场景表）。
3. **删掉的东西要有守卫**，而且守卫要能区分「历史记录」与「活着的主张」：
   `retired-artifacts.test.js` — 文件不存在 / 没有代码读它（注释里交代历史不算读）/
   活文档零提及；白名单只放台账（`progress.md` / `DECISIONS.md` / `docs/CHANGELOG.md`）
   与带 `> **归档**` 横幅的历史提案。历史文档靠**加归档横幅**获得豁免，而不是靠再加一条路径白名单。
4. **文档点名的文件必须存在**。同一条测试顺手堵住另外两类：
   活文档里 `.claude/rules/*.md` 的引用必须可解析（本轮修好 `docs/harness-engineering/12-principles.md`
   3 处搬到 `conditional/` 的路径 + `karpathy-principles.md` → `conditional/core-rules.md`、
   `memory-auto-save.md` 里指向不存在 `.bak` 的「详细规则见原文件」）；
   入口文档（README/README_EN/ARCHITECTURE/INSTALL/CLAUDE/AGENTS）的相对链接必须能解析。
5. **同步只覆盖一段，不等于那一段的数字是对的**。`.claude/scenes/README.md` 标题写「27 个」而表里 26 行 ——
   AUTO-SYNC 只换标记之间的表格。`check-doc-counts` 增加第 4 份文档：标题数字 + 表行数**都**要对上场景数。

**取舍**：

- 正向：4 份把死机制写成活的文档改口；802 行自相矛盾的清单消失；新增 6 条守卫 + 3 条 checker 断言。
- 负向：`docs/tools-inventory.md` 的「使用矩阵」（哪个工具在哪个工作流里用）没有等价的活文档，
  只在 `security-toolchain.md` 与各场景 JSON 里分散可见 —— 但那份矩阵本身早就是假的（写着已退役工作流），
  留一份假矩阵比没有更糟；下一次要的话必须从场景 JSON 生成。
- 负向：`retired-artifacts.test.js` 需要一份台账白名单。它的失效方式是「新加一个文件就顺手进白名单」——
  所以白名单只按**文件**枚举并逐个写明理由，不按路径通配。
- 不修（登记为债务，本轮发现）：`ARCHITECTURE.md` 的开头部分整体仍陈旧（Prerequisites 写 `Claude Code CLI`、
  Open Design 克隆、`.env.example`、ASCII 架构图里还有 `/design` `/simplify`）。本轮只改了与死机制相关的那一段。
- 不修（登记为债务）：`detector-report.js` 的 `workingTreeDirty` 读的是自检**记录里**的字段，
  不是现场 `git status` —— 「记录跑的时候工作区是干净的」不等于「现在干净」。

---

## ADR-026：入口文档承诺的东西必须真的存在 —— 而且「并入」和「不可达」是两种事实

**状态**：已采纳（2026-10-30，第三十四轮）

**背景**：

第三十三轮清完死配置与死文档，留了一条 Known issue：「`README.md:11` 的工作流数字和真值 26 不一致，
`check-doc-counts` 目前不查这一行」。顺着这一行查下去，问题不在这一行：

1. **同一个数字三种说法**：`README.md` 25（19+6）、`README_EN.md` 27（21+6），`README_EN.md` 第 114 行又写 26。
   真值 26（20 + 6）。三处都能被读者当成「作者刚更新过」。
2. **命令层面的死路更贵**：`/design` 和 `/simplify` 两年前就并进了 `/ui-polish` 与 `/refactor`，
   没有 `design.json` / `simplify.json`，也没有 `.claude/commands/design.md`。但 `.claude/commands/build.md`
   写着「先跑 `/design` 出技术方案」—— **agent 读到就会去调一个不存在的命令**。README、CLAUDE.md、
   AGENTS.md、ARCHITECTURE.md、INSTALL.md、`.claude/rules/*` 里还有十几处。
3. **`/enhance-prompt` 是幽灵命令**：只存在于本机 gitignored 的 `open-design/` 克隆里，`docs-scene-alignment.test.js`
   里甚至为它留了一条「这是 open-design 提供的」豁免注释 —— 也就是说，测试知道它可疑，但选择放过。
4. **最隐蔽的一类：把「注册了 handler」说成「已融入增强菜单」**。README 原来写「另有 9 个功能已融入增强菜单
   （cicd/deps/setup/review/feature 内按需弹出）」。取证结果：增强分组 `RAW_REGISTRY` 的 10 个键里没有 `cicd`、没有 `setup`；
   9 项里 2 项（changelog、日志脱敏）真有场景步骤，另外 **7 项只有 `actions.js` 里的 handler**，
   没有任何场景步骤会调用，CLI 也没有 `run <action>` 入口 —— 用户永远触发不到。

**决策**：

1. **文档点名的命令必须真的存在，否则必须当场交代出处**。`doc-claims.test.js` 扫活的入口文档里
   所有反引号 `` `/x` `` 形式：真命令（`.claude/commands/*.md`）∪ 真 skill（`.claude/skills/*/SKILL.md`，
   `speckit.clarify` 归一成 `speckit-clarify`）∪ 宿主内置（`/compact` `/clear` `/rewind`）∪ 占位符（`/command`），
   或者同一行写明旧名 / 已退役 / 不存在 / Skill 提供 / Open Design。
   **豁免按行生效**，不是按文件白名单：读者看到的是一行。
2. **同一份事实只能有一种说法，而且必须有单一真值来源**。「并入 X」必须真在 `X.json` 里，
   「不可达」必须真没有任何场景步骤调用 —— 两个方向都断言。有人把 `sbom` 接进 `deps`，测试会红，
   逼他同时改掉 README 里「不可达」那句。这比「文档 vs 场景各写一遍」强的地方是：**漂移会响**。
3. **工作流数字从一个地方数出来**：`check-doc-counts` 现在校验 `N 个自动化工作流（Web N + 移动端 N）` 三个数字，
   N 是场景文件数、移动端是 `mobile-*` 前缀数、Web 是两者之差。句子被改写认不出来 → exit 2（塌面 ≠ 通过）。
4. **测试里的名单要按事实拆开，不许用「已融入」把两种成因糊在一起**。`docs-scene-alignment.test.js` 原来的
   `MERGED_INTO` 集合把「真并进场景」和「只有 handler」混成 12 项，等于用测试**认可**了文档里那句假话。
   现拆成 `MERGED_INTO_SCENE`（6 项，逐条核对写在场景 JSON 里）与 `UNREACHABLE_ACTIONS`（7 项）。
5. **退役命令的映射表允许整表豁免，但豁免只来自表头**。表头写着「旧命令 / 旧名」的表格，表内每行都算已交代
   （左边全是旧名，逐行再标「旧名：」是噪声）；散句、普通表格不豁免 —— 探针会把表头改掉确认它立刻变红。
6. **会随上游变化的数字不进正文**。Open Design 那串「152 品牌 / 111 模版 / 137 Skill / 11 craft / 6 设备框」
   有 3 个已经错了，而 `open-design/` 是 gitignored、每次 pull 都变。改写成「有什么」而不是「多少个」。

**取舍**：

- 正向：README/EN/CLAUDE/AGENTS/ARCHITECTURE/INSTALL/命令文档/规则文档共 19 个文件改口；
  新增 6 条文档守卫 + 3 条数字守卫 + 3 条夹具用例；`retired-commands` 从 5 个退役命令扩到 8 个。
- 负向：`doc-claims.test.js` 依赖「文档用反引号写命令」这个约定。不用反引号的行扫不到 ——
  这是有意的窄判据（宽判据会把 `README` 里成段的正则/示例文本全卷进来，假红多到没人看）。
  下限断言（≥ 25 个命令名）保证「一条都没扫到」会被当成失败而不是通过。
- 负向：`HOST_COMMANDS`（`compact` `clear` `rewind` `help` `config` `init`）与 `PLACEHOLDER_COMMANDS`（`command`）
  是白名单。它的失效方式是「往白名单里塞本仓库的命令」—— 所以它只放宿主 CLI 的命令，`/help` 这类连命令文件都没有的也算宿主。
- 不修（登记为债务）：`ARCHITECTURE.md` 外部件表里「Open Design 40k+ Stars / 129 design systems」仍会过期；
  `skills/*/references/*.md` 的示例代码会被 `skillspector` 当漏洞报（105 条，CRITICAL 1）—— 探测器把文档当源码扫，
  结果里已写明「需人工复核」，属工具设计问题，不在本轮范围。
- 不修（登记为债务）：`detector-report.js` 的 `workingTreeDirty` 读的是自检记录里的字段，不是现场 `git status`。

---

## ADR-027：「记录跑的时候干净」和「现在干净」是两个事实，必须各取各的

**状态**：已采纳（2026-10-30，第三十五轮）

**背景**：

`detector-report.js` 的职责是消费 `npm run detector:sweep` 落盘的记录，判断「守卫是否真的会红」。
记录里有 `gitSha` 与 `workingTreeDirty` 两位，是 **sweep 那一刻**的快照。处理器原来的写法是：

```js
dirty: data.workingTreeDirty === true
```

也就是说，判定「当前工作区的证据还作不作数」用的是**跑的时候**的事实。后果：
自检在干净工作区跑完（`workingTreeDirty: false`），之后有人改了三个文件但没提交（HEAD 不变），
`freshnessOf` 的 sha 比对照样相等 —— 整条判 pass。而注入点针对的是跑那一刻的代码，
改过的文件它一次都没验过。「那时干净」被当成了「现在干净」，与第三十三轮 `workingTreeDirty` 那条债务是同一类。

顺带发现的第二个漏洞：`checkShape` 不校验 `workingTreeDirty` 是否存在。缺字段时
`undefined === true` 为 `false`，等于**缺证据当成干净**。

**决策**：

1. **快照字段与现场状态分开取、分开说**。`dirtyThen = data.workingTreeDirty`（记录里）、
   `dirtyNow = workingTreeDirty(root)`（现场 `git status --porcelain`）。
   两句话不一样：「自检是在有未提交改动的工作区跑的」vs「自检之后工作区又有未提交改动（HEAD 没变）——
   注入点针对的是 <sha> 那份代码，改过的文件本轮没验过」。
2. **判定顺序**：`stale` / `failed` / `passed≠total`（记录自身的问题）→ `dirtyThen` → `gitSha` 不符 →
   `dirtyNow`。先报「记录本身不可信」，再报「记录之后代码变了」；`git` 不可用时 `gitHead` 为 null
   会在 `freshnessOf` 就断下，不会把「查不到」洗成「干净」。
3. **`workingTreeDirty` 进 `checkShape`**：缺这一位 → `input-invalid` → `skip`。
   与 `total/passed/failed/stale` 同一契约：**形状不对等于没有产物**，不许用默认值补齐。
4. **新增现场 `git` 调用是允许的**：`detector-report` 本来就是只读消费者，`git status --porcelain`
   不写工作区；`--with-sweep` 的 `maybeRunSweep` 早就在用同一个函数判「能不能跑」。

**取舍**：

- 正向：一条能真实发生的假绿（自检后又改文件）现在会红；缺字段不再等于干净。
- 负向：开发中途跑 `/review` 会更常见地看到 `stale-evidence`（工作区本来就脏）。这是**真话**，
  不是噪声：那一轮的注入点确实没验过新改的文件。要消掉它只有两条路 —— 提交后重跑自检，或 `--with-sweep`。
- 不做：不把 `dirtyNow` 升级成 `fail`。脏工作区不等于守卫失效，只等于**证据没覆盖到当前改动**，
  所以仍是 `warn/stale-evidence`；把它算成失败会让「提交前跑一次 review」变成习惯性红。

## ADR-028：设计技能接入按「模式」开关，并且正文只允许两处本地改动

**Status**: ACCEPTED
**Date**: 2026-10-30
**Decided By**: 用户要求把 `elayadesign/ai-design-skills` 加进前端开发工作流（`/ui-polish`）

### Context

上游 `landing-page-design`（MIT）是目前唯一「既管页面结构与转化文案、又给死数值」
（字号刻度吸附、间距表、嵌套圆角公式、hero 680px、动效基准曲线）的设计技能。
三件事实让它不能像 Trail of Bits 那四个一样直接原样塞进 `.claude/skills/` 就完事：

1. 上游 frontmatter 明写「**Use this skill whenever** building… ANY landing page,
   marketing site, web UI… **Always consult it before choosing** fonts, font sizes,
   spacing values…」—— 这是「全局接管」语气。
2. Part B 有硬性禁止项（禁 Inter/Roboto、禁背景渐变、字号必须落刻度、间距必须出表），
   与仓库已有的 5 品牌预设（`awesome-design-md`：Vercel=Vercel Sans/Geist、
   Linear=Inter…）、Liquid Glass 主题、`web-design-engineer` 的 oklch 声明**正面冲突**。
3. 正文里写着「this file wins」，而本项目的实际优先级是「用户当轮说的 > 品牌预设」。

直接 vendored 会让 `/ui-polish` 的既有设计维度互相打架，且冲突不可见。

### Decision

1. **只收一个技能，作为 `ui-polish` 的模式 `landing_page`（默认关）**，两步接线：
   `0.07` 声明 A/B 基线（`subcommand: declare-system`）、`9.53` 交付清单核对
   （`subcommand: ship-checklist`）。条件 `landing_page && landing_page_design_available`。
2. **vendored 副本只允许两处本地改动**，全部写进 `NOTICE.md`：frontmatter `description`
   收窄；文末追加「本项目集成约定」附录给出五方裁决顺序。**正文逐字节不动**，
   由 `skill-runner.test.js` 锁（三件套齐全 / NOTICE 写 MIT 不是 CC BY-SA / 附录仍在 /
   无悬空链接 / `invokeSkill` 能载入清单）。
3. **许可边界分开断言**：MIT 目录不得被写成 CC BY-SA，Trail of Bits 目录不得被写成 MIT。
   两个 `NOTICE.md` 各自的措辞都被测试锁住。
4. **顺带修正一处执行器/条件不一致**：`findResourceDir`（条件侧）以前只查
   `~/.mix-coding/skills`，而全局安装脚本把技能装到 `~/.mix-coding/.claude/skills`，
   于是**任何非本仓库目录**下 `impeccable_available` 等条件恒为 false —— `ui-polish`
   的 18 个 impeccable 步骤静默跳过，而下一条 `invokeSkill` 明明读得到同一个文件。
   现在条件侧与 `resolveSkillCandidates` 看同一批目录（`<project>/.claude`、
   `<project>/.agents`、`~/.mix-coding/.claude`、`~/.mix-coding`、包内）。

### Consequences

- 正向：落地页有了「结构 + 文案 + 数值 + 交付清单」的可执行条目，且不再与品牌预设抢
  同一批维度（裁决顺序写在 agent 真正会读的那份文件里，不是写在别处当文档）。
- 正向：跨项目 `impeccable` / `awesome-design-md` / `mobile-ui-review` 三个条件从恒假
  变成真实探测（`paths.test.js` 五条用例锁住）。
- 负向：多了一处 19 KB 的第三方文件需要跟上游同步；`NOTICE.md` 记了 commit 与改动清单，
  但**没有**逐文件 SHA-256（上游是单文件，正文一致性靠测试的 marker 断言）。
- 负向：`landing_page` 默认关 —— 用户不选就完全没有落地页规则。取舍理由：错误地全局
  接管比「没有」更贵；已把它写进 `ui-polish` 的模式菜单与 `.claude/scenes/README.md`。
- 不做：不把这个技能拆成「结构」和「视觉」两个技能分别挂到不同步骤 —— 上游的 A/B 是
  同一套方法论，拆开会丢失 A3「版式选择决定 B 段取哪几条」的耦合。

---

## ADR-029：一条永远给出同一个答案的检查不是信息 —— 冻结基线 + 只报增量

**状态**：已采纳（2026-10-30）

**背景**：

`review` 的外部工具层里，`skillspector`（NVIDIA 的技能安全扫描器）扫 `.claude/skills/` 与
`.claude/commands/` 的提示注入模式。输出形状是 `{ issues: [...] }`，处理器
`reportSkillspectorFindings` 用 `statusForFindings(total)` 判状态 —— 也就是 **`total > 0` 就 `warn`**。

本仓库实测 **105 条**（`Autonomous Decision Making` 22 / `Credential Access` 17 /
`Tool Parameter Abuse` 17 / `Hidden Instructions` 11 …；唯一的 CRITICAL 是
`sharp-edges/references/lang-php.md` 里 `eval(base64_decode())` 那句**反例** ——
扫描对象是技能与命令的 markdown，反例代码被 YARA `php_webshell_obfuscated` 命中是规则在正常工作）。

后果：**每一次 review 都挂同一条 warn、同一个数字**，没人会去看。warn 的意义是「有人得看一眼」；
一条永远为真的 warn 把注意力预算花光，等于把这条检查变成「结构上不可能给出新信息」的假证据 ——
与第二十二轮那个「永远为真的门禁」是同一类缺陷，只是方向相反：那边永远绿，这边永远黄。

**决策**：

1. **冻结基线代替绝对值**。新增 `claude-scene/src/data/skillspector-baseline.json`：
   `total` + `byRule`（按 `pattern` 计数）+ `bySeverity` + `note`（这批命中为什么已接受、怎么重生成）。
   基线进版本库，跟着 `files: ['src/']` 一起分包（放根目录或 `claude-scene/data/` 会发不出去）。
2. **只报增量**：某条规则计数高于基线（基线里没有的规则 base 记 0）→ `warn` + `warnKind: 'findings'`，
   消息点名 `规则 基线→现在`；与基线一致 → `pass`，但**数字照样写进消息**（pass ≠ 无问题）；
   低于基线 → `pass` + 「比基线少 N 条，可下调基线」（下降也要说，不许静默）。
3. **基线读不到 ≠ 没问题**：缺文件 / 形状不对（`total` 非非负整数、`byRule` 不是对象）→
   `skip` + `skipReason: 'input-missing'`。没有基线时把 105 条当 0 条是假绿，
   拿 105 条去判 warn 又是替人下结论 —— 只能说自己判不了。
4. **判定权在处理器**：`warnKind` / `skipReason` 由处理器声明（词表值），不靠引擎按文案猜。
5. **仍然不写 `skillspectorPassed` 门禁旗标**：发现项是第三方 skill 的指令模式与文档反例，
   本项目改不了。判 fail 是假红，写「通过」的旗标是假绿（`gate-flags.js` 里那条注释保留）。

**取舍**：

- 正向：这条检查从「每次都黄」变成「变了才黄」，涨的是哪条规则、涨几条一目了然。
  本轮现场就撞上第一次真实增量：另一个会话引入 `landing-page-design` skill → `Scope Creep 2→4`。
- 负向：新增技能必然先红一次，要有人**重生成基线**（接受）才回到 pass。这不是噪声 ——
  「新的第三方内容需要人看一眼」这件事被写进了流程。机器上没装 skillspector 时仍是 `skip`。
- 不做：不按 `references/` 路径白名单排除。那会把「反例被 YARA 命中」这个唯一的上下文移走，
  而它恰恰说明规则在工作。基线保留全部 105 条，快照性质写进 `note`。
- 不做：基线不自动更新。自动上调/下调等于替人接受第三方风险（同第二十九轮「超时是替你选了默认值」）。

## ADR-030：会过期又核不了的数字，不许写成事实

- 背景：第三十七轮盘点活的文档，发现三类「数字」混在事实里：
  ① 45 处 GitHub star 数（README 17 / README_EN 14 / security-toolchain 9 / ARCHITECTURE 2 / 补充 1）；
  ② 同一个上游、两个互相矛盾的条数 —— `ARCHITECTURE.md` 写「129 brand-level design systems」，
     `.claude/commands/ui-polish.md` 写「152 品牌设计系统」（同一份文件里还有 111 / 138 / 103 / 3）；
  ③ `docs/补充.md` 整份是一段粘进来的 AI 回答，靠 star 数、「2026 年 7 月开源后迅速爆发」、
     「内置了数百万级真实缺陷样本训练」撑起。
- 决定：**文档只写「读者在本机或按链接能核到」的事实。**热度指标（star 数）、
  上游目录条数一律不写；需要指路就写 `ls` 命令让人自己数。
- 守卫按「活的文档」划界（入口文档 + `docs/*.md` + `.claude/{commands,rules}/**.md`），
  台账（`progress.md` / `DECISIONS.md` / `docs/CHANGELOG.md`）与带「归档」横幅的历史提案不在此列 ——
  它们记录的是「哪一轮删了什么」，本来就该出现这些数字。
- 守卫**只拦两类**：star 数与上游品牌库条数。刻意不拦「35 presets / 2000+ icons」这类功能规模：
  一台正则分不清它和本仓库自己的真值，拦了就是假红（第三十六轮的教训：检测器扩大排除面
  或扩大命中面，两边都会变成噪声）。
- `docs/补充.md` 走第三十三轮的规矩整份删除：它的两份代码注释引用已改成直接述事，
  退役名单里加了它的名字（文件必须不存在 / 没有代码读它 / 活文档不许再点名它）。
- 代价与边界：文档会少一些「看着很权威」的数字。这是想要的 ——
  **一个数字如果没人能核、也不会有人回头改，它就是装饰，而装饰会被当成证据。**

---

## ADR-031：生成物不许冒充活文档，也不许在别人的项目里写我们的自传

**日期**：2026-10-30（第三十八轮）
**状态**：已采纳

### Background

`/docs arch`（`claude-scene/src/handlers/docs.js` 的 `handleDevDocs`）生成 `docs/architecture.md`。
本仓库那份产物是 2026-06-05 手跑一次、之后又手改了一半的混合体，页头却永远写着
「自动生成于那一天」。它同时暴露了四件事：

1. **模板里硬编码了本仓库的自传**：「| `src/commands/` | CLI 命令入口 |」「## 数据流」
   「本项目使用 mix-coding 系统，支持 28 个自动化工作流」（真值 26）。
   这不是「本仓库文档写错了」，而是**任何**用户项目跑一次都会被注入这些字。
2. **目录树静默 `slice(0, 80)`**、依赖表静默 `slice(0, 30)`：产物看起来完整，
   实际只覆盖一小段，且**不给任何省略提示**（那份产物只写出了 `Archon-dev/` 一棵子树）。
3. **探测不到技术栈就写「待补充」**，照样返回 success。
4. **无条件覆盖已有文件**：手写的架构文档，跑一次 `/docs arch` 就被销毁。

### Decision

1. **生成物必须自报身份**：首屏写 `<!-- generated-by: mix-coding /docs arch -->`，
   并在正文里说明「手改会在下次生成时被覆盖」。
2. **有标记才覆盖**：目标文件存在但没有该标记 → `skip` + `reason: 'input-invalid'`，
   一个字节都不动，并告诉用户「确认要重新生成请先删掉那个文件」。
   判断依据是文件内容而不是时间戳 —— 时间戳猜不出「谁写的」。
3. **截断必须写在脸上**：省略多少项、截到第几行/几层、依赖是「前 N 个 / 共 M 个」。
   静默截断比报错更坏：报错读者会重跑，静默截断读者会引用。
4. **模板里只允许出现「读者在那个目录里能自己核」的东西**（技术栈探测结果 / 目录树 /
   依赖表 / 指向 `CLAUDE.md` 的指引）。本仓库的模块说明、数据流、工作流条数一律不写 ——
   那些是这份仓库的事实，不是生成器的能力。
5. **空目录 `skip`（`input-missing`），不是 `pass`**：写一份只有标题的「架构文档」是假绿。
6. **仓库自己不存生成物**：`docs/architecture.md` 退役（唯一的活内容「报告产物契约」
   迁进 `ARCHITECTURE.md`）。它**不进退役名单** —— 那个名字作为生成器的输出路径是正当的，
   错的是「仓库里自己存一份」。配套守卫：活文档不许自称「自动生成」（见 ADR-030 的扫描面）。
7. **重写只动标记之间，且必须「字节级幂等」**（第四十二轮补齐 `handleChangelog`）：
   标记之外的内容属于人，一个字节都不许动；同一份输入连跑两次，**内容一样、字节也得一样**
   —— 只多一个换行也是 bug，因为它让每次提交都挂着一个「无变化」的 diff，
   于是真正的变化淹没在噪声里。配套：没有标记的文件 `skip`（`input-invalid`）、
   零提交 `skip`（`input-missing`）、空仓库（`git log` 直接 throw）也是 `input-missing`
   而不是 `warn` —— 「没东西可写」和「写失败了」是两件事。

### Consequences

- 用户项目第一次跑 `/docs arch` 得一份诚实但朴素的文档；第二次跑会覆盖，手改想留住
  就必须删掉标记 —— 这个摩擦是有意的：**它逼人决定「这份文档是生成的还是手写的」。**
- 本仓库从此没有 `docs/architecture.md`。`DECISIONS.md` 里指向它的那句已改向
  `ARCHITECTURE.md`「报告产物契约」。
- 遗留债务（未在本轮处理）：`.claude/reviews/` 里的运行产物。该目录已 gitignore，
  本地 94 份，**被跟踪的只有 4 份残留**（3 份 `huashu-expert-review-*.md` +
  `review-report-20260629.md`，后者表里仍是那天的「✅ 通过」）。同一个病
  （运行产物冒充结论），但扫描面在 `.claude/reviews/`。
  实测命令：`ls .claude/reviews/*.md | wc -l` 与 `git ls-files .claude/reviews`。

## ADR-032：门禁判的是本次提交，不是工作区

**状态**：已采纳（2026-10-30，第四十二轮）

### 背景

`.husky/pre-commit` 的第 4 道守卫是这么写的：

```sh
node scripts/scan-scenes.cjs > /dev/null
if ! git diff --quiet -- scripts/scenes-stats.json; then
  echo "❌ scripts/scenes-stats.json 不是最新…"; exit 1
fi
```

它对**任何**提交都无条件跑：重算 `scenes-stats.json`，再看工作区里这个文件是否有 diff。

后果在第四十二轮实测撞了两次：同一个工作区里有另一个会话改了
`claude-scene/scenes/new-project.json`（`（65步）`→`（70步）`）却还没提交，于是
**我的**提交（三个 markdown 文件）被判「scenes-stats.json 陈旧」而拦下。
四道分开跑全 `EXIT=0`，只有 `git diff --stat -- scripts/scenes-stats.json` 有一行差异。

这不是「守卫太严」的问题，是**守卫看错了对象**：它拿「工作区当前状态」去判
「这一次提交的内容」。工作区是被所有人共享的、随时在变的一张桌面，提交是其中的一个快照。

### 决定

判据换成**本次提交**：

```sh
scenes_staged=$(git diff --cached --name-only --diff-filter=ACMR -- 'claude-scene/scenes/*.json')
stats_staged=$(git diff --cached --name-only --diff-filter=ACMR -- 'scripts/scenes-stats.json')
```

三支：

1. 两个都空 → 明说「（本次提交没碰场景文件 / scenes-stats.json，跳过这一道）」，
   **跳过而不是假过** —— 跳过会打在屏幕上，假过不会。
2. 改了场景、没带 stats → 拦住，并**点名是哪个场景文件**（`❌ 改了 <file> 却没提交
   scripts/scenes-stats.json`）。
3. 两者都在 → 重算 + `git diff --quiet` 验新鲜度（原逻辑保留）。

### 理由

- **结论必须和对象对上**（ADR-027 的同族错误）：「文件在 10:00 时是新鲜的」与「现在新鲜」
  是两个事实；「工作区干净」与「本次提交干净」同样是两个事实。
- 一个守卫若会对**任意**提交变红，它就不是守卫，是路障 —— 大家的第一反应是
  `--no-verify`（本仓库第三十九轮已经出现过一次 `--no-verify`，原因正是这类假红）。
- 假红和假绿同源：都让人不再相信退出码。

### 代价与后果

- 本地改了场景却**没 stage** 就提交别的文件时，这一道看不见那个改动 —— 那是正确的：
  它不在这次提交里。真漏了由 CI / 全量测试 / 下一次提交兜住。
- `gate-honesty.test.js` 必须把 `GIT_INDEX_FILE` 指向替身索引：判据换成 `--cached`
  之后，测试若读宿主真实暂存区，测试的红绿就取决于「谁刚好 staged 了场景文件」——
  正好是这一轮要消灭的那种不确定性。为此新增 `stagedSceneEditIndex()`：拷一份
  `.git/index` 到临时目录，`git hash-object -w` 造一个改了 `review.json` 的 blob，
  `git update-index --cacheinfo` 塞进去，全程不碰真实 index 与工作区。
- 显式约束：**测试不许吃宿主环境**（同 ADR-029 的「永远给同一个答案的检查不是信息」）。

## ADR-033：生成器只覆盖自己写的文件，也只回收自己写的文件

**状态**：已采纳（2026-10-30，第四十三轮）

### 背景

`/docs api`（`handleApiDocs`）与 `/docs changelog`、`/docs arch` 是同一套思路写出来的：
无条件 `writeFileSync` 覆盖目标路径、从不清理自己上一次的产物、也从不说明自己没认出来的
东西。三个里面它是最后一个修的 —— 因为它此前只有一条测试（`false-green.test.js` 里的
「没有 src 目录 → skip」），而它的四个缺陷每一个都恰好落在那条测试的盲区外。

四个缺陷里最要紧的不是「覆盖」，是**覆盖面与产物说的不一致**：文档标着 `## 导出`，
实际只收录 `export function|class|const|interface|type NAME` 这一种写法；
`export default` / `export { … }` / `export * from` 被静默丢掉。一个「看起来完整」的
文档比没有文档更糟 —— 人会照着它判断「这个模块没什么好用的东西」。

### 决定

1. **归属靠标记，不靠路径**：生成物首屏带 `<!-- generated-by: mix-coding /docs api -->`；
   写之前先看目标文件有没有这个标记。**没有标记 = 人的文件，跳过并在返回值里点名**，
   一个字节都不动。想接管某份文件，人删掉那行标记即可。
2. **回收只回收自己的**：写完按「带标记 + 本次没产出」删除 `docs/api/*.md` 里的过期产物
   （模块被删/改名后，旧文档没人会去删）；无标记的文件不在回收面内。
3. **没认出来的写法写在产物里，而不是只写在心里**：该模块有 `export default` 等写法时，
   文档末尾多一节 `## 未收录`，明说「**N** 处本工具不认识的导出写法，没有写进上面那一节；
   不是它们不存在，是这个提取正则认不出来」。一条声明都提取不到时，`skip` 的消息里
   同样报出这个数量。
4. **「出错了」和「没输入」是两件事**：读写的异常 → `fail`（以前 `console.log` 一句然后
   落到 `skip`）；没有源目录 / 没有可提取声明 → `skip`(`input-missing`)；同名文件全是
   手写的 → `skip`(`input-invalid`)，且若顺手清理过过期产物也要报出来。
   四个分支都返回显式 `{status, reason?, message}` —— 成功分支以前返回的是裸字符串。

### 理由

- 与 ADR-031（生成物自报身份、有标记才覆盖）是同一条，只是换了个生成器。**规矩要么
  统一执行，要么就只是「刚好这次没踩到」。**
- 生成器是最容易造成**静默数据损失**的一类代码：它不报错、不打日志、退出码 0，
  人只有在需要那份手写文档时才发现没了。所以「要不要覆盖」必须由**文件自己的内容**
  决定，不能由「路径看起来是生成目录」决定。
- 过期产物同理：一个描述不存在模块的文档不会被任何测试/门禁抓到，它只是慢慢变假。
  生成器既然接管了这个目录，就该连「上一次我写的东西已经不成立」一起负责。

### 代价与后果

- 手写文档与生成文档**不能共存于同一路径**：要手写就删标记（或换个文件名）。
  这是有意的 —— 合并手写与生成内容的正确性没法用一个标记判断，宁可让人明确选边。
- 回收是**删除操作**，所以判据必须窄：只删「带标记 + 本次未产出」的 `docs/api/*.md`，
  不递归、不碰子目录、不碰非 `.md`。
- 提取器仍然只认一种声明写法。这一轮没有扩正则（扩了也只是把「认不出」往后推一格），
  而是把「认不出」变成**产物的一部分**。真需要完整 API 文档时应换工具（TS 编译器 API），
  这不在本 ADR 的承诺范围内。

## ADR-034：`.gitignore` 声明为产物的目录里，不许有文件入库

**状态**：已采纳（2026-10-30，第四十四轮）

### 背景

`.gitignore` 第 130 行起有一组「场景运行产物（每次 review 生成，不入库）」：
`.claude/reviews/`、`.claude/infographics/`、`.claude/logs/`、`.claude/memory/`。
政策写得很清楚。但 `.claude/reviews/` 里有 **4 份文件是 tracked** 的
（`.gitignore` 对已跟踪文件无效，所以它们一直躺在库里）：

- `review-report-20260629.md`：一份 95 行的评审报告，评审对象是「删掉一个空的内存 JSON」，
  10 项门禁全绿、判定「可以合并」。它记录的是**那一次运行**，不是这个项目的任何事实。
- `huashu-expert-review-*.md` × 3：五维打分（39/50，创新性 5/10 待修）。分数每次跑都会变，
  被评的 UI 之后也改过 —— 既不能核，也不构成结论。

在此之前，这份残留被记在 `progress.md` 的「开放问题」里，写的是「删不删由人定」。
这一轮把它定了。

### 决定

1. **撤出跟踪**（`git rm --cached`），文件留在磁盘上（目录本来就被 ignore）；
   原文仍在 git 历史里，随时 `git show <commit>:.claude/reviews/<file>` 可取回。
2. **加守卫**（`run-artifacts-untracked.test.js`）：上述 4 个目录里 `git ls-files` 必须为空；
   同时断言这 4 个目录**确实**出现在 `.gitignore` 里（否则「空」不说明任何事）；
   再加一条**判据有效性自检** —— 拿一个已知有内容的目录跑同一个函数，必须列出 10 个以上文件。
3. 这三条缺一不可：只要没有第三条，`git` 调用坏掉时会「因为空而全绿」，守卫变成假证据。

### 理由

- **政策与实际必须对上**：`.gitignore` 已经表过态的东西，库里就不该有例外。留着 4 份等于
  「规则贴墙上，例外在抽屉里」—— 下一个人无法从仓库判断这些到底算不算产物。
- **运行产物不是知识**：一份「删了一个空文件、门禁全绿」的报告，一年后既不能核（源已变）
  也不能用（没有结论留下来）。把 per-run 快照入库，只会让人以为它描述了现在。
- **撤出跟踪 ≠ 销毁**：文件在磁盘、在历史上都还在。真正被去掉的只是「每次 clone 都带上它」。
- 与 ADR-025（没人读的配置就是死配置）、ADR-030（会过期又核不了的数字不许写成事实）同族：
  **不该跟着仓库走的东西，就别让它跟着仓库走。**

### 代价与后果

- 想长期保留某一份评审结论时，唯一的办法是把**结论**（不是报告全文）写进 `DECISIONS.md`
  或 `progress.md` —— 这两处本来就承担「留下判断」的职责。
- 守卫用的是「目录名单」而不是「扫 `.gitignore` 自动推导」：自动推导得解析 gitignore 语义
  （`!` 取反、`**`、嵌套），为了 4 个目录不值得；名单写错时第三条自检会兜住。
- 用 `git add -f` 仍能绕过守卫入库 —— 但那时测试会立刻红，而且红的信息是
  「这个目录被声明为产物，里面却有 tracked 文件」，比事后再清理便宜。

## ADR-035：输入框里那行注释是 UI 文案，不是说明书

**状态**：已采纳（2026-10-30，第四十五轮）

### 背景

用户敲 `/` 时，picker 每个命令后面显示一行注释 —— 也就是各命令文件 frontmatter 的
`description:`。它是用户**唯一**会读到的说明，而我们把它当成了文档摘要来写：

- `.pi/prompts/*.md`（pi / percho 的 picker 真正读的目录，同步自仓库）33 条全是同一句式：
  `Run Mix-Coding System <id> workflow via scene engine` —— 只有命令名不同，等于没写；
  而且 0 条中文。
- `.claude/commands/new-project.md` 804 字符，把 65 步工作流逐步塞进「一句话」；
  `ui-polish.md` 557 字符。picker 一行就截断，剩下的字只存在于文件里。
- 退役别名写 `Alias to review workflow (Mix-Coding System)`：说了「是别名」，没说「该敲什么」。

### 决定

1. **两处 `description:` 一律写成简要中文，≤ 30 字**，内容 = 「做什么 + 关键路径」，
   不写步数、不写实现细节、不写「通过 scene engine 执行」这类实现信息（用户不关心）。
2. **只改 frontmatter 那一行**，正文保持原样：正文承担流程说明与步数声明，
   步数的真值来源仍是场景 `flow`，由 `command-doc-steps.test.js` 守着。
3. **退役别名必须点名替代命令**：`已退役 → 用 /review`。别名存在的唯一意义就是
   把人送到新命令，写不出「去哪」的别名不如删掉。
4. **加守卫** `picker-descriptions.test.js`：非空 / 有中文 / ≤ 30 字 / 别名点名 +
   替代命令真实存在 / 33 条里不同文本 > 25 种；并有一条「目录里扫到 30 份以上」的自检，
   防止路径写错时前几条「因为空而全绿」。

### 理由

- **一行注释的价值是「让人选得动」**：33 行都写「Run ... workflow via scene engine」，
  用户在 `/review` 和 `/refactor` 之间没有任何依据，只能靠猜或先跑一次。
- **长度不是风格问题**：picker 一行装不下 804 字符，超出的部分不是「补充信息」，
  而是**看不见的信息**——写进被截断区域等于没写，还让文件看起来更完整。
- **同一个数字只允许一个真值来源**（第十二轮起的既定原则）：步数在注释里再写一遍，
  就是第二个真值来源，场景每加两步它就落后两步。删掉注释里的步数，`command-doc-steps`
  的 20 条正文声明照旧可核。
- 与 ADR-030（会过期又核不了的数字不许写成事实）、ADR-031（活的文档不许自称自动生成）同族：
  **文案只写当前为真、且读者一眼能核的东西。**

### 代价

- 英文使用者读中文注释。取舍：这个仓库的 ledger、CHANGELOG、progress、ADR 全是中文，
  面向的读者就是中文使用者；要英文版应另建一份，而不是让两件事共用一行。
- 30 字上限会逼着删信息（本轮 `cicd`、`release` 各因超 1 字被改短）。
  这是有意的：picker 里超过一行的内容读不到，逼迫作者挑最重要的那件事。

---

## ADR-036：退役 = 删掉，不是留墓碑

**状态**：已采纳（2026-10-30，第四十六轮）

### 背景

第二十四轮把 8 个场景合并进别的场景（`hunt`→`/review`，`e2e` `monitor`→`/setup`，
`audit` `analyze`→`/review`，`design` `polish`→`/ui-polish`，`simplify`→`/refactor`），
场景 JSON 当场删了，但 `.pi/prompts/` 里留下了 7 份别名 stub —— 正文一句话
「X 已合并进 Y，请运行 /Y」，照样被 picker 列出来、照样能被敲响。

于是「退役」只退了引擎，没退入口：用户敲 `/audit` 会真的启动 review 场景，
`retired-commands.test.js` 也只能要求文档把它写成「旧名」，管不到提示词文件本身。

### 决定

1. **退役的工作流不许留可执行外壳**。别名 stub 不是「兼容层」，是**假活**：
   它让一个已经不存在的东西看起来还在，而且它路由的行为在替代命令改语义后没有任何人复核。
   要兼容就写文档，不要写文件。
2. **只允许留两种痕迹，且都不可被敲响**：
   - **迁移表**（文档里标了「旧名 / 已合并」的行）—— 说明，不是入口；
   - **清理名单**（`scripts/sync-prompts.mjs` 的 `RETIRED_PROMPTS`）—— 用来把老安装机上
     那几份删掉；如果连名单也删了，已经装过的人会永远留着墓碑。
3. **提示词集合必须等于场景集合**，写成断言。这条不变量比逐个点名更有用：
   多出来的那一份必然是墓碑，少的那一份必然是「pi 里调不到的场景」。
4. **退役名单只留一份真值**：测试从 `scripts/sync-prompts.mjs` 导入，不在测试里抄一遍。
   两份名单迟早不一致，而不一致的表现是「守卫一直绿」。

### 理由

- **能敲响的东西就是入口**，不管它自称什么。用户不读 stub 正文，只看见 picker 里多一行。
- 与 ADR-026（入口文档点名的命令必须真存在）成对：那条禁止「文档点名不存在的命令」，
  这条禁止「不存在的命令还留着能敲的文件」—— 两者是同一件事的两面。
- 与 ADR-030（会过期又核不了的数字不许写成事实）同族：**墓碑是「会过期又核不了的状态」**，
  它写着「已合并进 review」，但没人核 review 是否还是它指向的东西。
- 删除比保留便宜：留着的代价是每次 review 改语义都要回头确认别名是否还成立。

### 代价

- 老用户敲 `/audit` 从此没有任何反应（之前会静默跑 review）。取舍：迁移表 + CHANGELOG 写清了
  「去哪」，而且**静默路由**本身才是更难排查的那一种 —— 用户以为跑的是自己点的那个命令。
- 删除是不可逆的（历史里还在，但 picker 里不会再有）。这正是「退役」该有的表现。

---

## ADR-037：平台副本也是活文档；同一个豁免只允许一份实现

- **日期**：2026-10-30（第四十七轮）
- **状态**：已采纳
- **背景**：第四十六轮删净了 7 份别名 stub，用户随即说「更新 readme 等文档」。一查发现四处仍在
  教人跑退役命令，其中最严重的一处是 `.codex/agents/scene-runner.toml` —— 它把 `hunt` `e2e` `monitor`
  当成现存场景列着，还给 `/spec` 指了个名叫 `analyze` 的场景。两个守卫都没说话：
  `doc-claims` 扫不到 `.toml`；`retired-commands` 的语料清单里，`.zcode/plugins/<包>/<版本>/`
  被当作「已发布版本的冻结副本」**故意排除**了。

### 决定

1. **平台会读到的副本就是活文档，一个都不能排除。**
   `.codex/agents/*.toml`（Codex 的 agent 定义）、`.zcode/plugins/<包>/<版本>/skills/*/SKILL.md`
   （ZCode 实际安装的 skill 内容）都在语料里。理由：这些文件的内容直接变成那个平台 agent 的指令 ——
   「它只是某个版本的冻结快照」只是版本管理上的说法，agent 不读版本号。
2. **扫盘，不写死路径**。版本号目录会变（`0.1.0` → `0.2.0`），写死等于下次升级后守卫静默失效。
3. **守卫必须自带「扫描面没塌」自检**：扫到 0 份时，那些「零违规」不说明任何事
   （与 ADR-029 同族：永远给同一个答案的检查不是信息）。新增断言：语料 > 40 份、
   至少一份 `.toml`、至少一份 `.zcode/plugins/...`。
4. **同一个豁免只允许一份实现**。原先「旧命令表的行整表豁免」这条规则只写在
   `retired-commands.test.js` 里，`doc-claims.test.js` 只有逐行「旧名」标记 —— 同一个
   AGENTS.md 映射表，一条守卫判合法、另一条判违规（本轮就是这么被自己绊住的）。
   抽成 `claude-scene/src/lib/legacy-table.js` 的 `legacyRows()`，两个守卫共用，配 6 例单测
   （含「普通表格不豁免」「散句不豁免」这两条判据有效性）。

### 代价

- 改 `.zcode/plugins/<版本>/` 的内容，意味着这个目录不再等于「0.1.0 发布时的那份字节」。
  取舍：一份读起来像活的、但内容是错的副本，比版本纯度更贵（ADR-026 的同一理由）。
- 语料面变大：以后任何平台副本里出现旧命令都会红。这正是想要的（假活必须在入口处拦住，
  而不是等用户敲了没反应），但也意味着新增平台时要顺手把副本路径填进语料。

---

## ADR-038：文档点名的清单必须对着真值核；文档给命令，不给结论

- **日期**：2026-10-30（第四十八轮）
- **状态**：已采纳
- **背景**：`docs/testing-guards.md` 是「怎么确认脚下的绿色是真的」的说明书，而它自己写着
  2026-06 的基线（测试数、守卫例数、探测器有效数），之后一年没人回来核；同节还有
  「`npx knip` 无 unused」这种**当天的结论**。更根本的是：它是一份**没有任何文件链接**的孤儿文档。

### 决定

1. **文档里的名单要对着真值核，不许手抄。** §2 的守卫文件表必须等于 `package.json` 的
   `test:guards` 名单（脚本是真值，文档是它的呈现）；这类「文档点名 → 真值存在」的比对
   一律写成守卫（`testing-guards-doc.test.js`），而不是靠人记得同步。
2. **文档给命令，不给结论。** 「跑什么、看哪一行」不会过期；「结果是 0 / 无 unused / 12/12 有效」
   会。凡是要读的人自己该看到的数字，文档只指路。
3. **数量写成占位符**（`N/M`），M 指向脚本里的那份清单。占位符本身也由守卫盯着 ——
   改回定值就红。
4. **不许「看起来像陈腐」就删。** 本轮差点删掉一条真话（`npx knip` 确实装着且 exit 0），
   是探针反常地绿了才拦住。顺序必须是：**先让探针红 → 再改文档**。
5. **孤儿文档要接上。** 没人链接的说明书等于死文件（与 ADR-030 同族：没人核的事实不算事实）。
   接法：入口文档指一行 + 进 `doc-claims` 语料。

### 代价

- 每次给 `test:guards` 加一份守卫，得同时改文档 §2，否则红。这是想要的耦合 ——
  不然文档里的名单会慢慢变成历史。
- 「给命令不给结论」会让文档少一点「一眼看到成绩」的爽感。取舍：**读者本来就要自己跑一遍**
  （他不跑就不知道绿色是真的，这正是这份文档的主题）。

---

## ADR-039：`mythos_agent_*` 六项增强保留 —— 「优雅降级」不是缺陷

- **日期**：2026-10-31（第五十五轮）
- **状态**：已采纳
- **背景**：第五十轮清点死配置（ADR-025）时扫到 `claude-scene/src/lib/enhancements.js` 的
  `RAW_REGISTRY` 里 6 条 `mythos_agent_*`：
  `review` / `release` / `bugfix` / `feature` / `deps` / `refactor`，
  全部 `needs: 'mythosAgent'`，探测方式是 `execSync('mythos-agent --version')`。
  本机 `which mythos-agent` **找不到** —— 于是这 6 项永远不会进菜单。

  第一反应是「永远不会触发 = 死配置，按 ADR-025 删掉」。**这个判断错了。**

### 决定

**保留这 6 项，不删。** 三条理由：

1. **它不是死配置，是活的降级路径。** `applyEnhancements` 第三十一轮起会把不满足条件的项
   如实披露：`⚙ 未提供的增强项（本机不满足条件，既不进菜单也不会执行）: N 项` + 每项一行
   原因。也就是说「本机没装」这件事**是可见的**，不是一个静默吞掉的空分支 ——
   和 ADR-025 要删的「没人读的配置」是两回事（那个真没人读，这个有人读且会打印）。
2. **删掉就没人知道有这个能力。** 这 6 项是 mythos-agent 这个外部工具在本项目里的唯一接口。
   删了之后，装了 mythos-agent 的人不会看到任何提示说「你有 6 项增强可用」，得自己去读源码。
   与 ADR-030 同族：**信息不该因为「本机暂时没有」而消失**。
3. **探测是运行时求值，不是编译期常量。** `needs: 'mythosAgent'` 每次跑场景都会重新
   `execSync` 探测一遍。今天没装不代表明天不装 —— 把它写成需要改代码才能恢复，成本不对等。

### 与 ADR-025 的边界

ADR-025 说「没人读的配置就是死配置」，这条说「有人读、会披露、只是条件不满足的配置是活的」。
分界线是**读的人存不存在**，不是**值有没有生效**：

| 情况 | 处置 |
|---|---|
| 没有任何代码读这个键 | 删（ADR-025） |
| 有代码读、读到后走的是「静默跳过 / 空分支」 | 删，或补披露（ADR-025 的修法） |
| 有代码读、且会**如实告诉用户为什么没生效** | **保留**（本条） |

### 代价

- `claude-scene/knip.json` 要留 `ignoreBinaries: ['mythos-agent']` —— 一个永远在豁免名单上的
  条目。这是有意的：knip 报的是「这个二进制没被用」，而它确实没在本机被用，
  但代码里有它的探测表达式。
- 每次跑 `applyEnhancements` 都多一次 `execSync`（失败得很快，实测无感）。
- 文档 `.claude/rules/conditional/enhancements.md` 第 11 行明写「**本文件不记录机器状态**」——
  所以文档里这 6 项只写「仅建议（勾了不触发步骤）」，不写「本机没装」。想知道本机情况，
  跑一次任意场景看开头那段披露。

### 怎么复核这条决定还成立

```bash
# 本机有没有（决定菜单会不会出现）
which mythos-agent
# 六个键还在不在（决定能力还宣不宣称）—— 注意只数 `key:` 行，
# 直接 grep `mythos_agent_` 会多得 1（模块顶部的注释里也有一个）
grep -c "key: 'mythos_agent_" claude-scene/src/lib/enhancements.js    # 期望 6
# 披露路径还在不在（决定「保留」是否合理）—— `UNAVAILABLE_REASON` 是模块内部的，
# 导出的只有 `DETECTOR_HINTS`（键名 `mythosAgent`，不是 `mythos_agent`）
node -e "import('./claude-scene/src/lib/enhancements.js').then(m=>console.log(m.DETECTOR_HINTS.mythosAgent))"
```

---

## ADR-040：Percho 压缩的摘要长度由 `model.maxTokens` 决定，不是 `reserveTokens`

**背景**：Percho 报 `Summarization failed: generation hit the token cap and the summary is incomplete`。
排查过程中（包括本项目的对话记录里）出现过两种错误说法：

1. 「摘要输出预算 = `min(0.8 × reserveTokens, model.maxTokens)`」—— **这个公式在 Percho 0.6.5
   的 `app.asar` 里不存在**；
2. 「把 `reserveTokens` 调大就能让摘要写更长」—— **不成立**。

### 决定

**记机制以源码为准，不以「看起来很像」的公式为准。** 三条实证结论：

| 层 | 实际实现 | 位置 |
|---|---|---|
| 触发 | `contextTokens > contextWindow - reserveTokens` | 压缩调度 |
| 摘要上限 | `min(model.maxTokens, contextWindow - 当前对话token - 4096)`，`contextWindow<=0` 时直接 `model.maxTokens` | `clampMaxTokensToContext()` |
| 自定义 provider 兜底 | `maxTokens ?? 16384`、`contextWindow ?? 128000` | 模型定义归一化 |

`generateSummary()` 的第三个参数签名就是证据：

```js
// Unused. Kept for existing callers; summaries use the model's output limit (#9512).
_reserveTokens: number | undefined,
```

`reserveTokens` 只是「留多少空闲空间」的门槛 —— 调大让压缩**更早**触发，跟摘要长度无关。
`stopReason === 'length'` 才是 `generation hit the token cap` 的来源：模型正好吐满
`maxTokens` 被切断。

### 为什么值得单独立一条 ADR

调错开关的代价不是「没修好」，是**以为修好了**。`reserveTokens` 躺在 `settings.json` 的
`compaction` 下面，名字里都带「compaction」，看起来就是压缩调参；而真正管长度的
`maxTokens` 在另一个文件（`models.json`）里，还是可选字段、缺了会静默落到 16384。
两个文件、两个语义、一个显眼一个不显眼 —— 这正是会反复踩的地方。

### 代价与边界

- 每换一个 Percho 版本，`docs/percho-compaction.md` 里的两条复核命令要重跑一遍
  （对 `app.asar` 做字符串定位，命中即成立，不命中说明实现变了）。
- 改 `settings.json` / `models.json` **必须重启 Percho** —— 只在启动时读一次。
  这条无法用测试钉住，只能写进文档。
- **不擅自改用户的付费 provider 配置**：`niu` 的 `glm-5.3` 缺 `maxTokens`、与另外两个
  provider 不一致，已在 `progress.md` 记录并留给用户决定（取决于上游是否接受 32768）。

### 怎么复核这条决定还成立

```bash
ASAR="C:/Users/Administrator/AppData/Local/Programs/Percho/resources/app.asar"

# 1. reserveTokens 是否仍是 Unused（命中 = 结论成立）
node -e "const s=require('fs').readFileSync(process.argv[1]).toString('latin1');
const i=s.indexOf('summaries use the model\'s output limit');
console.log(i>0 ? s.slice(i-200,i+120).replace(/[^\x20-\x7e]/g,'?') : '未命中 → 实现变了，重读')" "$ASAR"

# 2. 自定义 provider 的兜底是否仍是 16384
node -e "const s=require('fs').readFileSync(process.argv[1]).toString('latin1');
const i=s.indexOf('maxTokens:definition.maxTokens??16384');
console.log(i>0 ? '兜底仍是 16384' : '未命中 → 兜底变了，重读')" "$ASAR"
```

---

## ADR-041：CRAP 门禁 —— 独立命令 + 基线回归，并作为 `/review` 的可选勾选项（咨询式、不阻断）

- **日期**：2026-11-07（2026-11-07 修订：接入 `/review` 可选步骤）
- **状态**：已采纳
- **背景**：评估 `unclebob/ub-mode` 是否适合加入本项目。它是纯提示词技能（4KB `SKILL.md`，
  无代码），内容与本项目 `core-rules.md` / `mattpocock` 技能重复 70%+，唯一真缺口是函数级
  **CRAP** 指数（`CC²×(1−cov)³+CC`）——现有门禁只有「复杂度≤130%」「jscpd 重复」
  「Stryker 变异」「覆盖率」各自为政，没人把复杂度×覆盖率合成一个函数级分值。

  真覆盖率实测（1200 函数）：**454 个 CRAP>10（37.8%）**、305>15、154>30。两次独立全量
  覆盖率运行（1600 用例全绿，~25s）数字稳定。

### 决定

1. **不 vendor `ub-mode` 技能正文**——与 `core-rules.md`/`mattpocock` 重复，且会制造双源真相。
   不放 `mutator`（Stryker 已覆盖变异）、不放 `dryer`（jscpd 已覆盖重复）。
2. **采 `crapper`（0BSD，Python≥3.11）**。判据唯一落在 `claude-scene/src/lib/crap-tool.js`
   （`findCrapper` / `parseEdn` / `runCrapperEdn` / `evaluate`），独立命令
   `npm run crap` / `crap:top` / `crap:update` / `crap:nocov`（`scripts/crap-gate.mjs`）
   与 `/review` 的 crap 步骤**共用这一份实现**——判据只有一处，不制造双源真相。
3. **用「基线回归」而非绝对值门禁**：`claude-scene/src/data/crap-baseline.json` 冻结历史高分函数
   （454 个历史债 + 4 个 CRAP 步骤的 IO 编排函数，共 458），只对「新增 / 超基线」的函数报红。
   其中 `lib/crap-tool.js` 的判据核心（`parseEdn`/`evaluate`）已补单测压到 CRAP≤10；
   `handleCrap`(CC=12) 等编排函数即使满覆盖也 >10，作为「已接受债务」记入基线——不是没测，而是 CRAP 的复杂度项（CC²）本身就把它顶过阈值，只能靠拆函数解决。理由：37.8% 一旦硬卡 `<10` 会卡死引擎，
   违反本项目「候选≠阻断」纪律（见 `vendored-skills.md` 的 insecure-defaults 同款教训）。
4. **作为 `/review` 的「可选勾选项」接入**（`review.json` 新增 `crap_check` 选项，**默认关**；
   对应用户显式勾选才跑。step 2.94 `action: crap`）。它**永远 `warn` / `skip`，绝不 `fail`**：
   勾了只是「顺手要一份重构优先表」，不硬卡审查——与「候选≠阻断」一致。
5. **`crap:top` 是主用法**：按 CRAP 从高到低列出最该重构的函数，作为 `/refactor` 的输入。
   在 `/review` 里，handler 输出的也是「最该重构的 Top N」+ 计数，而非「哪些不合格」。

### 为什么接 `/review`，但仍做成「可选 + 咨询式」

- **用户决定权**：CRAP 是重构辅助，不是每次审查都该背的负担。所以做成默认关的勾选项，
  由用户按需开启——想看成一张表就勾，不想就跳过，不给每轮 `/review` 强加全量扫描。
- **咨询式、不阻断**：handler 返回 `warn`（有发现）/ `skip`（工具缺失或无覆盖率），
  门禁只把 `fail`/`blocked` 判失败，所以勾了不硬卡审查。避免 37.8% 历史债一次全红。
- **单一真相未被破坏**：`scripts/crap-gate.mjs` 与 handler **共用 `lib/crap-tool.js`**，
  判据没有第二份实现；handler 是「消费者」，不是「另一个判据」。
- **诚实取数**：目标项目已有 `coverage/lcov.info` 才计 CRAP；没有就退化为只测复杂度
  （CRAP=N/A）并如实 `skip`，不在 `/review` 里替目标项目现跑测试（慢 + 改人产物）。
- **不碰被改脏的 `review.js`**：只改 `review.json` + `external-tool-checks.js` + `actions.js`，
  避开另一会话正在改的 `review.js`，维持「手术式」纪律。

### 代价

- 依赖 Python（crapper）。发现顺序：`$CRAPPER` → PATH → `~/.mix-coding/venvs/crapper`
  → `python -m crapper` → `uvx`；都没有则 exit 2 / handler 诚实 `skip`（环境缺失 ≠ 通过）。
- 基线会随重构/覆盖率变化「腐化」，需在有意改动后 `npm run crap:update` 重落。
- `/review` 里那步只在目标项目**已有** `coverage/lcov.info` 时才算 CRAP；否则只报复杂度。
- 覆盖率运行会对慢 spawn 测试（`secret-scan` 真实 git，~12.5s）放宽到 `--testTimeout=60000`，
  避免假红——只调时间预算，不动断言（同 `vitest.config.ts` 已有注释的理由）。
- 新增一个 action（`crap`/`crap-check`）会改动 README 的 action/handler 统计，需同步
  `npm run doc:update`（`check-action-stats` 会核对数字）。

### 怎么复核这条决定还成立

```bash
# 1. 独立命令在、能跑（无基线时先落基线，有基线时 enforce）（要 crapper，见发现顺序）
npm run crap:nocov        # 不需要覆盖率，秒级，只看复杂度
# 2. 基线冻结了多少高 CRAP 函数（454 历史债 + 4 编排）
node -e "console.log(require('./claude-scene/src/data/crap-baseline.json').overThreshold)"  # 期望 458
# 5. 真覆盖率下跑独立命令应当零回归（gate 对自己仓库是绿的）
npm run crap -- --json   # 期望 ok:true, regressions:0
# 3. 判据只此一处（scripts 与 handler 都只 import lib，无第二份实现）
grep -rl "crap-baseline.json" scripts/ claude-scene/src/lib/   # 命中在 lib/crap-tool.js
# 4. /review 是可选勾选项（默认关 + warn 不 fail）
grep -n "crap_check\|handleCrap" .claude/scenes/review.json claude-scene/src/actions.js
```

---

## ADR-042：外部设计技能只并入现有工作流，不新建第二个移动端技能

- **日期**：2026-11-14
- **状态**：已采纳
- **背景**：有人提议引入两个外部仓库。评估结论差异很大：

  | 判据 | `roslovets/AppDesignerPro` | `awesome-skills/mobile-app-design` |
  |---|---|---|
  | 技术栈 | MATLAB（需 R2018b+ 商业授权） | RN/iOS/Android（缺 Flutter） |
  | 可被 agent 调用 | ❌ 只有 MATLAB 函数 | ✅ `SKILL.md` 原生 |
  | 与现有重叠 | 与 daisyui/open-design/huashu 完全重叠 | 部分重叠（审查清单 vs 设计判据） |
  | LICENSE | 无 | 无 |
  | 维护 | 2021 停更 | 单 commit（2026-02-05） |

  第一个**不引入**（栈不符 + 无许可 + 停更，只能当灵感）。第二个的价值点在
  「新画屏幕时按什么规范做」——而仓库原本只有审查侧清单（`mobile-ui-review`），
  没有设计侧判据，是个真缺口。

### 决定

1. **不新建 `mobile-design-standards` 技能**。两个移动端技能会让「数值标准」出现双源真相
   （与 ADR-041 拒绝 vendor `ub-mode` 同一条纪律）。设计判据并入 `mobile-ui-review`：
   一节 `Design Baseline` + 一张**数值口径表**（触控 44pt/48dp、正文 16sp、标签 11pt、
   对比度 4.5:1 / 大字 3:1、bottom tab 3-5 项、FAB 56dp），写码前与审查时引用同一条。
2. **不新增场景步骤**。`/mobile-review` L3.5（`step 5.5`）原本就 `invokeSkill
   mobile-ui-review`，只需把文案改成「以 Design Baseline 为判据」；`/ui-polish`
   `step 0.05` 补一句「命中 RN/Flutter/原生时设计基线**改用**该判据」。26 个场景数量不变
   （`check-doc-counts` 会核）。
3. **不进社区脚本**（`accessibility-audit.sh` / `validate-touch-targets.sh` /
   `check-contrast.py`）。仓库已有 axe-core MCP + `pa11y-ci` + `web-design-guidelines`，
   再进 bash+python 双栈脚本是净负担。
4. **不复制原文**（仓库无 LICENSE）。只吸收判据、用本项目措辞重写，并在 README 标注来源。
5. **代码级性能细则归 `mobile-perf` agent，不写进场景 description**。
   `handleDetectMobileAntipatterns` 实测是 5 条 `console.log` 固定清单，
   把「React.memo 缺失/无虚拟化」写成该步能力就是假绿（本轮 review 抓到过一版，
   已改成「Source 级细则由 step 7 Agent 判定」）。

### 代价

- 判据集中在一个人人都读的技能里，`mobile-ui-review` 会越来越长（现 110 行）；
  超过 ~150 行应拆 `references/`，但那时要先解决 `.agents/skills` 同步（见下）。
- `.claude/skills/` ↔ `.agents/skills/` 没有通用同步器（`scripts/pi-setup.sh` 只同步
  白名单）。本轮把 `mobile-ui-review` 加进 `VENDORED_SKILLS`，但**新增技能仍需手工加白名单**，
  否则 pi 发现不到。
- 上游后续若补 Flutter 分支/许可证，本项目的重写版不会自动跟进——需要人工复核。

### 怎么复核这条决定还成立

```bash
# 1. 数值表只此一处。别用 `grep 4.5:1` 当判据 —— hallmark/impeccable 等 Web 技能本来就谈对比度，
#    那种写法永远有输出，读完也不知道算过还算没过。查「表格里独有的写法」才有确定答案：
grep -rn "≥48dp\|≥44×44pt" --include="*.md" .claude | grep -v "mobile-ui-review/SKILL.md"   # 期望：空
# 2. 两个副本逐字节一致（.agents 被 git 忽略，靠 pi-setup.sh 白名单同步）
md5sum .claude/skills/mobile-ui-review/SKILL.md .agents/skills/mobile-ui-review/SKILL.md
grep -n "VENDORED_SKILLS=" scripts/pi-setup.sh   # 期望含 mobile-ui-review
# 3. 场景两份副本一致（改场景必须同步 .claude/scenes，否则 interactive-gate 红）
npx vitest run claude-scene/src/commands/interactive-gate.test.js claude-scene/src/commands/scene-dir.test.js
# 4. 场景 description 没承诺 handler 做不到的事（antipatterns 是 5 条固定打印）
grep -n "patterns = \[" -A6 claude-scene/src/handlers/mobile/optimize.js
# 5. 文档数字仍对得上
node scripts/check-doc-counts.cjs
```

---

## ADR-043：条件表达式里的括号是**真分组** —— 且恒假条件比报错更危险

- **日期**：2026-11-15
- **状态**：已采纳
- **背景**：`conditions.js` 的 `evalClause` 用 `expr.split(' || ')` 找连接词，
  **不看括号、不看引号**。于是 `(a || b) && c` 被切成 `['(a', 'b) && c']`：
  叶子 `(a` 和 `b)` 在 ctx 上取不到值 → 整个条件恒假。
  受害者：`new-project` 3.73 的
  `conversation_mode && frontend_involved && (user_confirmed_open_design || awesome_design_md_used)`——
  从写下那天起就没人能开；而「条件不满足 → 跳过」的输出和正常跳过一模一样，
  没人会去看。`!` 同理，只支持 `!key` 不支持 `!(...)`。
- **决定**：
  1. `splitTopLevel(expr, op)`：只在**括号外、引号外**的 `op` 处切。
     `evalClause` 与 `definiteVerdict`（dry-run 三态）共用这一份切分，
     不再各写一套 `split`。引号内的 `&&` / `||`（如 `x.includes('a && b')`）也不是连接词。
  2. 整体被一对括号包住时剥壳递归；`!` 递归到任意表达式（`!(a && b)` 合法）。
     无括号表达式的求值结果**逐条不变**（`||` 先切 + `&&` 再切 == JS 的 `&&` 优先级），
     实测 94 条真实场景条件 × 387 组 ctx 只差那一条本该修的条件。
  3. 加 8 条用例把语义钉住：优先级矩阵、嵌套 + 取反、引号内连接词、三态短路、以及
     「new-project 3.73 不再恒假」这条真实回归。
- **判据**：写场景条件时**可以用括号**，但不要依赖解析器的怪癖；
  `explainCondition` 的三态短路（`&&` 左假即假 / `||` 左真即真）认括号，
  于是「可能被冤枉的跳过」会被报成 ❓ 而不是 ⏭。
- **代价**：解析器多 40 行（手写深度/引号扫描）。不引表达式库 —— 语法面就 `|| && ! ()` 四项。
- **自查**：
  ```bash
  npx vitest run claude-scene/src/lib/conditions.test.js   # 59 tests，含 8 条括号用例
  node -e "const s=require('./claude-scene/scenes/new-project.json');\
  console.log(Object.values(s.flow).find(x=>x.condition?.includes('(')))"  # 3.73 那条
  ```

---

## ADR-044：arch-grower 以**共享 skill** 并入，不建场景、不改引擎

**Status**: ACCEPTED
**Date**: 2026-11-20
**Decided By**: System Architect

### Context

`/plan` 管「规划已明确的事」，`/spec` 管「需求已澄清后写规格」，
但两者之间缺一段：用户只有**模糊想法**、需要逐轮权衡决策把架构问出来时，
现有场景没有合适的承接者。外部项目 Tobi1chi/arch-grower（MIT，零依赖 Python 3.10+）
恰好补这个位：多轮二选一 trade-off 提问 + Graph IR 状态机（待定节点 / 储备区 fog /
Walking Skeleton 优先 / 上下文隔离委派子代理 / Stage 泳道 / HTML 看板导出）。

### Decision

1. **以 skill 形式并入**，落在 `.claude/skills/arch-grower/`（共享宿主，各平台可用），
   并镜像到 `.agents/skills/arch-grower/`（pi 侧本地加载镜像，沿用 F007 的镜像惯例）。
   上游 commit `955d537ac7a6`（2026-11-20 取），MIT 许可与版权行原样保留，附 `NOTICE.md`
   记录上游来源与本地改动。
2. **不建场景命令**。AGENTS.md 规定「命令名 = 场景名，一个场景一份，没有别名」；
   arch-grower 是引导式对话技能，不是多阶段交付流水线，塞进 Scene 引擎是过度抽象。
   通过自然语言触发或 @ 技能名唤醒。
3. **路由挂点**：`scene-runner` 的 description 与「用户没敲命令」的三分类（走场景 /
   走 arch-grower / 直接做）各加一行，让自然语言请求能自动落到正确工作流。
4. **CLI 入口适配**：上游写 `uv run --no-project`；本机 uv 虽可用，但脚本零依赖，
   SKILL.md 改为**优先 `python "$ARCH_GROWER_CLI"`**，uv 保留为可选项。其余内容一字未动。
5. **不 vendor 上游 `docs/`**（1.3MB README 配图与示例看板，技能运行不需要）。

### Consequences

- 正向: 补上「模糊想法 → 架构」空档，与 `/plan` `/spec` 形成接力链：
  `模糊想法 → arch-grower 推演 → /plan 排期 → /spec 规格 → /feature 实现`
- 正向: 零依赖、自带 37 条测试（全过），接入不增加运行时依赖
- 正向: 主从职责解耦（主对话只推演、子代理写码）与本系统 Harness Engineering 理念同频
- 负向: 目标项目根目录会出现 `.arch/` 状态目录，需在 `.gitignore` 关注（用户项目自理）
- 负向: 上游为小型项目（35 stars），平台接口/维护需后续跟踪；升级时以 NOTICE.md 的 commit 为准

## ADR-045：自研轻量编排 `/fanout`，不 vendor orca

**Status**: ACCEPTED
**Date**: 2026-11-22
**Decided By**: System Architect

### Context

评估 stablyai/orca（TypeScript，MIT，多编码 agent 编排桌面应用）后发现形态不匹配：本项目是**工作流/skill 集**（CLI + 场景引擎 + 共享 skill），orca 是**桌面应用**（GUI + 远程/手机端监控审批）。直接 vendor 会引入 Electron 桌面壳、GUI 状态管理等与本项目 Harness 定位无关的复杂度。

但 orca 的编排模型值得借鉴：**git worktree 隔离每个 agent + 候选 diff 量化比较 + 人工选胜者合并**。本项目缺这段「并行多 agent + worktree 隔离编排」能力，决定自研轻量场景 `/fanout`，只借模型不借壳。

### Decision

1. **不 vendor orca**，仅作外部协作工具被场景引用；自研 `/fanout` 场景补编排缺口。
2. **核心机制**：git worktree（每候选一个独立 worktree + 分支）→ 子代理并行执行 → 收集候选 diff → 量化比较 → 人工 select 胜者 → merge 胜者 → cleanup 其余 worktree（保留 `.fanout/` 任务卡供审计）。
3. **双派发模式**：
   - CLI spawn（有 `agent_cmd`）：handler 直接 spawn 并行，可脚本化、无人值守；
   - 对话模式（无 `agent_cmd`）：handler 生成任务卡（pass），交外层 agent 在各 worktree 内派发子代理，适配无 CLI 环境。
4. **确定性 git 操作由 handler 做**（`safeExecFile` 数组参数防注入），子代理派发路径用 mock 测试，核心 git 操作用真实临时仓库验证（`execFileSync`）。
5. **状态跨步骤传递**：`fanoutBase` / `fanoutCandidates` / `fanoutDiffs` / `fanoutRecommended` 等键存于 context，避免重新探测。
6. **verify 用场景级豁免**：`allow_no_verify: true` + 显式 reason（编排场景的验证由候选 diff 对比与人工选择胜者承担），而非在 flow 里硬塞 verify step。
7. **skip/noop 带结构化 reason**：三处 skip 返回 `reason: 'condition'`，守住 step-reasons 债务棘轮（无 reason 站点数只许变少）。

### Consequences

- 正向: 补上「并行多 agent + worktree 隔离编排」缺口，与 `/feature`（单 agent TDD）形成互补：简单任务用 `/feature`，需要多候选比选用 `/fanout`。
- 正向: 轻量优先——确定性 git 操作 handler 做、子代理派发交外层，无 Electron/GUI 负担，符合本项目 Harness 定位。
- 正向: 双派发模式兼顾可脚本化（CLI spawn）与无 CLI 环境（对话任务卡）。
- 负向: worktree 会产生临时分支与目录，需 `.gitignore` 关注 `.fanout/` 与 `fanout/*`；cleanup 步骤负责清理但保留任务卡。
- 负向: 并发 agent 的合并冲突由人工 select + merge 步骤处理，自动化程度受限（刻意保留人工把关）。

## ADR-046：kubai-icons 不整体 vendor，仅借 MIT 图标库给 /ui-polish 当素材参考

**Status**: ACCEPTED
**Date**: 2026-11-22
**Decided By**: System Architect

### Context

评估 kubai087/kubai-icons（图标生成 skill + 图标素材库，2800+ 开源动画图标，React/Vue/SVG/Web Components 多形态，图标 MIT、skill source-available，网站 icons.kubai.design）后发现**定位不匹配**：本项目是编码工作流 harness（场景引擎 + 共享 skill 集），kubai-icons 是**设计素材库 + 图标生成 skill**。本项目设计类 skill 已密集（landing-page-design / web-design-engineer / impeccable 等均为方法论类），kubai-icons 是素材 + 工具，整体 vendor 会让 skill 清单混入设计素材库，与工作流定位冲突。

### Decision

1. **不整体 vendor kubai-icons**。定位不匹配 + 许可比纯 MIT 麻烦（skill source-available 非纯 MIT）。
2. **仅借 MIT 图标库作为 /ui-polish 素材参考**：把 `/ui-polish` Step 1.3 图标升级提示从「静态 lucide-react」扩展为「静态 lucide-react + 动态图标（默认从 kubai-icons 取）」。
3. **只改提示文案，不动 `handleIconUpgrade` 实现逻辑**。用户按需自装 kubai-icons skill，本项目不绑定。
4. **同步两处 scene JSON**：`.claude/scenes/ui-polish.json` 与 `claude-scene/scenes/ui-polish.json` 的 step 8.5 `iconUpgrade` description 同步更新，JSON 校验通过。

### Consequences

- 正向: `/ui-polish` 的图标升级提示更完整（静态 + 动态），给设计师更明确的素材来源。
- 正向: 不增加本项目 skill 清单负担，保持工作流 harness 定位清晰。
- 负向: 用户需自行安装 kubai-icons skill 才能用其动态图标，非开箱即用（刻意，避免绑定素材库）。

## ADR-047：引入 3 个第三方设计/动画 skill（distinctive-ai-design / emilkowalski/skills / taste-skill）

**Status**: ACCEPTED
**Date**: 2026-11-23
**Decided By**: System Architect

### Context

上一会话对 8 个候选 GitHub 仓库做了引入评估（结论存项目记忆）。评估后用户确认引入其中 3 个互补的第三方
skill，填补本项目设计/动画能力缺口：

- **distinctive-ai-design**（houxin0010）：设计工作流 skill（探索→定义→交付，三方向提案 + 独立截图评审
  + 减法精修）。方法论与已有 impeccable（管打磨与去塑料感）互补——管「跳出模板、建立辨识度」，可作
  `/ui-polish` ai_design 模式的补充。
- **emilkowalski/skills**（MIT）：Vercel/Linear 背景的动画专项 skill 集（19 个子 skill：构建/审查/改进/
  编排/性能/词汇/手势/原型等）。本项目动画是薄弱区，整包引入补全链路。
- **taste-skill**（Leonxlnx，MIT）：让 agent 产出 Figma/x.ai 级公司官网/落地页。与已有
  landing-page-design（管结构/版式/交付清单）互补——主打「高端整站」生成。

### Decision

1. **三个 skill 全部 vendor 落位** `.agents/skills/`，并镜像 `.claude/skills/`（项目双镜像约定，
   `diff -r` 字节一致）。
2. **许可处理**：emilkowalski/skills 与 taste-skill 复制 LICENSE（MIT）并生成 NOTICE.md；
   distinctive-ai-design 上游**无 LICENSE**（默认保留所有权利），写 NOTICE.md 明确记录许可风险，
   仅作本地工作流使用收录，不再分发。
3. **资产完整性**：taste-skill 的 ~38MB assets 全量保留（SKILL.md 明确引用，运行必需）；
   distinctive-ai-design 保留 docs/（上游契约测试校验 README→docs/VALIDATION.md 链接），仅清理
   .git/.github。
4. **文档守卫同步**：Skills 总数 32→54（43 通用 + 11 speckit），README.md / README_EN.md 的
   目录树注释、外部组件总数（86→108）、本地 Skills 小节标题、skill 表（新增 22 行）、
   GitHub 项目清单（+3）逐一同步，`scripts/check-doc-counts.cjs` 全绿。

### Consequences

- 正向: 设计三件套齐备——打磨（impeccable）+ 辨识度（distinctive-ai-design）+ 高端整站（taste-skill）；
  动画从薄弱区变为有完整链路（构建/审查/改进/编排/性能）。
- 正向: 许可全部留痕（LICENSE + NOTICE.md），distinctive-ai-design 的无许可风险显式记录。
- 负向: skill 总数 32→54，README 维护面变大；后续新增 skill 必须同步 4 处文档计数（守卫脚本兜底）。
- 负向: 全量测试套件中 git 操作类用例偶发 5s 超时（负载敏感，单独运行通过），非本次引入。

## ADR-048：oil-dev-skills 两手法融入 /review 与 /fanout（不 vendor、融入现有场景）

**Status**: ACCEPTED
**Date**: 2026-11-23
**Decided By**: System Architect

### Context

oil-dev-skills（oil-oil/oil-dev-skills，克隆于 /tmp，HEAD 9bcd900）中两个手法实用：
1. **审查范围预检**（`skills/oil-code-review/scripts/review_helper.py`）：审查前把实际 diff 与已确认
   计划的允许路径比对，标出越界文件，防止「审查了不在计划里的改动」。
2. **分支看板**（`skills/oil-govern/references/branch-board.md`）：worktree 并行分支下，列出各分支
   领先提交数/脏状态/diff 规模，按「进行中/可清理」分组。

但 oil-dev-skills 是通用 skill 集，形态与本项目（编码工作流 harness：场景 JSON + handler + 动作注册表）
不匹配；vendor 需另维护加载路径，违反零冲突策略。

### Decision

1. **不 vendor、融入**：两手法以「场景新步骤 + handler + 动作注册」落地，走既有三层架构
   （Scene 引擎 → 能力层 handler → 运行时），走 TDD 流程。
2. **范围预检 → /review step 0.6 `scopePrecheck`**（`handleScopePrecheck`，git.js）：
   - 三模式：`workspace`（默认，工作区 diff + 未跟踪）、`staged`（已暂存）、`base`（对指定基线 diff + 未跟踪）；
   - glob 语义对齐 Python fnmatch：`*`/`**` 跨任意层级，`/` 结尾模式匹配整个目录，`?` 单字符；
   - **语义**：未声明计划允许范围 `allow` 时只报告变更清单、不判定（没数据 ≠ 在范围内）；越界文件以
     warn「待确认」上报，永不拦截；非 git 仓库 → skip（reason=not-applicable，没查到 ≠ 通过）。
3. **分支看板 → /fanout step 4.5 `fanoutBoard`**（`handleFanoutBoard`，fanout.js）：
   - 「进行中」判据：领先基线有提交、worktree 有未提交改动、或 diff 规模非零，三者任一；其余进「可清理」；
   - 纯信息性输出，不阻塞后续候选 diff 比较；看板不依赖 collectDiffs 先行（commit/脏状态独立可得）；
   - `.fanout/` 为扇出自产产物，主工作区该未跟踪行不计实质脏改动（porcelain 解析过滤）。
4. **双镜像同步**：review.json 44→45 步、fanout.json 9→10 步，`.claude/scenes` ↔ `claude-scene/scenes`
   字节一致（文本级锚点插入，保留各自行尾）；`.claude/commands` ↔ `.pi/prompts` 同步（后者为 pi 专用
   封装格式，非字节镜像）。
5. **文档守卫同步**：README.md / README_EN.md 步数与动作计数（440 动作名 / 294 handler 函数），
   `scripts/scenes-stats.json` 重新生成（27 场景 / 599 步）。

### Consequences

- 正向: /review 审查前自动标记越界文件，防审查跑偏；/fanout 分支状态可视化，清理决策更清晰。
- 正向: TDD 落地，新增 15 用例（10 scopePrecheck + 5 fanoutBoard），全量 1656 全过；lint 零新增。
- 负向: 两个场景步数增加，步数守卫阈值需随动；glob 语义为自实现 `fnmatchLike`（正则移植 fnmatch），
  修改模式解析时需同步其测试。

## ADR-049：exec 命令构造一律用 execFileSync 参数数组，禁 execSync 模板串插值

**Status**: ACCEPTED
**Date**: 2026-11-23
**Decided By**: System Architect

### Context

/review 场景审查 F012 改动时，sec-bug-hunt 检出 `git.js` collectScopeDiff base 分支一处
critical：`execSync(`git diff --name-only ${escapeArg(base)}`)`。虽带行内转义，但该写法仍经过
shell，存在命令注入面；扫描器按模式判 critical 并触发 block_merge_on_critical。项目内
safeExec 封装的模板串调用（经 escapeArg 转义）未被扫描器标记，但 raw execSync 的模板串插值
不可接受——转义是防御层，不经 shell 才是根除。

### Decision

1. 需要动态参数的外部命令，一律用 `execFileSync(可执行名, [参数数组])`（不经 shell，参数直接
   传给进程，无注入面）；execSync 只允许固定字符串命令。
2. 项目惯例保留：每行 exec/spawn 调用配 `// eslint-disable-next-line sonarjs/no-os-command-from-path
   -- <说明>` 注释（sonarjs 规则对 execFileSync 同样生效）。
3. 已落地：`handleScopePrecheck` base 分支改用 execFileSync 参数数组（提交 0bed934），
   base 参数不再需要 escapeArg（无 shell，转义无意义）。

### Consequences

- 正向: 命令注入面根除，sec-bug-hunt critical 清零（复扫 0 findings）；行为不变，测试 10/10 通过。
- 负向: 其余 safeExec 模板串调用（checkout/commit/tag/gh 等）仍经 shell，靠 escapeArg 转义——
  属既有设计，扫描器按 safeExec 豁免，暂不改造（YAGNI，改动面大收益低）；后续新增命令优先
  execFileSync 参数数组写法。


## ADR-050：测试的 frontmatter 提取必须对 CRLF 工作区容错（core.autocrlf=true）

### 背景

清空推送 GitHub 后，clean-session 暴露 skill-triggers.test.js 2 个断言失败：
「description 超 1024 字符 / 不是单行 / 点名的斜杠命令不落场景」。根因是 
.pi/skills/scene-runner/SKILL.md 工作区为 CRLF（core.autocrlf=true 在 Windows 上把 LF blob 
检出为 CRLF 工作区文件），测试 description() 用 lines[i] === "---" 断行，而实际行是 "---"，
失配导致整份文件被吞进 description，产生假阳性。实际 description 内容完全合规。

### 决策

测试的 description() 在 split(\"
\") 前先 text.replace(/
?/g, \"
\") 归一化行尾。
这是持久修复：无论工作区是 LF 还是 CRLF（新克隆、跨平台 checkout），断行判断都可靠，
不会因 autocrlf 行为产生假阳性。同时 vitest.config.ts 设 testTimeout: 30000，
与团队手动全量跑的 --testTimeout=30000 对齐，消除真实 git 操作用例在全量负载下的偶发 5s 超时。

### 备选方案

- 归一 .pi SKILL.md 行尾为 LF：不持久，新克隆会再被 autocrlf 转回 CRLF，测试仍会假阳性。
- 加 .gitattributes 强制 .pi/** eol=lf：可解决问题但改动面大，且测试本身不健壮仍是隐患；
  归一化行尾是更小、更直接的修复。

### Consequences

- 正向: 测试对 CRLF/LF/混合行尾均鲁棒，新克隆不再假阳性；全量 1656/1656 通过。
- 负向: 无。归一化仅影响测试的字符串解析，不改被测文件内容与行为。

## ADR-051：ThreeUI 以 skill 形式补入，挂 /ui-polish 的 three_d_hero 模式（不整库 vendor、不引依赖）

**Status**: ACCEPTED
**Date**: 2026-11-26
**Decided By**: System Architect

### Context

MengTo/threeui（MIT，约 6k Stars）是 React + Three.js + React-Three-Fiber 的交互式 3D 组件目录，
定位「3D 版 shadcn/ui」：官方站实时渲染、源码可读可复制，npm 包 `@designcodeio/threeui`。
用户问「能否补充进来」。评估三种方式：

1. 作为 skill/参考知识补入 —— 契合项目既有 skill 体系（landing-page-design / web-design-engineer 等），
   MIT 无法律风险，纯增量、改动小。
2. 作为 npm 依赖 —— 项目主体是 CLI 引擎 + Flutter 应用，无需要 Three.js 的前端产品，引入只会增加
   体积与冲突面，违反 YAGNI。
3. 整库 vendor —— 体量大、维护负担高，与「surgical changes」原则冲突。

### Decision

1. **走方式 1**：新建 `.claude/skills/threeui/SKILL.md` 并镜像 `.agents/skills/threeui/`（pi 侧加载镜像），
   内容为安装、组件选型三问、Hero 背景集成配方、性能与无障碍收尾。不整库 vendor、不引入 npm 依赖。
2. **引擎接入**：`conditions.js` 新增 `threeui_available`（findResourceDir 探测 SKILL.md，口径与
   landing_page_design_available 一致）与 `three_d_hero`（selected_modes 含该模式）；`skill-runner.js`
   SKILL_PATHS 注册 `threeui`。
3. **挂 /ui-polish 新增 three_d_hero 模式，不默认开**：3D 是表现层手段，只有用户明确要做 3D 首屏时才介入，
   避免对普通美化场景强加。两个对称步骤：step 0.08 `declare-system`（pre-flight 声明基线）、
   step 9.54 `ship-checklist`（交付清单核对），与 landing_page 模式的 0.07/9.53 结构对齐。
   场景 `.claude/scenes/ui-polish.json` ↔ `claude-scene/scenes/ui-polish.json` 双镜像同步，
   trigger_keywords 补 3D/three.js/hero 背景 等触发词，description 补「3D Hero 背景」。
4. **裁决顺序**：与 landing-page-design 同用时，页面结构与文案以其为准，3D 层只负责视觉表现层；
   与 web-design-engineer 同用时，配色/动效基线由其声明，3D 组件在其上实现。用户明确要求特定效果时，用户赢。
5. **文档守卫同步**：README.md / README_EN.md 技能表新增 threeui 行，Skills 计数 54→55、通用 43→44、
   ui-polish 74→76 步、总步数 599→601、外部组件 108→109；`scripts/scenes-stats.json` 重新生成
   （27 场景 / 601 步）。

### Consequences

- 正向: 3D 首屏/Hero 背景工作有可核的选型与集成配方，模型可按需调用，不污染普通美化流程。
- 正向: 纯 skill 参考，零运行时依赖、零构建影响；skill 双镜像与场景双镜像保持一致。
- 负向: /ui-polish 步数 74→76，步数守卫阈值随动；three_d_hero 为可选模式，未选时步骤按条件跳过，
  不增加无谓执行。

## ADR-052：fast-anything 以 skill 形式补入，挂 /optimize 可选 step 7.5（不整库 vendor、不引依赖）

**Status**: ACCEPTED
**Date**: 2026-11-28
**Decided By**: System Architect

### Context

EL4CTEO/fast-anything（MIT，Rust CLI + npm `@el4cteo/fast-anything`）把应用里最热的纯函数
移植到 Rust：scan 找热点 → port 生成桩 → verify 用真实录制调用证明等价 → enable 可回退替换，
支持 Python/JS/TS/Ruby/Java/Kotlin/Go/PHP/C/C++/C#/R。用户在问「能否补充到本系统」，并确认
skill 与 scene 接线都做。评估三种接入方式：

1. **Skill + 场景接线** —— 契合既有 skill 体系与 `/optimize` 场景；纯参考知识，零运行时依赖。
2. 作为 MCP server 注册 —— 它自带 MCP（scan/port/verify 等 8 工具），但场景内走 skill 已够，
   注册 MCP 属于推测性抽象，违反 YAGNI，暂不做。
3. 整库 vendor / 引入 npm 依赖 —— 本系统主体是 CLI 引擎，无性能瓶颈需要它，违反 surgical 原则。

### Decision

1. **走方式 1**：落盘上游 `skills/fast-anything/SKILL.md` 到 `.claude/skills/fast-anything/`，
   镜像 `.agents/skills/fast-anything/`（双镜像惯例，与 threeui 一致）。不整库 vendor、不引依赖。
2. **条件口径从严**：`fast_anything_available` = SKILL.md 存在 + `fast-anything --version` +
   `cargo --version` 都能探测到。比设计类 skill（只看 SKILL.md）多一层，因为该工具会改写目标
   应用源码且依赖 Rust 工具链，缺任何一环步骤都跑不起来，按条件跳过而非报错。
   execSync 探测沿用本文件既有 `sonarjs/no-os-command-from-path` eslint-disable 惯例。
3. **挂 /optimize 的可选 step 7.5**：插在「确认瓶颈已测量」（step 7）之后、验证步骤（step 8）
   之前——fast-anything 自身流程以 scan（测量）开头，放在测量确认之后语义一致；优化先于复测，
   顺序正确。条件 `fast_anything_available`，未装工具时自动跳过，不阻塞既有优化流程。
   场景 `.claude/scenes/optimize.json` ↔ `claude-scene/scenes/optimize.json` 双镜像同步。
4. **安全约束写进 skill 文案**：上游 SKILL.md 已含「不启用未过 verify 的移植」「不可移植项
   说明原因」等规则，保留原文不改写；本系统侧在 INSTALL.md 标注安装方式与 `fast-anything doctor`
   自检。

### Consequences

- 正向: /optimize 获得一条可回退的 Rust 热函数移植通道，与「测量→优化→复测」主线契合，缺工具时静默跳过。
- 正向: 纯 skill 参考，零运行时依赖、零构建影响；skill 双镜像与场景双镜像保持一致。
- 负向: /optimize 步数 17→18，步数守卫阈值随动（README 两份、optimize.md、scenes-stats.json 同步更新）。
- 负向: 条件探测引入 2 次 execSync（各 5s 超时），仅在走 /optimize 时触发，可接受。

## ADR-009：依赖更新分级策略（2026-12-05）

### Context

对项目全部依赖（npm 包、vendored skill、MCP、外部工具）做了全量检查，发现多类可更新项。
不同类别的更新风险差异极大：patch/minor 版本零风险，skill 上游更新分低/中/高三档，
npm 大版本（tailwindcss 4、vitest 5、claude-mem 17、stagehand 4 等）与 skill 上游重构
（mattpocock 改名/删除、trailofbits 结构重组）会连锁影响引擎引用与文档守卫。

### Decision

**分四档执行，先低风险后中风险，大版本一律暂缓、专项评估后再说：**

1. **安全补丁组先行**（patch/minor，语义化范围内）：biome、playwright、eslint、sonarjs、
   lucide、vite、stagehand（v3 线）、redocly、knip、commander、inquirer 等，
   `npm update` 范围内自动落位，逐项跑测试验证。
2. **低风险 skill 直接同步**：emilkowalski 系列（gestures/pick-ui-library/ask-emil + 新增
   fix-layout-shift）、fast-anything。差异全部是上游内容，无本地定制，双镜像同步 + NOTICE 版本行更新。
3. **中风险单独评估**：trailofbits（上游结构重组，insecure-defaults 改为 plugin 形式，
   引擎 handler 依赖 SKILL.md + references）、arch-grower（上游新增 MANIFESTO/docs/scripts，
   本地 CLI 入口适配需重做）、landing-page-design（上游全量重写，需重合并本地定制段）。
4. **暂缓**：tailwindcss 4+daisyui 5（配置体系重写且强联动）、vitest 5、claude-mem 17、
   animal-island-ui 4、stagehand 4、mattpocock skills（上游大重构，引擎路径/gate 名指向
   已改名或删除的 skill，须先改引擎引用再同步）。

### Consequences

- 正向: 低风险项即时获得安全补丁与上游修复，验证成本可控（测试/lint/零冲突检查/init.sh 全绿）。
- 正向: 大版本与重构项暂缓，避免连锁改动侵入功能开发（wip_limit:1 的约束下成本过高）。
- 负向: 暂缓项继续积累版本差距，后续专项升级时需要一次性处理多个大版本的迁移。
- 负向: 新增 skill 触发文档统计漂移守卫（check-doc-counts），skill 增删必须同步 README 两份数字，
  已验证守卫有效并纳入更新流程。

## ADR-053：pre-commit 环境隔离 + 子仓库操作的索引安全（2026-12-06）

### Context

pre-commit hook 在提交时被 git 注入 `GIT_INDEX_FILE`（指向 hook 临时索引）、`GIT_AUTHOR_*` 等仓库解析
变量。测试套件里 spawn git 子进程的用例（fanout.test.js 的 worktree 操作、run-artifacts 的 `git ls-files`
判据）会继承这些变量，把 git 操作引到 hook 的临时索引而非测试自建的临时仓库，导致 git 类用例系统性
失败（fanout 14 个 handleFanoutBoard 用例 TypeError、run-artifacts 判据测试断言失败）。

同时，在 open-design 子仓库（E:\auto-coding\open-design，被 .gitignore 忽略的独立 git 克隆）做
稀疏同步时，`.git/index` 被清空至 137 字节（仅剩 README.md），导致 gate-honesty（3 个）与 run-artifacts
（1 个）测试失败——它们复制空索引后 `git update-index --cacheinfo` 无法添加文件、`git ls-files`
返回空。根因非 hook 改动（还原原版 hook 同样失败），是子仓库操作中的 git 命令误作用到父仓库索引。

### Decision

**pre-commit 环境隔离**：用 `env -u GIT_DIR -u GIT_WORK_TREE -u GIT_INDEX_FILE -u GIT_QUARANTINE_PATH
-u GIT_OBJECT_DIRECTORY -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u GIT_PREFIX npm test` 只清洗 npm test
单条命令的环境。不用全局 `unset`——全局 unset 会清除 gate 4 需要的 `GIT_INDEX_FILE`（gate 4 靠它读暂存区
做 scenes-stats.json 同步校验）。gate-honesty.test.js 对 hook 脚本内容有严格约束：非注释行禁止
`|| true` / `set +e` / `2>/dev/null`，必须含 `set -e` 与指定命令串，≥4 行 `echo '[pre-commit]` 标签，
末行含「全部通过」，脚本必须 LF。

**索引安全操作**：操作 git 子仓库（open-design、临时克隆等）时，执行 git 命令前必须 `pwd` 确认 cwd
在子仓库内，避免 `git restore --staged` / `git read-tree` / `git rm --cached` 等索引写操作误作用到
父仓库。索引损坏后用 `git reset HEAD` 重建（从 HEAD 树重建完整索引，工作树不动）。

### Consequences

- 正向: pre-commit 4 道门禁在正常环境（不带 --no-verify）下全部通过，lint 存量债修复后不再需要绕过。
- 正向: 明确子仓库 git 操作的 cwd 确认流程，避免索引损坏这类隐蔽但破坏性大的问题。
- 负向: `env -u` 清洗的变量清单需随 git 注入变量变化维护；若 git 新增注入变量影响测试，需补充清洗。
- 教训: 索引损坏的症状（测试失败但代码无改动、还原 hook 仍失败）容易误判为测试本身问题或负载抖动，
  应优先检查 `.git/index` 大小与 `git ls-files` 计数。

## ADR-054：外部依赖更新的四档分级与「本地适配层」保留原则（2026-12-06）

### Context

第六十一轮做了全量更新检查，把可更新项按风险分成四档（npm 范围内依赖 / `.mcp` 上游仓库 /
外部 CLI / vendored skills）。第六十二、六十三轮实际执行时反复遇到三类判断无法用「保守/激进」二分：

1. 上游 skill 被整体重写（code-review-graph v2.4.0 把 7 个子 skill 的步骤全换了），但本地版本带着
   引擎适配的补丁（本项目 light 模式没有 `code-review-graph` MCP server，本地加了中文 MCP↔CLI 映射表）；
2. 上游仓库体积里大半是技能运行不需要的素材（arch-grower 的 `docs/` 1.3MB 配图与看板 HTML）；
3. 外部 CLI 的大版本（Node 25→26、Python 3.12.9→3.12.10、typescript 5→7）不属于「顺手更新」范围。

### Decision

**分档处置**：

- **第 1 档（锁文件内依赖）**：`npm update` 即可，只要测试全绿就合并；镜像缺版时切官方
  `--registry=https://registry.npmjs.org` 重试，不改镜像默认配置。
- **第 2 档（`.mcp` 子仓）**：fast-forward 拉上游，随后**必须**重装依赖（npm/pnpm），并跑
  `tsc --noEmit`；pull 前确认子仓无本地改动。
- **第 3 档（外部 CLI）**：pip / winget / uv 直接升到最新 patch/minor，不写入本仓库锁文件——
  这些工具由本地包管理器决定版本，仓库只记「最后核查日期 + 实测版本」。
- **第 4 档（vendored skills）**：分三种处置，不允许一刀切：
  - **纯上游内容**（子 skill、references）→ 直接用上游覆盖；
  - **带本地适配层**（中文说明、CLI 映射、模式差异）→ **以上游正文为基座重建，再把适配层追加回去**，
    并把新增的语义差异写进适配层（code-review-graph 的 `refactor rename` 直接改文件这条必须写明）；
  - **本地已改造过的素材型 skill**（awesome-design-md 5 品牌自撰改写、trailofbits 扁平化）→
    **不跟随上游做结构改造**，只做「逐字节复核 + NOTICE 记录」。
- **大版本 / 运行时升级**（Node、Python 解释器、typescript、vitest、tailwind、daisyui、eslint-plugin-unicorn 等）
  一律不进常规更新，按 ADR-009 另立专项。

**体积裁剪**：上游仓库里的 `docs/`（配图、示例看板、README 截图）与 `__pycache__`/`.pyc` 不入库，
NOTICE 里写明「有意排除」及原因——这样下次对比上游时不会把它当成漏同步。

### Consequences

- 正向：更新不再是「整目录覆盖」，本地攒下的引擎适配补丁不会在同步中丢失。
- 正向：四档分级让「哪些该做、哪些该等」有明确判据，不必每次重新讨论。
- 负向：带适配层的 skill 每次上游重写都要人工做一次「基座 + 适配层」合并，成本高于直接覆盖。
- 负向：排除 `docs/` 后，NOTICE 必须维护排除清单，否则后续核查会误判为漂移。
