---
description: 代码审查 + 安全审计（可勾模式）
argument-hint: "[args]"
---
Run the Mix-Coding System `review` workflow by executing:

```bash
claude-scene start review --auto $ARGUMENTS
```

Report the command output and the acceptance triple (changes / verify command / verify result).

**说明**：审查开始前引擎会先跑 **范围预检**（`scopePrecheck`，step 0.6）：列出变更文件，与已确认计划声明的允许路径比对并标记越界文件（借 oil-dev-skills 手法）；未声明允许范围时只报告清单、不判定，越界文件先与用户确认再继续。
