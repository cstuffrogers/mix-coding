# NOTICE — modern-web-guidance（薄壳）

本目录**不是** `GoogleChrome/modern-web-guidance` 的分发包，也没有 vendor 它的 250 条指南。

## 来源

- 上游：<https://github.com/GoogleChrome/modern-web-guidance>（npm `modern-web-guidance`，Apache-2.0）
- 上游文档：<https://developer.chrome.com/docs/modern-web-guidance>
- 本仓库只取**判据**：`SKILL.md` 里 24 行「老写法 → 平台原生」对照表由上游指南的主题清单归纳而来，
  文字与措辞为本仓库自行撰写；额外补了上游没有的「支持面护栏」一节与两个场景挂点约定。

## 改动清单（相对上游）

1. 压缩为单文件 `SKILL.md`（上游是 `guides/**` 多文件 + 检索 CLI）。
2. 对照表按「需求 → 别再写/别再引 → 用」重写，不是上游原文摘录。
3. 新增「支持面护栏」：上游内置兼容数据，本仓薄壳没有，因此把「先查兼容再砍库」写成硬规则。
4. 新增挂点约定：`feature` step 2.57 `declare-platform-baseline` / `bugfix` step 5.95 `check-native-first`。

## 许可

- 上游 Apache-2.0（`npx modern-web-guidance` 与你本机的副本适用该许可）。
- 本目录的判据整理文本随本仓库（Elastic License 2.0）发布；引用上游事实（API 名称、平台行为）不构成再分发。
- 若将来要把上游 `guides/**` 拷进仓库，必须连同 `LICENSE` 与署名一起拷，并更新 `README.md` 的组件计数。
