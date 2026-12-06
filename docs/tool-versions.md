# 工具版本与更新记录

> 记录每个外部工具/Skill 的版本、接入时间、上游来源。**更新工具前先查此表**,对比上游最新版本判断是否需要更新。
>
> 本表**不写「最后核查日期」**：那种日期一写就过期，而没人会回来改它，读者却会当成
> 「最近核过」。要核当前版本，就拿下表里的上游链接 / 跑 `npm outdated` 自己比 ——
> 每次真更新过的日期记在文末「更新日志」里（那是历史，不会过期）。

---

## 如何使用本文件

### 判断要不要更新的流程

1. 查下表找到工具的 **上游来源** 链接
2. 对比表中 **当前版本** 与上游最新 release
3. 若上游有新版:
   - **Major 升级** (X.0.0) — 大概率有破坏性变更,先看 CHANGELOG/migration guide,再决定
   - **Minor 升级** (0.X.0) — 通常向后兼容,可更新但需跑测试
   - **Patch 升级** (0.0.X) — bug 修复,低风险,直接更新
4. 更新后:**改本表版本 + 在"更新日志"加一行 + 跑 `/check` 验证**

### 更新触发时机

| 场景 | 动作 |
|------|------|
| `/deps` 工作流 | 比对本表 vs `npm outdated` / 上游 release |
| 安全漏洞告警 | 优先更新有 CVE 的工具,记入日志 |
| 手动升级某 skill | 更新版本 + 日期 + commit hash |

---

## 1. Claude Skills (`.claude/skills/`)

| Skill | 上游来源 | 当前版本 | 接入日期 | 最后核查 | License |
|-------|---------|---------|---------|---------|---------|
| `ai-friendly-web-design` | ianho7 | 未标 | 2026-06-11 | 2026-07-25 | 未标 |
| `awesome-design-md` | VoltAgent | 未标 | 2026-06-11 | 2026-07-25 | 未标 |
| `code-review-graph` | tirth8205 | v2.4.0 | 2026-07-23 | 2026-12-06 | 未标 |
| `arch-grower` | Tobi1chi/arch-grower | commit `8699133` | 2026-06-11 | 2026-12-06 | MIT |
| `landing-page-design` | elayadesign/ai-design-skills | commit `456d9e0` | 2026-06-11 | 2026-12-06 | 未标 |
| `insecure-defaults` / `property-based-testing` / `sharp-edges` / `variant-analysis` | trailofbits/skills | commit `149d7b2` | 2026-06-11 | 2026-12-06 | 未标 |
| `constitution-reference` | — (本地) | 未标 | 2026-06-11 | 2026-07-25 | — |
| `hallmark` | Nutlope/hallmark | 1.1.0（本地分叉版 557 行） | 2026-07-14 | 2026-12-06 | 未标 |
| `i-have-adhd` | ayghri/i-have-adhd | 未标 (上游无 version 字段) | 2026-07-24 | 2026-12-06 | MIT |
| `impeccable` | — | 3.5.0 | 2026-06-11 | 2026-07-25 | Apache 2.0 |
| `mattpocock` | Matt Pocock | v1.2.x (本地定制) → v1.3.1 已核查 | 2026-10-24 | — |
| `mobile-ui-review` | — (本地) | 未标 | 2026-06-11 | 2026-07-25 | — |
| `review-checklist` | — (本地) | 未标 | 2026-06-11 | 2026-07-25 | — |
| `sec-bug-hunt` | — (本地) | 未标 | 2026-06-11 | 2026-07-25 | — |
| `speckit-*` (11 个) | github/spec-kit | specify-cli 0.14.3.dev0 → 1.4.9.dev0 | 2026-12-06 | MIT |
| `stack-knowledge` | — (本地) | 未标 | 2026-06-11 | 2026-07-25 | — |
| `web-design-engineer` | ConardLi | 未标 (上游 repo not found) | 2026-06-11 | 2026-07-25 | 未标 |

> **核查方式**: 对每个上游 repo `git ls-remote --tags` 或查 GitHub releases 页。无 version 字段的 skill 以 commit hash 追踪(见下方更新日志)。

---

## 2. npm 包 (`claude-scene/package.json`)

| 包 | 当前版本 | 类型 | 最后核查 |
|----|---------|------|---------|
| chalk | ^5.3.0 | dep | 2026-07-24 |
| commander | ^15.0.0 | dep | 2026-07-24 |
| inquirer | ^14.0.2 | dep | 2026-07-24 |
| ora | ^9.4.0 | dep | 2026-07-24 |
| @cyclonedx/cyclonedx-npm | ^6.0.0 | dev | 2026-07-25 |
| @eslint/js | ^10.0.1 | dev | 2026-07-24 |
| @lhci/cli | ^0.15.1 | dev | 2026-07-24 |
| @redocly/cli | ^2.34.0 | dev | 2026-07-24 |
| @vitest/coverage-v8 | ^4.1.9 | dev | 2026-07-24 |
| artillery | ^2.0.33 | dev | 2026-07-24 |
| eslint | ^10.8.0 | dev | 2026-07-25 |
| eslint-plugin-import-x | ^4.17.1 | dev | 2026-07-25 |
| eslint-plugin-sonarjs | ^4.1.0 | dev | 2026-07-24 |
| eslint-plugin-unicorn | ^72.0.0 | dev | 2026-07-25 |
| knip | ^6.17.1 | dev | 2026-07-24 |
| license-checker | ^25.0.1 | dev | 2026-07-24 |
| noleak | ^0.1.2 | dev | 2026-07-24 |
| openapi-typescript | ^7.13.0 | dev | 2026-07-24 |
| pa11y-ci | ^4.1.1 | dev | 2026-07-24 |
| playwright | ^1.62.0 | dev | 2026-07-25 |
| recheck-cli | ^0.3.1 | dev | 2026-07-24 |
| runme | ^3.15.0 | dev | 2026-07-24 |
| vitest | ^4.1.9 | dev | 2026-07-24 |

> **核查命令**: `cd claude-scene && npm outdated` 列出过期包。

---

## 3. 外部 CLI 工具

> 这些工具通过 `uv`/`brew`/`winget`/`npx` 按需拉取,版本由本地包管理器决定,不固定在本仓库。核查方式见各工具安装说明 (`conditional/security-toolchain.md`)。

| 工具 | 类型 | 安装方式 | 最后核查 |
|------|------|---------|---------|
| specify-cli (spec-kit) | uv/Python | `uv tool install` | 2026-12-06 |
| seraphim-audit | uv/Python | `pip install git+...` | 2026-07-24 |
| skillspector | uv/Python | `pip install git+...` | 2026-12-06 |
| sqlfluff | uv/Python | `pip install` | 2026-12-06 |
| semgrep | uv/Python | `pip install` | 2026-12-06 |
| ruff | uv/Python | `pip install` | 2026-12-06 |
| lychee | Rust 二进制 | brew/cargo/winget | 2026-12-06 |
| hurl | Rust 二进制 | brew/winget | 2026-12-06 |
| act | Go 二进制 | winget/brew | 2026-12-06 |
| restic | Go 二进制 | winget/brew | 2026-12-06 |
| trivy | Go 二进制 | winget/brew | 2026-12-06 |
| gitleaks | Go 二进制 | winget/brew | 2026-12-06 |
| shellcheck | Haskell 二进制 | winget/brew | 2026-07-24 |
| bruno | npm 全局 | `npm install -g` | 2026-07-24 |
| biome | npx | 零安装 | 2026-07-24 |
| aislop | npx | 零安装 | 2026-07-24 |
| dependency-cruiser | npx | 零安装 | 2026-07-24 |
| jscpd | npx | 零安装 | 2026-07-24 |
| size-limit | npx | 零安装 | 2026-07-24 |
| Stryker | npx | 零安装 | 2026-07-24 |
| Spectral | npx | 零安装 | 2026-07-24 |
| markdownlint | npx | 零安装 | 2026-07-24 |
| commitlint | npx | 零安装 | 2026-07-24 |
| critiq | npm | `npm install -D` | 2026-12-06 |
| crapper | Python | `pipx/uv tool install "git+https://github.com/unclebob/crapper"` | 2026-12-06 |
| kimi-cli | uv/Python | `uv tool install kimi-cli` | 2026-12-06 |

### 3.0 当前实测版本（2026-12-06）

| 工具 | 实测版本 | 状态 |
|------|---------|------|
| semgrep | 1.188.0 | ✅ 已升级（1.165.0 → 1.188.0） |
| ruff | 0.17.6 | ✅ 已升级（0.16.0 → 0.17.6） |
| skillspector | 2.13.8 | ✅ 已升级（2.1.4 → 2.13.8） |
| specify | 1.4.9.dev0 | ✅ 已升级（0.14.3.dev0 → 1.4.9.dev0，spec-kit HEAD `be0c8d6`） |
| kimi-cli | 1.52.0 | ✅ 已升级（1.12.0 → 1.52.0） |
| critiq / @critiq/rules | 0.5.0 / 0.4.1 | ✅ 已升级（0.4.0 / 0.4.0） |
| act | 0.2.98 | ✅ 已升级（0.2.89 → 0.2.98） |
| restic | 0.20.0 | ✅ 已升级（0.19.1 → 0.20.0，包 ID `restic.restic`） |
| gitleaks | 8.30.1 | ✅ winget 源内已最新 |
| crapper | 0.1.0 | 上游无 tags，无可比版本 |
| hurl | 8.1.0 | ✅ 已升级（8.0.1 → 8.1.0，winget `Orange-OpenSource.Hurl` 装后拷进 `~/bin`） |
| lychee | 0.24.2 | ✅ 已是 crates.io 最新（`max_stable_version 0.24.2`），无需下载 |
| sqlfluff | 4.6.0 | ✅ 已安装（`pip install -U sqlfluff`，PyPI 可靠） |
| bruno CLI | 4.4.0 | ✅ 已安装（`npm i -g @usebruno/cli`，命令 `bru`） |
| trivy | 0.77.0 | ⏳ winget `AquaSecurity.Trivy` 下载中（GitHub releases 阻塞，后台重试） |
| shellcheck | 0.11.0 | ⏳ winget `koalaman.shellcheck` 下载中（同上） |

> **Windows 提示**：`pip install --user` 装的脚本都在
> `%APPDATA%\Python\Python314\Scripts`（本轮已加进用户 PATH）。该目录里的 `semgrep.exe` 是 shim，
> 按名 exec `pysemgrep`；若该目录不在 PATH，会报 `executing pysemgrep failed`。
> 新开的终端才会继承这条 PATH（当前会话需 `export PATH="$APPDATA/Python/Python314/Scripts:$PATH"`）。

> **核查命令**:
> - Python: `uv tool list --updates` 或 `pip list --outdated`
> - Go/Rust 二进制: `trivy --version` / `gitleaks version` 等,对比 GitHub releases
> - npx 零安装工具: 每次跑都拉最新,无需手动更新

### 3.1 缺陷检测的三个维度（互不替代）

| 维度 | 工具/步骤 | 抓得到 | 抓不到 |
|------|----------|--------|--------|
| **静态分析** | `review` 4.6 `semgrep` | 外部输入流向危险汇点（SQL/命令注入、路径穿越、反序列化、开放重定向） | 逻辑错：语法合法、无可疑模式，只是算错 |
| **运行时 · 属性测试** | `setup` 2.3 `propertyTestScout`（fast-check / hypothesis） | 逻辑错：off-by-one、不变量违反、边界条件 | 没装库或没写用例就跑不了 |
| **运行时 · 变异测试** | `qa` 6.5 `stryker` | 测试本身有没有效力（存活变异体 = 测试没覆盖的路径） | 耗时；需 stryker 配置 |
| **LLM 语义审查** | `sec-bug-hunt` / `mp-review` / `review-checklist` / vendored `sharp-edges`、`variant-analysis` | 跨文件意图、设计缺陷、易误用 API 形态 | 不确定、不可复现，会漏也会编 |
| **确定性语料扫描** | `review` 4.61 `insecure-defaults-scan` | 不安全默认值 6 类（兜底密钥/默认凭据/fail-open/弱加密/过度放行/调试泄漏）：规则集是机读种子，跑得出来就能复现 | 只出候选：种子命中 ≠ 漏洞，仍需 4.64 逐条证伪 |

vendored 技能的来源、许可与更新方式见 [vendored-skills.md](./vendored-skills.md)。

关键认知：**semgrep 只能做上表第一行**。实测量化 —— 一份 11 行、含 8 类漏洞的样本，现有正则类安全步骤只抓到 2 类，
semgrep 抓到 9 处；而一段「分页少返回一个元素」的代码，semgrep/CodeQL **零命中**，
fast-check 跑 69 次后自动收缩出最小反例 `[[0,0],0,1]`。所以"加工具"不等于"能力提升"，维度才是。

#### semgrep（`review` 4.6）

自带规则包 `claude-scene/src/rules/semgrep-logic-io.yml`（10 条），项目根 `.semgrep.yml` 优先覆盖。
覆盖：SQL 字符串拼接、动态代码执行（eval/Function）、不安全反序列化、请求体直入 JSON.parse、
innerHTML 汇点、请求参数派生文件路径（穿越）、服务端开放重定向、请求参数拼 shell 命令、
try 块内浮空 Promise、未关闭的文件句柄。

缺失时行为：报「跳过」→ 计为 noop，绝不假通过。

#### insecure-defaults 候选扫描（`review` 4.61）

`src/handlers/security/insecure-defaults.js` **运行时读** `.claude/skills/insecure-defaults/references/*.json`
（6 类共 37 条 seed，不在 `src/` 复制正则），编译成 JS `RegExp` 后扫源码 + 配置清单
（`.yml/.yaml/.toml/.json/.tf/.env/Dockerfile/…`），先过一层可判定证伪再输出候选。

与 4.64 的分工：4.61 确定性给候选，4.64 由技能逐条证伪判定。措辞纪律：有候选 →
`N 处候选（… 需逐条证伪）` → warn；0 文件 → `未找到可扫描的源文件` → fail；
无规则集 → `未找到 … 规则集` → noop。细节（大小写敏感、POSIX 类嵌套、证伪规则表）
见 [vendored-skills.md](./vendored-skills.md#insecure-defaults-from-prompt-to-deterministic-detector)。

**Windows 注意事项**：pip 装的 `semgrep.exe` 是 shim，会按名 exec `pysemgrep`，
所以光解析绝对路径不够，必须把 `%APPDATA%\Python\Python3xx\Scripts` 注入 PATH；
Python 默认 GBK 会让含非 ASCII 的规则文件解析失败，调用时须设 `PYTHONUTF8=1`。
两点都由 `src/handlers/deep-review-tools.js` 的 `_probeEnv()` / `_runSemgrep()` 处理。

**扫描范围**必须与源码清单对齐（`buildSemgrepTargets()`）：直接扫 `.` 会把 `coverage/` 生成物、
vendored UMD bundle、嵌套仓库（自带 `.git`）一起扫进来。本仓库曾因此报 12 处，
全是这类文件，真实代码 0 处。

#### 属性测试（`setup` 2.3）

`setup --auto` 默认走 e2e 分支，显式选 `property` 才跑：

```bash
node claude-scene/src/index.js start setup --auto   # 走 e2e
# 交互选择「属性测试设施」→ 跑 propertyTestScout
```

检测 `fast-check`（JS）/ `hypothesis`（Python）→ 找引用该库的测试文件 → 用项目自己的 runner 跑。
**从不擅自安装依赖、不写目标项目文件**。三条 SKIP 路径都区分清楚：
库没装 / 装了但没有用例（runner 报 "No test files"）/ 没有 runner。

### 3.2 有意**不**接入工作流的工具

以下三个工具无法在本地 CLI 真跑,留在工作流里只会每次贡献一个永久 noop、稀释信噪比
（而 noop 在本引擎里代表"未验证",会干扰验收判断）。接入方式记在这里,需要时手工加：

| 工具 | 为何不接入 | 想用时怎么做 |
|------|-----------|-------------|
| SonarQube / sonar-scanner | 需自建服务器或 SonarCloud 令牌 + `sonar-project.properties` | 装 `sonar-scanner`,写好 properties 后手动跑 |
| CodeQL | 需 GitHub 下载 ~1GB bundle；query pack 对私有仓库要 GitHub Advanced Security 许可 | 网络可达时手工建库分析 |
| Bearer SAST | Go 二进制，需 Go proxy / GitHub releases / Docker Hub —— 三者本机均不可达（`pip bearer` 是另一个 python helper 库） | 网络恢复后 `brew install bearer/tap/bearer` |
| Joern | CPG 代码属性图，需 GitHub release zip（含 JVM），无 pip/npm 包 | 网络恢复后下载 release 手动装 |
| Infer (facebook) | 无 Windows 支持，需 GitHub release / opam（`npm infer` 是「从邮箱猜名字」的假包） | 在 Linux/macOS 或 WSL 下装 |
| Alibaba open-code-review | npm/pip 均无包,无本地 CLI | 部署其 Review Agent 服务,或对话模式调用 |
| ai-codereviewer | 仅 GitHub Action 形态 | 加 `.github/workflows/ai-review.yml`,交给 CI |

---

## 4. MCP 服务器 (`.mcp.json`)

| 服务器 | 最后核查 |
|--------|---------|
| codegraph, github, context7, tavily-search, playwright, filesystem, sequential-thinking, memory, stripe, supabase, resend, sentry, bearer, detox, mobsfscan | 2026-07-24 |

> **核查**: MCP 服务器通过 `npx` 拉取,版本随上游 npm 包。`/check` 会检测 MCP 配置健康度。

---

## 更新日志

> 按时间倒序。每次工具/Skill 更新记一行。格式: `日期 | 工具 | 旧版本 → 新版本 | commit | 备注`

| 日期 | 工具 | 变更 | Commit | 备注 |
|------|------|------|--------|------|
| 2026-12-06 | 根 npm 范围更新 | claude-mem 12.4.7→**12.7.5**、react/react-dom 19.2.7→**19.3.1**、@vitest/coverage-v8 4.1.9→**4.1.12**、pseudo-localization 3.1.2→**3.1.3** | — | `npm update`；vitest 本体锁 4.1.9 不动 |
| 2026-12-06 | `hurl` | 8.0.1 → **8.1.0** | — | winget `Orange-OpenSource.Hurl` 装到临时目录后拷 exe+dll 进 `~/bin`（手工二进制维护方式不变），装完卸掉 winget 登记 |
| 2026-12-06 | `lychee` | **0.24.2**（已是最新） | — | crates.io API 核实 `max_stable_version=0.24.2`；GitHub releases 之前不可达，故改用 crates.io 查真值 |
| 2026-12-06 | `sqlfluff` | **4.6.0**（新装） | — | `pip install -U sqlfluff`；脚本落在 `%APPDATA%\Python\Python314\Scripts` |
| 2026-12-06 | bruno CLI | **4.4.0**（新装） | — | `npm i -g @usebruno/cli`，命令 `bru` |
| 2026-12-06 | 全局 npm 工具 | aislop **0.24.0**、@agentmemory/agentmemory **0.9.34**、@axe-core/playwright **4.14.1**、detox-cli **20.51.4**、pip **26.3** | — | patch/minor 直接升；`pnpm 12` / `playwright 1.65`+浏览器 / `bun 1.4` / `@react-native-community/cli 21` / `claude-mem 17` 属大版本，未动 |
| 2026-12-06 | `Node.js` / `Git` / `trivy` / `shellcheck` | 下载受阻（非代码问题） | — | Node 26.12.1 的 MSI 需管理员权限（当前会话未提权→静默失败）；Git 2.56.1 与 trivy/shellcheck 的安装包都在 GitHub releases，`github.com:443` 全程间歇不可达 |
| 2026-12-06 | claude-scene 依赖 | commander **15.1.0**、inquirer **14.3.2**、ora **9.4.1**、chalk **5.6.2** | — | 镜像 ETARGET → `--registry=https://registry.npmjs.org` |
| 2026-12-06 | `@critiq/cli` / `@critiq/rules` | 0.4.0 → **0.5.0** / 0.4.0 → **0.4.1** | — | npm 显式安装；`npm run crap` 基线格式不变 |
| 2026-12-06 | `.mcp` 子仓 pull | resend-mcp `ba4bca7`→**`862dab7`**(v2.32.0)、tavily-mcp `7bcf907`→**`a65282e`**(v0.2.23)、supabase-mcp 已最新、sentry-mcp 已最新 | — | 三个子仓 fast-forward + `npm/pnpm install` 重装 |
| 2026-12-06 | `sentry-mcp` / `tavily-mcp` (npm) | @modelcontextprotocol/sdk **1.32.2**、@sentry/node **9.47.2**、zod **3.25.76**、@types/node **22.20.7** | — | `npx tsc --noEmit` 通过 |
| 2026-12-06 | `act` | 0.2.89 → **0.2.98** | — | winget |
| 2026-12-06 | `restic` | 0.19.1 → **0.20.0** | — | winget，包 ID `restic.restic` |
| 2026-12-06 | `gitleaks` | 8.30.1（winget 源内已最新） | — | 无可用升级 |
| 2026-12-06 | `semgrep` / `ruff` / `skillspector` | **1.188.0** / **0.17.6** / **2.13.8** | — | pip 统一升级；脚本目录已在 PATH |
| 2026-12-06 | `specify-cli` | 0.14.3.dev0 → **1.4.9.dev0** | be0c8d6 | `uv tool upgrade`，spec-kit HEAD；`speckit-*` 11 个 skill 结构不变 |
| 2026-12-06 | `kimi-cli` | 1.12.0 → **1.52.0** | — | uv tool，PyPI 下载慢（kimi-cli 5.4MiB + pillow 6.8MiB） |
| 2026-12-06 | `code-review-graph` | v2.3.7 → **v2.4.0** | bbdda4b | 7 个子 skill 上游重写（`get_minimal_context_tool` 先行 + 5 次调用预算）；本地保留中文 MCP↔CLI 映射表 |
| 2026-12-06 | `arch-grower` | `955d537` → **`8699133`** | 8699133 | 上游引入 `arch_engine` 14 模块 + basic/advanced 双模式 + `--embed` 内嵌 `.arch/scripts/`；有意排除上游 `docs/`（1.3MB 配图/看板示例） |
| 2026-12-06 | `landing-page-design` | `ded7efc` → **`456d9e0`** | 456d9e0 | 新增 28 条命名 Text styles + 「不得编造事实」条款 + 390px 无溢出 + tagline reveal reduced-motion 回退；保留本地中文 description 与集成约定附录 |
| 2026-12-06 | trailofbits ×4（`insecure-defaults` / `property-based-testing` / `sharp-edges` / `variant-analysis`） | 复核：与上游逐字节一致 | 149d7b2 | 上游已 plugin 化（`.claude-plugin/` + `workflows/`），本地保留扁平 SKILL.md + references 是引擎适配的主动选择 |
| 2026-12-06 | `i-have-adhd` | `8c712ab` → **`cac5dd3`** | cac5dd3 | 上游新增 `disable-model-invocation`/metadata、改写 §9「列表封顶 5 条」（补“不得因展示规则而丢掉相关内容”）、换掉两处示例；本地保留 frontmatter 精简策略 |
| 2026-12-06 | `hallmark` | 上游 `73d0644` → **`04977e1`**（未覆盖，记分叉） | 04977e1 | 上游已重构为 154 行 SKILL + 18 个新 references（anatomy/brand-truth/craft/gates/…），与本地 557 行分叉版（slop-test/contract/themes/…）不同代；盲目覆盖会丢本地定制并断引用，待专项评估 |
| 2026-07-25 | `fast-check` 4.10.2 / `Stryker` 10.1.1 | 新增集成 | — | setup 2.3 属性测试 / qa 6.5 变异测试; 抓静态分析抓不到的逻辑错 |
| 2026-07-25 | `CodeQL` | **移除** | — | 需 ~1GB bundle + 私有仓库要 GHAS 许可; 网络到不了 GitHub = 永久 noop |
| 2026-07-25 | `semgrep` | 新增集成 | — | review 4.6; 自带离线规则包 10 条; Windows 需 PATH+PYTHONUTF8 |
| 2026-07-25 | SonarQube / open-code-review / ai-codereviewer | **不接入** | — | 无法本地 CLI 真跑, 接入方式见 3.2 |
| 2026-10-24 | `speckit-*` (11 个) | specify-cli 0.14.3.dev0 → **1.2.3** | — | 新增 scripts/handoffs/tools 字段, hook 处理细节优化 |
| 2026-10-24 | `speckit-*` (6 个) | 集成到场景 | — | analyze→review, checklist→feature, constitution→new-project, converge→feature, taskstoissues→feature, clarify→spec 命令 |
| 2026-10-24 | `mattpocock` | 核查: v1.2.x 本地定制 → v1.3.1 | — | 上游有 37 个技能,本地保留 29 个定制版 |
| 2026-10-24 | `pa11y-ci` | 4.1.1 → **5.0.0** | — | major,配置格式变化,需迁移 |
| 2026-11-07 | `crapper` | 首次接入 (git HEAD) | unclebob/crapper | 0BSD,Python≥3.11+tree-sitter,函数级 CRAP(`CC²×(1-cov)³+CC`)；`npm run crap` 落 `claude-scene/src/data/crap-baseline.json` 基线回归门,只新增/超基线报红,`--no-coverage` 只测复杂度 |
| 2026-11-07 | `crapper` | 接入 `/review` 可选勾选项 | 内部 | review.json 新增 `crap_check`(默认关)→ step 2.94 `action: crap`(`handleCrap`)；判据与独立命令共用 `lib/crap-tool.js`；咨询式只 `warn`/`skip` 永不 `fail`,目标项目有 `coverage/lcov.info` 才算 CRAP |
| 2026-10-24 | `@biomejs/biome` | 2.5.3 → **2.6.2** | — | minor,配置 schema 自动升级 |
| 2026-07-25 | `restic` | 0.19.0 → 0.19.1 | — | winget,patch |
| 2026-07-25 | `ruff` | 0.15.15 → 0.16.0 | — | pip,minor |
| 2026-07-25 | `specify-cli` | 0.11.2.dev0 → 0.14.3.dev0 | — | uv tool,从 spec-kit git HEAD,speckit-* skill 不受影响 |
| 2026-07-25 | `eslint-plugin-unicorn` | 67.0.0 → 72.0.0 | — | npm,换 import-x 解锁 peer,35 条新规则批量关闭 |
| 2026-07-25 | `@cyclonedx/cyclonedx-npm` | 4.2.1 → 6.0.0 | — | npm,major,SBOM 输出正常 (CycloneDX 1.6) |
| 2026-07-25 | `eslint-plugin-import-x` | 首次接入 4.17.1 | — | 替代 eslint-plugin-import (eslint 10 peer 解锁) |
| 2026-07-25 | `eslint` | 10.7.0 → 10.8.0 | — | npm,minor |
| 2026-07-25 | `playwright` | 1.61.1 → 1.62.0 | — | npm,minor |
| 2026-07-25 | `code-review-graph` | 核查: 已最新 v2.3.7 | — | 内容一致,仅 CRLF 差异 |
| 2026-07-24 | `i-have-adhd` | 首次接入 (上游无 version) | 8c712ab | ayghri/i-have-adhd,纯按需 /i-have-adhd,frontmatter 精简 |
| 2026-07-23 | `code-review-graph` | 首次接入 | 96c4a0d | tirth8205,7 子 skill,Tree-sitter 知识图谱 |
| 2026-07-14 | `hallmark` | v1.1.0 首次接入 | 73d0644 | Nutlope/hallmark,20 主题 + 57 slop-test |
| 2026-06-11 | 初始工具集 | 首次接入 | 013c00c | 14 skill + npm 包 + 外部工具 初始 release |

---

## 待办

- [ ] Task #1: 三平台验证 `i-have-adhd` 加载 (Codex/ZCode/pi)
- [ ] 清理孤儿 submodule `.claude/tools/agent-egress-bench` (`.gitmodules` 无 mapping)
- [ ] scanUpdates 盲区:`scanSkills` 不对比上游 release,`scanCliTools` 不对比 pypi 最新版
- [ ] `hallmark` 上游无 tags,需 commit hash 追踪机制
- [ ] `hallmark` 本地 557 行分叉版 vs 上游 `04977e1` 重构版（154 行 SKILL + 18 新 references）
      专项评估：要么完整迁移到上游新架构，要么把上游新规则（brand-truth / gates / dark-mode 等）挑进本地
- [ ] `hurl` 已升 8.1.0、`lychee` 已确认最新；剩余需下载项：`trivy 0.77.0` / `shellcheck 0.11.0`
      （winget 下载 GitHub releases 阻塞，后台重试中）、`Git 2.56.1`（同上）
- [ ] `Node 26.12.1` 需管理员权限（当前非提权，MSI 静默失败）；可行方案：下载 win-x64 zip 解到用户目录并前置 PATH
- [ ] `Python 3.12.10` 未动（与现有 3.12.9 并存会造成 PATH 歧义，等下次重装/大版本时一并处理）
- [ ] `web-design-engineer` 上游 repo not found,待确认是否换源或弃用
- [ ] 下次 `/deps` 工作流时,用 `npm outdated` + 上游 release 对比本表,更新过期项
