# NOTICE — arch-grower

本目录（`SKILL.md` / `scripts/` / `references/` / `tests/`）来自第三方开源仓库，**不是**本仓库
（Mix-Coding System）的原创内容。

| 项 | 值 |
|---|---|
| 上游 | https://github.com/Tobi1chi/arch-grower |
| 路径 | 仓库根目录（SKILL.md、scripts/、references/、tests/） |
| 版本 | commit `955d537ac7a6`（2026-11-20 取） |
| 作者 | Tobi1chi |
| 许可 | **MIT**（见同目录 `LICENSE`，版权行保留原样） |

## 本地改动（为可追溯而列全）

1. **CLI 入口行适配**：上游写的是 `uv run --no-project "$ARCH_GROWER_CLI" <命令>`。
   本机 uv 虽可用，但该脚本**零依赖**，改为优先 `python "$ARCH_GROWER_CLI" <命令>`
   （Python 3.10+ 即可），uv 作为可选方式保留。其余内容一字未动。
2. **未 vendor 上游 `docs/`**：1.3MB 的 README 配图与示例看板 HTML，技能运行不需要，
   为控制仓库体积不纳入。原始内容仍在上游仓库。

## 集成定位

填补本系统 `/plan`、`/spec` 之前的空档：用户带着**模糊想法 + 需要架构级权衡决策**时，
用 arch-grower 逐轮二选一推演架构图（Graph IR、待定节点、储备区、Walking Skeleton）；
想法已清晰、进入排期/规格阶段后，再交给 `/plan` / `/spec`。
它是 **skill 而非场景命令**，通过自然语言触发或 @ 技能名唤醒，不新增场景、不改引擎。

## 运行前提

- Python 3.10+（本机 3.14），零第三方依赖，无需安装。
- 上游测试用 pytest（本机 9.0.2）：`python -m pytest tests/ -q`。
- 本仓库 `lint:ruff` 的 ruff 未装在依赖中，vendored 的 `.py` 文件不受 lint 约束。
