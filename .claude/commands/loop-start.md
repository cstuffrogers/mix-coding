---
description: 启一个带安全默认值与停止条件的自主循环
---

# Loop Start Command

> **子动作**：这是 `/loop` 场景（18 步）的子命令 —— 只负责「起一个带安全默认值的自主循环」，
> 它自己不是场景（没有 JSON、没有步数）。要看整体工作流请跑 `/loop`；看活跃循环用 `/loop-status`。

Start a managed autonomous loop pattern with safety defaults.

## Usage

`/loop-start [pattern] [--mode safe|fast]`

- `pattern`: `sequential`, `continuous-pr`, `rfc-dag`, `infinite`
- `--mode`:
  - `safe` (default): strict quality gates and checkpoints
  - `fast`: reduced gates for speed

## Flow

1. Confirm repository state and branch strategy.
2. Select loop pattern and model tier strategy.
3. Enable required hooks/profile for the chosen mode.
4. Create loop plan and write runbook under `.claude/plans/`.
5. Print commands to start and monitor the loop.

## Required Safety Checks

- Verify tests pass before first loop iteration.
- Ensure project linting and test commands are functional (run a quick smoke test).
- Ensure loop has explicit stop condition.

## Arguments

$ARGUMENTS:
- `<pattern>` optional (`sequential|continuous-pr|rfc-dag|infinite`)
- `--mode safe|fast` optional
