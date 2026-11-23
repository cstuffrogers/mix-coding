---
name: mobile-ui-review
description: >
  Mobile UI review and design baseline for AI agents — platform conventions,
  numeric thresholds (touch targets ≥44pt/48dp, body ≥16sp, contrast 4.5:1),
  safe area, notch, keyboard avoidance, gesture conflicts, loading states.
  Use when designing or reviewing mobile UI code in RN/Flutter/native projects.
user-invocable: false
---

# Mobile UI Review

## Design Baseline（写码前与审查时共用同一份判据）

### Platform Conventions
- iOS: back top-left, primary action top-right, bottom tab 3-5 items, SF font, swipe-back, haptics
- Android: back top-left, overflow top-right, bottom nav or drawer, FAB 56dp for primary, Roboto, ripple
- Cross-platform: `Platform.select` over scattered `Platform.OS`; platform-adaptive components; verify both
- Flutter: `NavigationBar`(M3) / `CupertinoTabBar`, `SafeArea` + `MediaQuery.viewInsets`, adaptive widgets

### Numeric Thresholds（唯一数值口径，审查一律引用此表）

| 项 | iOS | Android | 备注 |
|---|---|---|---|
| 触控目标 | ≥44×44pt | ≥48×48dp | 相邻间距 ≥8 |
| 正文 | ≥16pt | ≥16sp | 表格/脚注等非正文可到 14，不得更小 |
| 标签 | ≥11pt | ≥11sp | 不可再小 |
| 对比度 | 正文 4.5:1 / 大字 3:1 / 组件边界 3:1 | 同左 | WCAG AA；大字 = 18pt bold 或 24pt |
| Bottom tab | 3-5 项 | 3-5 项 | 主动作 FAB 56dp |

### Typography & Spacing
- 字号阶梯固定一套（12/14/16/18/20/24/32）；正文取 16 及以上，18 以上仅作标题/大字，12/14 仅用于表格与脚注
- 标签可小于正文，但不得低于 11pt/11sp（与表中「标签」行一致）
- 支持 dynamic type（iOS）/ fontScale（Android），不写死 px 阻止缩放
- 间距用一套刻度（4/8/12/16/24/32），不混用魔法数字

## 高频反例 ❌ / ✅

| ❌ | ✅ |
|---|---|
| 视觉 16pt 且无 hitSlop（触控区只有 16pt） | 视觉 16pt + `hitSlop={{top:14,bottom:14,left:14,right:14}}` → 触控 44 |
| 仅用颜色表示状态 | 颜色 + 图标/文字双通道 |
| SafeAreaView 内 `bottom: 0` 固定按钮 | 用 safe area inset 作 padding |
| `KeyboardAvoidingView` 未设 behavior | `behavior={ios ? 'padding' : 'height'}` |
| FlatList 无 `keyExtractor` / 匿名 renderItem | `keyExtractor` + `useCallback` renderItem |
| 列表项内联样式对象 | `StyleSheet` 或 `useMemo` |
| 错误态复用空态文案 | 独立 error UI + 重试动作 |
| iOS 直接用 Material 组件库默认样式 | 平台自适应分支 |

## Check Dimensions

### Safe Area / Notch
- Content not obscured by status bar, notch, or home indicator
- `SafeAreaView` (RN) / `SafeArea` (Flutter) wrapping top-level screen
- Bottom safe area respects home indicator (no fixed bottom: 0)
- Landscape notch handling verified (both left and right sides)

### Keyboard Avoidance
- `KeyboardAvoidingView` (RN) / `resizeToAvoidBottomInset` (Flutter) configured
- Focused input always visible above keyboard
- Keyboard dismiss on scroll or tap outside
- No layout jump on keyboard show/hide animation

### Touch Targets
- All interactive elements meet the Numeric Thresholds above (≥44×44pt iOS / ≥48×48dp Android)
- Buttons, icons, links, checkboxes individually verifiable
- Touch target with padding, not stretched content
- Minimum spacing between touchable elements ≥ 8pt

### Gestures
- No conflicting gesture recognizers on same view
- Swipe-back (iOS) not overridden without clear affordance
- Double-tap zoom on images with sufficient resolution
- Pull-to-refresh present on scrollable lists
- Long-press actions have visual feedback (haptic + color)

### Loading States
- Skeleton screens or loading indicators during network requests
- Timeout UI after 10s without response
- Error state distinct from empty state (different message + action)
- Pull-to-refresh shows progress indicator

### Orientation
- Portrait and landscape layouts both functional (no crash)
- Orientation change preserves scroll position
- Keyboard state preserved across rotation
- Modal/popup correctly positioned after rotation

### Color & Contrast
- Text/background contrast ≥ 4.5:1 (normal), ≥ 3:1 (large text ≥ 18pt bold / 24pt)
- Non-text UI elements have ≥ 3:1 contrast against adjacent colors
- Information not conveyed by color alone (icons/labels alongside color)

## Report Format

```
📐 移动端 UI 审查

🔴 阻断
  - [安全区域] 首页底部按钮被 Home Indicator 遮挡 (HomeScreen.tsx:45)

🟡 建议
  - [触控] 关闭按钮实际触控区域 32×32pt，不满足 44pt 最小标准
  - [对比度] 灰色提示文字 #999 在白色背景上对比度 2.8:1，不达标

✅ 通过
  - 键盘避让 ✓
  - 加载态 ✓
  - 横竖屏 ✓
```
