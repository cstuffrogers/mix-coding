---
name: modern-web-guidance
description: Modern Web platform facts — the "old way → native way" map for container queries, :has(), View Transitions, Popover, <dialog>, anchor positioning, field-sizing, oklch/color-mix, @starting-style, scroll-driven animations, :user-valid, speculation rules and INP/LCP work. Use before adding a UI dependency or polyfill, before writing JS that re-implements a platform feature, and when reviewing frontend code that ships a library for something the browser now does natively. Complements impeccable / web-design-engineer / awesome-design-md, which judge taste; this one judges whether the platform already solves it.
user-invocable: true
argument-hint: "[declare-platform-baseline|check-native-first] [目标文件或描述]"
---

# Modern Web Guidance（薄壳）

**职责只有一条**：在「引一个库 / 写 200 行 JS」之前，先回答「浏览器是不是已经会了」。
不判品味（那是 `impeccable` / `web-design-engineer` / `awesome-design-md` 的活）。

## 两个模式

| 模式 | 何时 | 产出 |
|---|---|---|
| `declare-platform-baseline` | `feature` step 2.57，写实现之前 | 一句「本次要用到的平台原生能力」清单 + 「这些不引库」的结论 |
| `check-native-first` | `bugfix` step 5.95，动手修前端 bug 之前 | 根因判断：这个 bug 是不是「用 JS 重实现了平台能力」造成的 |

两个模式都只输出结论，不改代码。

## 查证：上游 CLI 的真接口

**不要背表**，表只是离线的兜底。上游 250 条指南带浏览器兼容数据，按需查：

```bash
npx modern-web-guidance@latest search "<用自然语言描述你要干的事>"   # 返回相关指南 + guide id
npx modern-web-guidance@latest retrieve "<guide-id>"                # 取完整指南（含兼容性与回退建议）
npx modern-web-guidance@latest legacy-scan <路径>                    # 扫出代码里可以现代化的老写法
```

- `legacy-scan` 是 `check-native-first` 模式的**首选**动作：它直接给出「这段代码哪里在重复实现平台能力」。
- 裸跑 `npx modern-web-guidance` 是**交互安装向导**，不是查询 —— 别在非交互场景里用。
- 本机没这个包（离线/不许拉包）时，用下面的对照表兜底，并在结论里写明「未查兼容数据」。

## 判据（按顺序）

1. 能跑 CLI 就先跑 `search` / `legacy-scan`，以它的兼容数据为准。
2. 跑不了再查对照表 —— 命中就不许再加库、不许再手写轮询/监听。
3. 表里没有、CLI 也查不到 → 按「渐进增强」处理：原生做基线，功能不依赖它。
4. 只有原生确实做不到（或目标浏览器明确不支持且必须支持）才引库，并在提交信息里写清是哪一条查不到。

## 对照表：老写法 → 平台原生

| 需求 | 别再写 / 别再引 | 用 |
|---|---|---|
| 组件级响应式 | resize 监听 + JS 断点 | `@container (width > …)` + `container-type: inline-size` |
| 父元素按子元素变化 | JS 查 `querySelector` | `:has()` |
| 下拉/提示浮层 | 浮层库、手算 top/left | `popover` 属性 + `popovertarget`（自带顶层与点外关闭） |
| 模态框 | 模态库、手写焦点陷阱 | `<dialog>` + `showModal()` + `::backdrop` |
| 浮层跟随锚点 | Floating UI / popper | `anchor-name` + `position-anchor` + `position-try` |
| 输入框随内容增高 | JS 改 rows / scrollHeight | `field-sizing: content` |
| 主题色、混色、明暗 | JS 算色值、主题库 | `oklch()` / `color-mix()` / `light-dark()` / `@property` |
| 进场动画（含首次渲染） | JS 加 class 再过渡 | `@starting-style` + `transition-behavior: allow-discrete` |
| 滚动驱动动画 | scroll 监听 + rAF | `animation-timeline: view()` / `scroll()` |
| 长页面/长文档渲染 | —（这条不能替代虚拟列表，见下行） | `content-visibility: auto` + `contain-intrinsic-size` |
| 上万条目的长列表 | 只靠 CSS 扛 | **仍要虚拟滚动**；`content-visibility` 跳的是渲染/布局，DOM 与 JS 成本照旧 |
| 表单校验提示 | JS blur 校验 | `:user-valid` / `:user-invalid` + `required` / `pattern` |
| 手风琴互斥 | JS 管展开状态 | `<details name="…">` |
| 背景禁止交互 | JS 设 tabindex/-1 | `inert` |
| 只对键盘显示焦点环 | JS 判断输入方式 | `:focus-visible` |
| 文本折行美观 | 手算断点 / 切开单词 | `text-wrap: balance` / `pretty` |
| 布局嵌套对齐 | 重复给子元素定尺寸 | `subgrid` |
| 简易图片轮播吸附 | 轮播库（非复杂交互） | `scroll-snap-type` + `scroll-snap-align` |
| CSS 作用域 | CSS-in-JS 只为隔离 | `@scope` |
| 预渲染下一跳 | JS 预取 + 缓存管理 | `<script type="speculationrules">` |
| LCP 图片优先级 | 全量 preload | `fetchpriority="high"` + `loading="lazy"` + 响应式 `srcset/sizes` |
| 长任务阻塞交互（INP） | 一个函数跑到底 / 手切 `setTimeout(0)` | `scheduler.yield()`；不支持时退回 `setTimeout(0)`，别假设它一定在 |
| 过渡（页面/列表变化） | 路由过渡库 | `document.startViewTransition()` / `@view-transition` |
| 小工具函数 | lodash 全量引入 | `structuredClone` / `Object.groupBy` / `Array.at` / `Intl.*` / `AbortSignal.timeout()` |

## 支持面护栏（先查再用，别直接砍库）

下面这些**支持面还在推进**，砍掉现有库之前必须查兼容数据（`retrieve` 里就有）：

`anchor positioning` · `field-sizing` · `@scope` · `scheduler.yield` · `scroll-driven animations` ·
`text-wrap: pretty` · `@view-transition`（跨文档）

规则：
- 目标浏览器覆盖不全 → **原生做增强、库做兜底**，不是二选一。
- 不许在没有兼容数据的情况下建议「删掉 Floating UI / 删掉模态库」。
- 结论里必须写明「查过哪条」「没查哪条」，没查的写「未覆盖」。

## 与其它设计技能的裁决顺序

1. `web-design-engineer` 声明设计基线（色/字/间距/动效/圆角/阴影）
2. 本技能核对**实现手段**：命中对照表的一律用原生，或按护栏做「原生 + 兜底」
3. `impeccable` / `landing-page-design` 做品味与落地页结构审查
4. `ai-friendly-web-design` 语义与可访问性

冲突时 **本技能只管「能不能不引库 / 怎么退」，不改设计决策**；设计基线仍以第 1 步为准。

## 边界

- 不审 API/后端/数据库。
- 表格是**当前**事实，不是永久事实：浏览器支持变化后，结论要跟着改；兼容数据以上游 CLI 为准。
- 说得出口的才写进结论：没查到的条目写「未覆盖」，不臆测支持情况。
