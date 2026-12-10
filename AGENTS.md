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
- `pages/` 原有 181 个 CRMEB 遗留页已于 2026-12-11 清理（文件移到项目外回收站 `E:\ai-workspaces\_trash\uni-app\20261211-0118`，`manifest.tsv` 可按需还原）：当前 `pages/` 只保留 58 个注册页，不要把未注册的历史页面当成本项目要复刻的页面。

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
- **只做用户明确要求的改动**：不得擅自删除现有功能/入口/选项、调整交互与文案、改动未被要求的页面、组件或工具链。判断某处"看起来该改"时，先说明原因与方案并征得同意，再动手；用户没点头的一律不动。
- **用户改过 / 验证过的实现不得擅自动**：包括用户自己写或确认过的交互、样式、尺寸。确需替换时，先说明“这会覆盖你原来的实现”，得到明确同意再动手；改完必须在回复里列出**改动的文件清单与内容**，便于用户核对该文件是否属于他之前的成果。
- **已确认定稿、不要再动的点**：金币页 `pages/coins/index.vue` 顶部克重轮播（`swiper`，`:circular="true"`、`:autoplay="false"`，与规格 tab 双向联动）——用户已确认是最终效果，禁止改动。
- 未经确认不得大规模重构；一次只处理明确指定的页面或组件。
- 改完跑 `npm run check`（编译 + 路由·静态资源·UTF-8·样式类 + 单测）；只动模板/脚本的小改可先跑 `npm run check:fast`（仅编译校验），交付前仍跑全量。
- 小程序构建用 `npm run mp`：`--clean` 全量重编、`--wait pages/xxx/index.js` 等指定产物、`--status/--tail/--stop`。它自己等「编译成功」并打印产物时间；不要再直接 `cli.exe launch mp-weixin` 再 sleep/等到超时。`--clean` 报 EPERM 时先关微信开发者工具里的该项目。
- 截图与页面状态用 `node tools/shot.mjs --route /pages/xxx/index [--seed logged|guest] [--click .sel] [--assert ".sel|color|rgb(…)"] [--bbox .sel] [--text .sel] [--eval "<js>"] [--net]`；命令会打印图片 sha，同一页面两次 sha 相同 = 改动没生效（HBuilderX 有缓存）。要看页面数据/尺寸/接口就用 `--eval/--bbox/--text/--net`，不要再往 `.scratch/` 里新建一次性 Playwright 脚本。`--stub-file "<glob>=<json>"` 里的 json 就是接口 `data`，工具会自动包成 `{status,msg,data}`，不要自己再包一层。
- 尺寸只从 `images/页面/微信图片_*_772.png`（621px = 750rpx）量；缩放未知的截图只用来判断"像不像"。
- 读文件用 read/grep 工具：本机 PowerShell 5.1 会把 UTF-8 读成 GBK（`Get-Content` 乱码、`ConvertFrom-Json` 读 `pages.json` 直接报错）；必须用 PS 时加 `-Encoding utf8`。写源码用 edit/write 工具，它们本身就是 UTF-8。
- 发现问题先分析原因再改；截图只在用户明确要求时做（见全局规则），其余验证用 `--bbox/--text/--net` 的数值结果；未实际对比不得声称已验证视觉相似度。

### 5. 验收

每个页面逐项验收：① 整体布局 ② 元素位置和尺寸 ③ 字体和颜色 ④ 图片及图标 ⑤ 滚动效果 ⑥ 弹窗及交互状态 ⑦ 不同设备适配。
目标 95% 以上视觉相似度，但不得虚报测试结果。

## 截图与素材

- 页面截图：`images/页面/微信图片_*_NNN_772.png`（NNN 为页号）；OCR/取色结果在 `docs/screens/NNN.json`，重跑用 `tools/screen/batch.ps1`。
- 设计素材：`images/图片/`。页面优先用这里的图，复制到 `static/images/gold/` 后引用。
- 本地预览：`npm run dev`（`tools/dev.mjs`：起一次并把日志写到 `.scratch/h5-dev.log`，等 `http://localhost:8080` 就绪后退出；支持 `--status/--tail/--stop/--restart`）。不要在每次截图前重启 HBuilderX——它要 20s 以上，还会留下多个实例。

## Agent skills

### Issue tracker

本地 markdown，issue 与 spec 放在 `docs/issues/`，随代码提交。见 `docs/agents/issue-tracker.md`。

### Triage labels

使用五个规范角色，标签字符串与角色名一致。见 `docs/agents/triage-labels.md`。

### Domain docs

- 架构与接口说明看 `docs/HANDOFF.md`；术语表暂无 `GLOSSARY.md`。
- 新决策记到 `docs/adr/NNNN-<title>.md`（目录目前为空）。
