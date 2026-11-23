---
description: 多 agent 并行扇出，worktree 比选
argument-hint: "[任务描述]"
---
Run the Mix-Coding System `fanout` workflow by executing:

```bash
claude-scene start fanout --auto $ARGUMENTS
```

Report the command output and the acceptance triple (changes / verify command / verify result).

**说明**：`/fanout` 借鉴 orca 的 worktree-per-agent 模型——为同一任务扇出多个候选，每个跑在独立 git worktree，子代理并行执行，量化比较候选 diff 后合并胜者。需要指定子代理 CLI 时，用 `--agent-cmd <cli>` 走 CLI spawn 并行模式（可脚本化）；否则引擎生成任务卡，由外层 agent 派发子代理。选胜者用 `--choice <编号>`。收集 diff 之后引擎会出**分支看板**（`fanoutBoard`，借 oil-govern 手法）：各候选分支领先基线的提交数、worktree 脏状态与 diff 规模，按「进行中 / 可清理」分组，供选胜者参考。
