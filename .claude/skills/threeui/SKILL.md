---
name: threeui
description: "ThreeUI（MengTo/threeui）—— React + Three.js 交互式 3D 组件目录的选用与集成配方。覆盖：安装方式（npm @designcodeio/threeui）、组件选型（粒子场/玻璃质感/Shader 背景/漂浮几何/交互元素）、Hero 背景集成完整步骤（复制 → 调参 → 响应式 → 性能收尾）、性能与无障碍要点（reduced-motion、DPR 上限、资源释放）。构建、修改或审查需要 3D 首屏/Hero 背景/交互式 3D 元素的网页时使用；纯后台/表单类 UI 不适用。"
---

# ThreeUI

ThreeUI 是 Meng To（DesignCode）开源的 **Three.js 交互式 3D 组件目录**（MIT），定位是「3D 版 shadcn/ui」：
官方站点实时渲染、可拖参数调色、源码直接可读可复制。它是**组件库 + 参考站**，不是开箱即用的运行时框架。

**技术栈**：React + Three.js + React-Three-Fiber + Vite。**npm 包**：`@designcodeio/threeui`。

## Scope

用在：需要 3D 首屏 / Hero 背景 / 交互式 3D 元素（粒子、玻璃质感、Shader、漂浮几何）的网页项目。
不用在：后台管理、表单、数据看板等功能性界面 —— 那是 UI 库的活，3D 只会拖累性能和可访问性。

**裁决顺序**：本 skill 与 `landing-page-design` 同用时，页面结构与文案以 landing-page-design 为准，
3D 层只负责「视觉表现层」；与 `web-design-engineer` 同用时，配色/动效基线由其声明，3D 组件在其上实现。
用户明确要求特定效果时，用户赢。

---

## 1. 安装

```bash
npm install @designcodeio/threeui
```

ThreeUI 的组件是**复制即用**的源码模式：从官方站点或包内源码挑组件 → 复制进项目 → 按需改参数。
不要整包 import 所有组件（会拖大包体），只复制用到的组件文件。

**前置依赖**（项目缺则先装）：`three`、`@react-three/fiber`、`@react-three/drei`。

## 2. 组件选型

按视觉目标选，先定「要什么感觉」，再挑组件：

| 目标 | 组件方向 | 说明 |
|------|---------|------|
| Hero 背景氛围 | 粒子场 / Shader 背景 | 全屏铺底，低干扰，性能最敏感 |
| 质感高级感 | 玻璃材质 / 折射 / 模糊 | 配合深色或渐变背景出效果 |
| 页面动感 | 漂浮几何 / 波浪 / 流体 | 中景层，随滚动或鼠标轻微互动 |
| 交互亮点 | 鼠标跟随 / 点击爆发 / 拖拽 | 前景层，只在关键 CTA 附近用 |

**选型三问**：
1. 这个 3D 元素承担什么任务？（氛围 / 质感 / 交互）—— 只保留有任务的，纯装饰的删掉。
2. 它是首屏还是内页？首屏要轻（少粒子、低面数），内页可以重一点。
3. 用户会频繁交互吗？交互元素要给可停留的视觉反馈，不能只动一次就死。

**反模式**：一个页面堆多个 3D 组件。三个以上的 3D 场景同时跑，性能和视觉都会崩。

## 3. Hero 背景集成配方

### 3.1 搭骨架

```tsx
// HeroBackground.tsx —— 最小集成骨架
import { Canvas } from '@react-three/fiber';
// 复制自 ThreeUI 的组件，如 <ParticleField />
import { ParticleField } from './threeui-components/particle-field';

export function HeroBackground() {
  return (
    <div className="absolute inset-0 -z-10">
      <Canvas
        dpr={[1, 2]}        // 限制像素比上限，4K/高 DPI 屏不爆性能
        gl={{ antialias: true, alpha: true }}
        camera={{ position: [0, 0, 5], fov: 60 }}
      >
        <ParticleField count={800} />
      </Canvas>
    </div>
  );
}
```

### 3.2 调参顺序

1. **先跑通**：最小参数让画面正常渲染，别一上来调视觉效果。
2. **定规模**：粒子数 / 几何体数量按「首屏 60fps」目标压，从少往多加，加到卡顿就减。
3. **定色彩**：3D 层颜色必须服从页面设计令牌（背景、主色、点缀色），不要组件自带默认色直接上。
4. **定动效**：动效曲线服从设计系统的 motion 基线（见 web-design-engineer 的 Motion 声明）；
   循环动画用 R3F 的 useFrame，避免每帧重渲染整个组件树。

### 3.3 响应式与降级

- **尺寸**：Canvas 容器用相对定位铺满，`resize` 交给 R3F（默认处理，别自己写 resize 监听）。
- **移动端**：减少粒子数 / 面数，或直接换成静态图 / CSS 渐变背景。移动端 3D 首屏是性能重灾区。
- **reduced-motion**：用户系统开启「减少动态效果」时，3D 循环动画要降为静止或极慢，不能无视：

```tsx
import { useReducedMotion } from 'framer-motion'; // 或读取 matchMedia('(prefers-reduced-motion: reduce)')
const reduce = useReducedMotion();
// 在 useFrame 里：if (reduce) return; // 停掉循环动画
```

### 3.4 性能收尾

- 页面不可见时暂停渲染（`Page Visibility API` → 暂停 Canvas，或卸载组件）。
- 组件卸载时确保释放几何体 / 材质 / 纹理（R3F 通常自动处理，自建纹理要手动 dispose）。
- Lighthouse / 性能预算检查：3D 首屏 LCP 不能被拖垮，必要时把 3D 层放在 LCP 元素之后加载。

## 4. 工作流清单

- [ ] 确认 3D 元素有明确任务（氛围 / 质感 / 交互），不是纯装饰
- [ ] `@designcodeio/threeui` + three + @react-three/fiber + @react-three/drei 已装
- [ ] 只复制用到的组件源码，未整包 import
- [ ] Canvas 已限制 dpr 上限，容器为相对定位铺满
- [ ] 颜色 / 动效服从设计令牌与 motion 基线
- [ ] 移动端有降级方案（减粒子或静态背景）
- [ ] 已处理 prefers-reduced-motion
- [ ] 页面隐藏时暂停渲染、资源可释放
- [ ] 性能检查：首屏 60fps、LCP 未被拖垮

## 5. 边界

- 本 skill 只管「怎么把 ThreeUI 组件用对」。3D 内容的具体美术方向（配色、构图、风格）由设计基线（web-design-engineer / landing-page-design / awesome-design-md）裁决。
- ThreeUI 是 MIT 协议，可商用；源码复制进项目后按项目规范维护，不要整库 vendor。
- 不要为了「看起来高级」堆 3D。3D 是表现层手段，不是目的。
