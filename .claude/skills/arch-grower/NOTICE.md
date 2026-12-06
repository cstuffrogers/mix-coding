# NOTICE — arch-grower

本目录（`SKILL.md` / `MANIFESTO.md` / `scripts/` / `references/` / `tests/`）来自第三方开源仓库，
**不是**本仓库（Mix-Coding System）的原创内容。

| 项 | 值 |
|---|---|
| 上游 | https://github.com/Tobi1chi/arch-grower |
| 路径 | 仓库根目录（SKILL.md、MANIFESTO.md、scripts/、references/、tests/） |
| 版本 | commit `8699133`（2026-12-05 取） |
| 作者 | Tobi1chi |
| 许可 | **MIT**（见同目录 `LICENSE`，版权行保留原样） |

## 本地改动（为可追溯而列全）

1. **未 vendor 上游 `docs/`**：约 1.3MB 的 README 配图与示例看板 HTML，技能运行不需要，
   为控制仓库体积不纳入（README 里的图片链接因此失效，不影响脚本）。原始内容仍在上游仓库。
2. **不再保留旧的 CLI 入口改写**：上一版曾把 `uv run --no-project` 改为优先 `python "$ARCH_GROWER_CLI"`。
   上游 8699133 起官方推荐把引擎内嵌到目标项目 `.arch/scripts/`（`arch init --seed "…" --embed`
   或对老项目 `arch bootstrap`），该做法已覆盖本机需求，故本地改动撤销，SKILL.md 一字未动。

## 本次升级要点（955d537ac7a6 → 8699133）

- **basic / advanced 双模式**：默认 basic 单流水线；需要星形中枢、环形闭环或子系统分层时
  经用户同意切 advanced（`arch config --mode advanced`），护栏为 `max_chain_len=6`、`max_active_holes=3`。
- **引擎模块化**：新增 `scripts/arch_engine/`（14 个模块：kernel、graph、graph_ops、fold_ops、
  patch_ops、record_ops、records、refs、views、invariants、migration、dashboard、common、`__init__`）。
- **新能力**：`arch_connect` / `arch_disconnect` / `arch_set_edge_contract`、`--role entry|exit`、
  `--topology star|ring`、`--preset lean`、`arch config`、`arch bootstrap` / `--embed`。
- **新文档**：`MANIFESTO.md`、`references/advanced.md`、`references/topology_patterns.md`。
- **测试扩展**：`tests/` 从 1 个文件增至 5 个（`test_kernel.py`、`test_invariants.py`、
  `test_patch.py`、`fuzz_ops.py` + 更新的 `test_arch_cli.py`）。

## 集成定位

填补本系统 `/plan`、`/spec` 之前的空档：用户带着**模糊想法 + 需要架构级权衡决策**时，
用 arch-grower 逐轮二选一推演架构图（Graph IR、待定节点、储备区、Walking Skeleton）；
想法已清晰、进入排期/规格阶段后，再交给 `/plan` / `/spec`。
它是 **skill 而非场景命令**，通过自然语言触发或 @ 技能名唤醒，不新增场景、不改引擎。

## 运行前提

- Python 3.10+（本机 3.14），零第三方依赖，无需安装。
- 上游测试用 pytest（本机 9.0.2）：`python -m pytest tests/ -q`。
- 本仓库 `lint:ruff` 的 ruff 未装在依赖中，vendored 的 `.py` 文件不受 lint 约束。
