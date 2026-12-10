# 开发与验证工具

> AGENTS.md 只保留纪律和指针；具体命令、参数、排错都写在这里。

## 1. 小程序构建：`npm run mp`

```bash
npm run mp -- --wait pages/recycle/list/index.js   # 编译并等指定产物
npm run mp -- --clean                              # 全量重编（需先退出开发者工具）
npm run mp -- --watch                              # 常驻：保存即重编，替代 IDE 的「运行到小程序模拟器」会话
npm run mp -- --status / --tail / --stop
```

- 默认只编译（`cli launch mp-weixin --compile true`），**不会**打开/重开开发者工具。
- **编译前后各清一次「编译缓存」**（`cli cache --clean compile`，只清编译缓存，**不动 storage/登录态**）：
  HBuilderX 是整树重写 dist，开发者工具按增量缓存拼 appservice 包会模块图错位，
  表现为 `TypeError: Cannot read properties of undefined (reading 'call') at __webpack_require__` +
  `[Page "pages/xxx/index" has not been registered yet]`，App 启动即崩、模拟器整屏空白——
  这就是「改个小样式就得清全部缓存、还得重新登录」的真凶。`--keep-cache` 可跳过这一步（会快几秒但可能白屏）。
- 编译完会等 6s（必要时再 4s）读开发者工具日志：
  - 正常 → 打印「模拟器运行正常」；
  - 失败 → 打印「请在开发者工具点一次编译（Ctrl+B），不要清缓存」；
  - 日志里出现上面的模块图错位签名 → 自动清编译缓存并重编一次，登录态保留。
- `--repair`：强制 `close` + `open` 项目（**会丢模拟器登录态**，只在确实卡死时用）。
- `--open`：项目没开时打开；项目已打开时再用会报「项目身份已改变」。
- `--no-devtools`：IDE 没装/没开时跳过检查。
- 产物目录：`unpackage/dist/dev/mp-weixin`。
- 仍然白屏时：**只清「编译缓存」不要清「全部缓存」**（开发者工具 设置 → 通用设置 → 清除缓存）；
  清全部缓存会连 `gold_token`/`gold_user` 一起清掉，才导致每次都要重新登录。
- **「保存时自动编译」不是设置项，而是「运行到小程序模拟器」这个运行会话的行为**（实测）：
  会话在跑时保存文件，HBuilderX 会把 dist 整树重写一遍（17:11:42 保存 → 17:11:42 dist 已变），
  开发者工具随即增量重打包 → 模块图错位 → 白屏。关掉 IDE 后保存 20s 内 dist 一动不动；
  IDE 只打开、不点「运行到微信开发者工具」时，保存同样不重编。
- 因此正确的工作状态是：**HBuilderX 开着（`cli launch` 要求 IDE 在跑，关掉会报「未检测到已打开的HBuilder」），
  但不要保留「运行到小程序模拟器」会话**；改完代码统一 `npm run mp -- --wait <产物>`，它的「编译前清缓存」保证不会白屏。
- 想「保存即自动刷新」就 `npm run mp -- --watch`：常驻监听源码（跳过 `unpackage`/`node_modules`/`.scratch` 等），
  保存后 350ms 去抖、走同一个 `buildOnce()`（编译前清编译缓存），实测改样式 → 10s 内 dist 更新 + 模拟器「运行正常」，
  不需要清缓存、不需要重新登录。它与 IDE 运行会话二选一，别同时开。

## 2. H5 截图/探针：`node tools/shot.mjs`

```bash
node tools/shot.mjs --route /pages/coins/index --seed logged --out .scratch/coins.png
node tools/shot.mjs --route /pages/recycle/detail/index?orderNo=xxx --click ".bar__btn.is-ghost" --wait-for ".sheet" --out .scratch/dialog.png
node tools/shot.mjs --route /pages/xxx --text ".a" --bbox ".b" --eval "1+1" --net
```

| 参数 | 说明 |
| --- | --- |
| `--route` | `#/` 后的路径，可带 query |
| `--seed` | `logged`（默认）/`guest`/`none` |
| `--click` | 可重复；一个值里用 `,` 串成多点序列 |
| `--wait-for` | 等到该选择器出现再截图（页面加载和每次点击后都会等，默认超时 8s） |
| `--wait-for-timeout` | 上面那一步的超时，默认 8000ms |
| `--wait-net-idle` | 所有操作后等网络空闲（最多 8s） |
| `--stub-file` | `"<url glob>=<json>"`；json 写 `@fixture名` 引用 `tests/fixtures/<名>.json` |
| `--text / --bbox / --eval / --net` | 读文本 / 位置尺寸颜色 / 任意 JS / 打印接口请求 |
| `--offline` | 所有 `/api/` 打回 500，用于离线看 UI |
| `--full` | 整页截图 |

- 输出会打印 `sha`；同一页面两次 sha 相同 = 改动没生效（HBuilderX 有缓存）。
- `--stub-file` 的 json 是接口 **data**，工具会包成 `{status,msg,data}`，不要再包一层。
- **不要**再往 `.scratch/` 写一次性 Playwright 脚本，用 `--eval/--bbox/--text` 代替。

## 3. 小程序截图/探针：`node tools/mp-shot.mjs`

H5 截图替代不了小程序：图标、原生层级、域名策略、`<image>` 行为只有模拟器里是真的。

```bash
node tools/mp-shot.mjs --route /pages/recycle/list/index --out .scratch/mp/list.png
node tools/mp-shot.mjs --route /pages/recycle/detail/index?orderNo=xxx --click ".bar__btn.is-ghost" --wait 2500 --out .scratch/mp/dialog.png --text ".goods__spec"
```

- 依赖 `miniprogram-automator`（已加 devDependency）。
- 先连 `ws://127.0.0.1:9420`；连不上会执行
  `cmd.exe /c "…/cli.bat" auto --project unpackage/dist/dev/mp-weixin --auto-port 9420`。
- 需要开发者工具**已登录**并打开本项目；自动化会占用一个工具窗口。
- 用的是**真实接口与真实登录态**，不经过 `--stub-file`；适合确认“真机上到底长什么样”。
- 支持 `--click/--text/--bbox/--wait/--full/--port/--project`。

## 4. 真实接口采样：`node tools/api-sample.mjs`

stub 手写容易与真实返回漂移（字段名、http/https、空值），验证前先采样：

```bash
node tools/api-sample.mjs --name recycle-list "/api/gold/recycle/list?tab=all"
node tools/api-sample.mjs --name shop-products --public "/api/products"
```

- 默认从微信开发者工具最近一次会话的本地存储里读 `gold_token`；也可 `--token`/`--public`。
- 只保存响应里的 `data` 到 `tests/fixtures/<name>.json`，可直接给 `shot.mjs` 用：
  `--stub-file "**/api/gold/recycle/list*=@recycle-list"`
- 接口报 110002 时先在小程序里重新登录再采样。

## 5. 本地 H5 预览：`npm run dev`

- 起一次并把日志写到 `.scratch/h5-dev.log`，等 `http://localhost:8080` 就绪后退出。
- 支持 `--status/--tail/--stop/--restart`。
- 不要每次截图前重启 HBuilderX。

## 6. 验证纪律（硬规则）

回复里说「已改」「已验证」之前，必须能给出：

1. 改动的文件路径；
2. 命令的**原始输出关键行**（`npm run check` 的 pass/fail、`npm run mp` 的产物时间与模拟器状态）；
3. 涉及视觉的，给出截图路径与 sha；
4. 只跑了 H5 的，必须写明「仅 H5 验证，未在模拟器确认」。

只写结论、没有证据的，视为未完成。
