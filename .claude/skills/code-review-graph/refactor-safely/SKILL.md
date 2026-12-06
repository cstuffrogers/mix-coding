---
name: refactor-safely
description: Plan and execute safe refactoring using dependency analysis
---

## Refactor Safely

Plan a refactor from the dependency graph and apply renames from a preview.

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

### Steps

1. Call `refactor_tool` with `mode="suggest"` for refactoring candidates, or `mode="dead_code"` for unreferenced code.
2. For a rename, call `refactor_tool` with `mode="rename"`, `old_name` and `new_name`. Check the returned edit list before applying.
3. Call `apply_refactor_tool` with the returned `refactor_id` to apply the rename.
4. Before a large refactor, call `get_impact_radius_tool` and `get_affected_flows_tool` to see the dependents and critical paths involved.
5. Call `find_large_functions_tool` to find functions worth splitting.
6. After the change, call `detect_changes_tool` to confirm the impact matches the plan.

## Token Efficiency Rules
- Call `get_minimal_context_tool(task="<your task>")` before any other graph tool.
- Pass `detail_level="minimal"` unless it is not enough. Minimal drops source, so leave `semantic_search_nodes_tool(include_source=True)` and `get_review_context_tool` at standard.
- Prefer a targeted `query_graph_tool` call over a broad listing call.
- Budget: about five tool calls per task. Source snippets stand in for file reads.
- Read the implementation and its tests before changing code. The graph narrows scope; it does not replace the source.
