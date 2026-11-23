# NOTICE — taste-skill

本目录（`SKILL.md` / `assets/` / `library/` / `references/` / `scripts/`）来自第三方开源仓库，
**不是**本仓库（Mix-Coding System）的原创内容。

| 项 | 值 |
|---|---|
| 上游 | https://github.com/Leonxlnx/taste-skill |
| 路径 | `skills/taste-skill/`（仓库内子 skill，SKILL.md 中 name 为 `design-taste-frontend`） |
| 版本 | commit `6c0b5c78f5d31776e2210305abaa210cdc0030bf`（2026-11-23 取） |
| 作者 | Leonxlnx |
| 许可 | **MIT**（见同目录 `LICENSE`，版权行保留原样） |

## 本地改动（为可追溯而列全）

1. **未 vendor 仓库根目录其他文件**：上游仓库根的 `install.sh`、`examples/`、`CHANGELOG.md`
   与技能运行无关，未纳入。
2. **`assets/`（约 38MB）全量保留**：SKILL.md 的构建流程明确引用 `assets/photos`、
   `assets/objects`、`assets/layout` 等素材作为产出来源，删除会使技能不可用。
