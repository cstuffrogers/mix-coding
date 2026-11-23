# NOTICE — distinctive-ai-design

本目录（`SKILL.md` / `references/` / `tests/` / `agents/`）来自第三方开源仓库，**不是**本仓库
（Mix-Coding System）的原创内容。

| 项 | 值 |
|---|---|
| 上游 | https://github.com/houxin0010/distinctive-ai-design |
| 路径 | 仓库根目录（SKILL.md、agents/、references/、tests/、README*.md、docs/） |
| 版本 | commit `92c6836`（2026-11-23 取，Merge pull request #1） |
| 作者 | houxin0010 |
| 许可 | ⚠️ **上游未提供 LICENSE 文件**（默认保留所有权利）。本仓库因本地工作流使用而收录，未做任何再分发承诺；如需移除，删除本目录即可，不涉及其他组件依赖。 |

## 本地改动（为可追溯而列全）

1. **未 vendor `.git/` 与 `.github/`**：版本库元数据与上游 CI 工作流，技能运行不需要。
2. **`docs/` 保留**：上游自带契约测试（`tests/test_smoke.py`）会校验 README 中指向
   `docs/VALIDATION.md` 的相对链接，删除会导致上游测试失败，故保留。
3. **上游回归测试在 Windows + Python 3.14 下有环境 bug**：`ValidatorRegressionTest` 的负向
   fixture 用 locale 编码（gbk）读临时 SKILL.md 触发 `UnicodeDecodeError`，与技能内容无关。
   本仓库验证时运行 `SmokeTest::test_repository_contract`（契约校验）**通过**，回归负向用例
   的失败不归因于本仓库改动。
