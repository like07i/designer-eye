---
name: designer-eye
version: 1.0.0
display_name: 界面精修｜去AI味，让网页和App不像AI做的
display_name_en: Interface Refinement - Remove the AI Look from Web & App UI
description_zh: 判断行业主题后重定色系、字体、密度与材质，再按 50 分制体检配色、字号、间距、状态、动效，输出 P0/P1/P2 修复清单和可直接落地的 CSS/Tailwind/SwiftUI/Compose 改法，适用于网页、H5、小程序和 App 的界面优化。
description_en: Theme-first UI audit and refinement for web, H5, mini programs and mobile apps. Rebuilds color, typography, spacing and material per industry, scores five dimensions out of 50, and delivers prioritized P0/P1/P2 fixes with ready-to-apply CSS, Tailwind, SwiftUI and Compose code.
description: 去掉界面的"AI 味"，让 AI 做的网页、H5、小程序、App 看起来像设计师做的。先判断行业主题（工业/母婴/金融/SaaS 等）再定色系、字体、密度与材质，不套同一个模板；然后做 50 分制体检：配色、字号、间距、状态、动效逐项打分，给出 P0/P1/P2 修复清单和 CSS / Tailwind / SwiftUI / Compose 改法。当用户说"这页面一眼就是 AI 做的/很土/没质感/不像人设计的/帮我优化 UI/设计评审/这个设计行不行"时使用。
---

# 设计师的眼睛（Designer Eye）

面向 Web、H5、小程序、iOS/Android 的界面诊断与精修工具。不生成一堆"感觉不错"的建议，而是给出**可测量的问题 + 可执行的改法 + 改完的判定标准**。

## 三条铁律

1. **看渲染结果，不看代码想象。** 所有结论来自真实截图或真实 DOM 计算值；拿不到就不下结论，先要截图/链接。
2. **先量后改。** 能用数字说的问题不写形容词：对比度、字号阶梯、间距集合、触控区尺寸、层级深度、动效时长。
3. **一次只改一类。** 尺寸 → 排版 → 颜色 → 结构 → 动效，按顺序改，每改一类重新看一眼。混着改必然回到原样。

## 第 0 步：先读主题（Theme First）

精修不是把所有页面改成同一种"高级感"。先判断这个界面属于谁的世界，再决定用哪套语言。

读四项：

1. **行业与场景**：金融 / 工业 / 医疗 / 母婴 / 教育 / 内容 / 工具 / SaaS / 电商 / 政务……
2. **受众与信任方式**：专业审慎、快速下单、情绪共鸣、效率优先。
3. **品牌资产**：现有主色、Logo、字体、实拍素材——能留就留，换掉要有理由。
4. **使用环境**：桌面久坐、手机单手、强光户外、大屏演示。

从这四项推出四个决定，写进诊断书第一段，再动手：

- **色系**：主色、表面色、语义色（要具体到 hex，不是"用莫兰迪"）
- **字体**：黑体 / 宋体 / 圆体 / 等宽，字重跨度与显示字用法
- **密度**：每屏信息量、行高、留白节奏（专业工具密、品牌页疏）
- **材质**：平涂 / 纸张 / 玻璃 / 金属 / 像素，圆角与阴影的语义

硬规则：

- **同一套诊断方法，不产出同一套视觉。** 行业是输入，不是皮肤。
- 客户有品牌规范或明确风格要求时，规范优先于本手册的风格偏好。
- **换行业测试**：把方案换到另一个行业，如果色板、字体、密度几乎不用改，说明只是套模板，推倒重来。

行业映射表和三个完整示例见 `references/theme-mapping.md`。

## 工作流

### 第 1 步：拿事实

必须确认或自行获取：

- 端与载体：Web / H5 / 小程序 / iOS / Android / 多端
- 页面类型：卖点页（要转化）、工具页（要效率）、内容页（要好读）、作品页（要露作品）
- 技术栈：原生 CSS / Tailwind / Ant Design / Arco / TDesign / Vant / SwiftUI / Compose
- 现状证据：链接、截图、或可运行的本地服务（截图至少给首屏 + 一个内容密集页）
- 约束：品牌色、既有组件库、上线时间、必须保留的功能

缺哪项问哪项，一次问完，不要边做边问。

### 第 2 步：跑量化诊断

有浏览器环境时，把 `scripts/ui-audit.js` 全文粘贴到控制台执行（也支持 node + jsdom，但浏览器更准）。它会返回 JSON：对比度不合格的文字、小于 44px 的触控目标、字号阶梯断层、间距取值离散度、圆角/阴影/渐变滥用计数、孤立状态缺失。

拿不到环境时，按 `references/audit-rubric.md` 人工打分，五个维度各 10 分，总分 50。

### 第 3 步：出诊断书

固定格式输出，不许省：

```
总分：34/50（层级 7 / 排版 6 / 色彩 5 / 密度 8 / 状态 8）
一句话结论：{最该改的一件事，不超过 30 字}

P0（不改就影响可用性）
1. {问题} — 证据：{数字/截图位置} — 改法：{具体到值}
P1（影响质感）
2. ...
P2（锦上添花）
3. ...

不建议改的：{1–2 项，说明为什么不值得动}
```

P0 上限 3 条。超过 3 条说明该重做，而不是改。

### 第 4 步：改

按 `references/rewrite-recipes.md` 的范式改，一次一类：

1. 尺寸与间距（`layout-rhythm`）
2. 排版（`typography-system`）
3. 颜色与对比（`color-system`）
4. 结构与信息层级（`audit-rubric`）
5. 状态与流程（`states-and-flows`）
6. 动效（`motion`）

每条改动必须说明"改了什么值、依据哪条规则、预期改善哪个指标"。

### 第 5 步：反 AI 味扫描

对照两份清单逐条过：

- 网页：`references/anti-slop-web.md`（40 条）
- 移动端：`references/anti-slop-mobile.md`（20 条）

命中就必须替换，不是弱化。替换方案写在清单每条的右列。

### 第 6 步：复验

重跑诊断脚本，回答三个问题：

- 总分涨了多少？哪个维度还不动？
- P0 是否清零？
- 在真实尺寸下（375 宽手机 / 1440 宽桌面 / 平板）有没有新的溢出、挤压、遮挡？

## 命令

用户点名时按对应流程走，没点名就按工作流默认顺序。

| 命令 | 作用 | 参考 |
|---|---|---|
| `诊断` / diagnose | 量化评分 + 问题清单 | audit-rubric.md |
| `重排` / relayout | 间距、栅格、密度、页面结构 | layout-rhythm.md |
| `排版` / typeset | 字号阶梯、行高、字重、中文断行 | typography-system.md |
| `配色` / recolor | 色阶、语义色、暗色模式、对比度 | color-system.md |
| `状态` / states | 空/加载/错误/禁用/成功/手势 | states-and-flows.md |
| `动效` / motion | 时长、曲线、降级策略 | motion.md |
| `文案` / copy | 按钮、标题、错误、空状态文案 | states-and-flows.md |
| `加强` / bolder | 平淡无重点的页面加记忆点 | anti-slop-web.md |
| `收敛` / quieter | 花哨过载的页面减噪 | anti-slop-web.md |
| `上线` / ship | 交付前验收清单 | audit-rubric.md |

## 裁决规则

- **需求方指定了风格，就按指定风格做**，即使它碰到本手册的"不推荐"。手册负责质量下限，不负责替你选方向。
- **需求方没指定时，先按第 0 步的主题适配选型**；禁止默认套用某一套模板（例如一律改成米白衬线或一律改成暗黑霓虹）。
- **在原设计上改（refine）**：保留品牌、文案、结构、保留功能范围；只动被点名的部分。
- **重做（redesign）**：保留功能与业务事实，把旧视觉当反面参考，整套换掉；不要一半新一半旧。
- **禁止事项**（任何需求都不能豁免）：文字溢出容器、正文对比度低于 4.5:1、触控区小于 44×44px、动效无法关闭、伪造数据当真实业绩展示。

## 参考文件

- `references/audit-rubric.md`：5 维评分标准、阈值、诊断书模板
- `references/anti-slop-web.md`：网页 40 条"AI 味"特征与替换方案
- `references/anti-slop-mobile.md`：移动端 20 条（iOS/Android/小程序）
- `references/typography-system.md`：字号阶梯、行高、字重、中文排版细则
- `references/color-system.md`：对比度公式、色阶生成、语义色、暗色模式
- `references/layout-rhythm.md`：间距标尺、栅格、密度、常见页面骨架
- `references/states-and-flows.md`：全状态清单、移动端手势、文案模板
- `references/motion.md`：时长与曲线表、降级、性能红线
- `references/theme-mapping.md`：行业主题映射表、三套完整色板/字体/密度示例、换行业测试
- `references/rewrite-recipes.md`：before/after 代码（CSS、Tailwind、SwiftUI、Compose）
- `scripts/ui-audit.js`：浏览器控制台量化审计脚本
