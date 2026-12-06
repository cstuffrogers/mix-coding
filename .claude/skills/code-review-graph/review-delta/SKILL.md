---
name: review-delta
description: Review only changes since last commit using impact analysis. Token-efficient delta review with automatic blast-radius detection.
argument-hint: "[file or function name]"
---

# Review Delta

Review only the changed code and its blast radius.

## MCP vs CLI（本地追加，非上游内容）

本系统 light 模式（默认）不启用 `code-review-graph` MCP server。下文步骤写的是 MCP 工具调用；
若 MCP server 未在线，用等价 CLI 命令拿到同样结果（`uvx code-review-graph <cmd>`）：

| MCP 工具 | CLI 等价 |
|---|---|
| `get_minimal_context_tool(task=…)` | `detect-changes --brief`（风险面板）/ `status` |
| `list_graph_stats_tool()` | `status`（`--json` 出机器可读） |
| `build_or_update_graph_tool()` | `update`（增量）/ `build`（全量） |
| `detect_changes_tool(...)` | `detect-changes`（`--details all` 附图上下文） |
| `get_review_context_tool()` | `impact --detail-level compact`（配合变更文件） |
| `query_graph_tool(pattern=…, target=…)` | `query <pattern> <target>` |
| `get_impact_radius_tool()` | `impact [--files …] [--depth N]` |
| `get_affected_flows_tool()` | `flows` / `flow --id <ID>` |
| `semantic_search_nodes_tool()` | `search <query> [--kind Function]` |
| `find_large_functions_tool()` | `large-functions [--min-lines N]` |
| `get_architecture_overview_tool()` | `architecture` |
| `refactor_tool(mode="rename")` + `apply_refactor_tool()` | `refactor rename --old-name A --new-name B` |

⚠️ 两个语义差异，CLI 上手前必读：

1. **CLI 的 `refactor rename` 直接改文件**，没有 MCP 的「先返回编辑清单、确认后再 apply」两步。
   批量改名之前先 `git status` 留底，或先在小文件上试一次。
2. **CLI 的 `refactor suggest` / `refactor dead_code` 只读**，与 MCP 行为一致，可放心跑。

图库存于 `.code-review-graph/graph.db`，CLI 直接读库，无需 server 在线。

## Steps

1. Call `get_minimal_context_tool(task="review changes")`. If it returns `status: not_ready`, call `build_or_update_graph_tool()` and continue.
2. Call `detect_changes_tool(detail_level="minimal")` for risk-scored changed functions, test gaps and affected flows. Changes come from `git diff` against `HEAD~1`; if the argument names a file, pass it in `changed_files`.
3. Call `get_review_context_tool()` (standard detail: `minimal` returns no source and no `review_guidance`) when you need source snippets for the changed areas and `review_guidance` (untested functions, wide blast radius, inheritance changes).
4. For each untested high-risk function, confirm with `query_graph_tool(pattern="tests_for", target="<function>")`.
5. Use `detail_level="standard"` only for a high-risk item the minimal output leaves unclear. Do not load whole files unless a snippet is not enough.

## Report

- Summary: one line
- Risk: low, medium or high, from the blast radius
- Issues: bugs, missing tests, style
- Blast radius: impacted files and functions
- Recommendations
