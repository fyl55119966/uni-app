# AGENTS.md

黄金现货商城前端（微信小程序 + H5，uni-app Vue2，CRMEB v5.6.2 基线）。

- 产品规格：`docs/SPEC.md`
- 需求口径：`docs/需求确认单.md`
- 页面与批次：`docs/页面清单与开发顺序.md`
- 交接说明：`docs/HANDOFF.md`

## 视觉复刻规则（最高优先级）

本项目核心目标：依据原始小程序截图逐页还原页面。截图目录为 `images/页面/`（即 reference 截图），OCR/取色结果在 `docs/screens/NNN.json`。

### 1. 技术约束

- 沿用现有 uni-app 技术栈；不得擅自把 Vue 2 改成 Vue 3（或反向），不得更换构建工具、状态管理方案、路由结构。
- 未经确认不得安装新的大型 UI 组件库；优先使用项目现有组件和依赖。
- 保持现有项目的运行能力，改完必须仍可编译运行。

### 2. 视觉还原

- 原始截图是最高优先级的视觉依据：不擅自美化、简化或重新设计页面。
- 精确还原位置、尺寸、颜色、字体、间距、圆角和阴影。
- 有原始素材就不用近似图片；不用文字、Emoji 随意替代原始图标。
- 不确定的设计细节必须标注出来确认，不能自行编造。

### 3. 代码质量

- 优先复用公共组件；页面结构清晰，避免重复代码；样式尽量使用统一设计变量（`uni.scss`）。
- 保持原有业务逻辑；不为视觉效果破坏已有功能；不无故删除或覆盖现有文件。

### 4. 开发纪律

- 动手前先读 `docs/SPEC.md`、`docs/需求确认单.md` 及相关页面与现有代码。
- 未经确认不得大规模重构；一次只处理明确指定的页面或组件。
- 改完跑 `npm run check`：编译（模板多根节点 / SCSS 语法 / 脚本语法）+ 路由·静态资源·UTF-8·样式类覆盖 + 单测。它抓不到的问题才靠截图。
- 截图用 `node tools/shot.mjs --route /pages/xxx/index [--seed logged|guest] [--click .sel] [--assert ".sel|color|rgb(…)"]`；命令会打印图片 sha，同一页面两次 sha 相同 = 改动没生效（HBuilderX 有缓存）。
- 尺寸只从 `images/页面/微信图片_*_398_772.png`（621px = 750rpx）量；缩放未知的截图只用来判断"像不像"。
- 改源码用编辑器工具或 python 以 UTF-8 写入；PowerShell 的 `Get-Content/Set-Content` 管道会把中文写成 GBK。
- 发现问题先分析原因再改；未实际做截图对比，不得声称已验证视觉相似度。

### 5. 验收

每个页面逐项验收：① 整体布局 ② 元素位置和尺寸 ③ 字体和颜色 ④ 图片及图标 ⑤ 滚动效果 ⑥ 弹窗及交互状态 ⑦ 不同设备适配。
目标 95% 以上视觉相似度，但不得虚报测试结果。

## 截图与素材

- 页面截图：`images/页面/微信图片_*_NNN_772.png`（NNN 为页号）；OCR/取色结果在 `docs/screens/NNN.json`，重跑用 `tools/screen/batch.ps1`。
- 设计素材：`images/图片/`。页面优先用这里的图，复制到 `static/images/gold/` 后引用。
- 本地预览：`E:\HBuilderX\cli.exe open`，再 `launch web --project E:\ai-workspaces\uni-app`；H5 默认 `http://localhost:8080`。

## Agent skills

### Issue tracker

本地 markdown，issue 与 spec 放在 `docs/issues/`，随代码提交。见 `docs/agents/issue-tracker.md`。

### Triage labels

使用五个规范角色，标签字符串与角色名一致。见 `docs/agents/triage-labels.md`。

### Domain docs

单上下文：根目录 `GLOSSARY.md` + `docs/adr/`。见 `docs/agents/domain.md`。
