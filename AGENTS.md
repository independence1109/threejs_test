# AGENTS.md

## 项目概览
深空水晶花园 — 基于 Three.js 的 3D 互动网页应用。用户可在深空场景中与悬浮晶体和星尘粒子交互。

## 技术栈
- **运行时**: 原生 HTML/CSS/JS（无构建步骤）
- **3D 引擎**: Three.js r170（CDN + ES Module Import Map）
- **后处理**: UnrealBloomPass（辉光）、OutputPass
- **服务**: Python http.server 静态文件服务

## 项目结构
```
index.html          # 入口页面（含 Import Map）
js/main.js          # Three.js 主逻辑：场景、晶体、粒子、交互
styles/main.css     # UI 覆盖层样式
DESIGN.md           # 设计规范
AGENTS.md           # 本文件
```

## 构建与运行
- **开发**: `python -m http.server ${DEPLOY_RUN_PORT} --bind 0.0.0.0`
- **无需构建步骤**，纯静态文件直接服务

## 核心模块 (js/main.js)
| 模块 | 说明 |
|------|------|
| CONFIG | 场景参数配置（晶体数量、粒子数、辉光参数等） |
| 晶体系统 | 12 个几何体（二十面体/八面体/十二面体/四面体），实体 + 线框双层渲染 |
| 粒子系统 | 4000 星尘粒子，自定义 Shader，球形分布 + 漂移动画 |
| 交互 | 鼠标移动 → 相机偏移 + 公转加速；点击晶体 → 脉冲放大 |
| 后处理 | EffectComposer + UnrealBloomPass 辉光 |

## 设计规范
详见 DESIGN.md：配色冰蓝/紫罗兰/玫红，背景近乎纯黑，UI 极简不遮挡 3D 主视觉。

## 注意事项
- Three.js 通过 CDN 引入，修改版本号需同步更新 index.html 的 importmap
- 粒子 Shader 使用自定义 attribute（size, alpha），不可与 Three.js 内置名冲突
- 线框材质与实体材质同组，自转同步
