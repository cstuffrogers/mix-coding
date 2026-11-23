---
description: 多 agent 并行扇出，worktree 比选
argument-hint: "[任务描述]"
---

# /fanout — 并行编排（Fanout）

参考 **orca** 的 **worktree-per-agent** 模型：为同一任务扇出多个候选，每个候选跑在**独立 git worktree**，子代理**并行**执行，量化比较候选 **diff**，合并胜者，清理其余 worktree。

适合「同一任务有多种可行实现路径，想让多个 agent 各写一版再挑最好的」这类场景——比单 agent 串行尝试更快、对比更直观。

## Usage

```text
/fanout                          # 交互式，会先问扇出数量
/fanout 给登录页加暗色模式       # 带任务描述
/fanout 重构导出逻辑 --choice 2   # 指定胜者候选
```

## 核心机制

1. **fanoutPrepare** — 校验目标路径是 git 仓库，确定基线分支，检查工作区状态（有未提交改动会 warn，合并时可能冲突）
2. **fanoutCreateWorktrees** — 为每个候选创建独立 git worktree，基于基线分支新建 `fanout/cand-N` 分支
3. **fanoutDispatch** — 在每个 worktree 派发子代理并行执行同一任务
4. **fanoutCollectDiffs** — 收集每个候选的 diff 与量化指标（文件数 / 行数），写入 `.fanout/cand-N.diff`
5. **fanoutBoard** — **分支看板**（借 oil-dev-skills/oil-govern 手法）：汇总各候选分支领先基线的提交数、worktree 脏状态、diff 规模，按「进行中 / 可清理」分组，给选胜者提供决策依据；纯信息性输出，不阻塞后续比较
6. **fanoutCompare** — 量化比较候选 diff，生成对比表与推荐胜者
7. **select** — 选择胜者候选（`--choice <编号>` 或交互选择）
8. **fanoutMerge** — 合并胜者分支到基线（主工作区，`--no-ff`）
9. **fanoutCleanup** — 清理候选 worktree 与分支（保留 `.fanout/` 任务卡与 diff 供复盘）

## 子代理派发的两种模式

### ① CLI spawn 模式（可脚本化，推荐）

通过 `--agent-cmd` 指定子代理 CLI，引擎用 `spawn` 在各 worktree **真正并行**执行 `<agent-cmd> -p <prompt>`：

```text
/fanout 重构导出逻辑 --agent-cmd claude --choice 1
```

这是对标 orca「CLI 暴露应用本身」的做法——引擎本身就是可脚本化入口，适合 CI / agent 代跑。

### ② 对话模式（无 --agent-cmd）

引擎为每个候选生成任务卡（`.fanout/cand-N.md`），由外层 agent 用子代理工具（Task/subagent）在各 worktree 派发执行。子代理完成后再继续 `fanoutCollectDiffs`。

## 非交互环境（agent / pi / 脚本代跑）

- step 1（askUser）需要人工回答扇出数量。没有 TTY 也没传表态时，引擎会**停在该步并 exit 2**。此时先问用户，再按答案重跑。
- step 6（select）需要指定胜者。用 `--choice <编号>` 指定；不指定且无 TTY 时同样停步等表态。
- CLI spawn 模式（`--agent-cmd`）可全程脚本化，无需人工介入。

## 与 orca 的关系

orca 是独立的多编码 agent 编排桌面应用（worktree-per-agent + diff 比较）。本项目的 `/fanout` **不 vendor orca**，而是借鉴其核心模型，做成本项目工作流场景内的轻量编排能力——不引入桌面应用依赖，直接在命令行/场景引擎内复用 git worktree 机制。orca 仍可作为外部工具被其他场景引用。

## 注意

- 扇出数量默认 3，上限 16（避免 worktree 过多拖慢 git）
- 工作区有未提交改动时，worktree 基于已提交基线创建，但合并胜者时可能冲突——建议先提交或暂存
- `.fanout/` 目录为运行期产物（任务卡 + diff），建议加入 `.gitignore`
- 合并出现冲突时，step 7 会 fail 并提示在主工作区手动解决
