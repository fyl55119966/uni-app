# 08: 我的

**What to build:** 我的页按 398/385/338/371：会员信息、订单入口与数量、余额/优惠券/补贴资产、功能宫格、未实名提示、客服与设置入口；登录态展示，退出回登录。

**Blocked by:** 02 登录与注册、07 我的订单

**Status:** done

- [x] 未登录显示登录引导；已登录显示会员号/头像/昵称。
- [x] 订单入口带数量角标，资产区数值来自 api。
- [x] 功能宫格覆盖账户/资金/内容入口，未实现页给占位。
- [ ] 截图并排 ±2rpx。

## Comments

- 2026-11-20：未登录显示登录卡（点头像区进 `login?redirect=%2Fpages%2Fmine%2Findex`），已登录显示头像/用户3002/会员号/余额/粉丝/补贴/粉丝收益/双 4 宫格/6 项菜单。
- 订单角标由 `getOrders()` 计算 pay/pickup/ship/receive；seed 一条待支付订单后角标为 1。
- 菜单、回收、客服、设置、消息、补贴、粉丝均跳 `pages/placeholder`；退出登录确认后清 token 回登录页（票 02 口径）。
- Playwright 验证 pageerrors 为空。
- 像素项未打勾：398 截图含微信状态栏，H5 无状态栏，整体 y 偏 20–60px；留票 21 统一处理，不在本票硬调。
- 2026-11-22：按用户差异表逐条对齐「我的」页。头部保持两行（标题行 + 眼形/铃铛/联系客服行），小程序里联系客服不被微信胶囊遮挡；用户昵称后补金色对勾徽章；余额/粉丝之间去掉竖分割线；补贴卡渐变取原图实测 `linear-gradient(90deg,#FFF7E5,#FFEDC1)`、边框 `#F7E6C0`；「待领取」改为原图实测的金色胶囊 `#F5D9A2` + 棕字 `#8E641B`（差异表写「浅红底红字」，但原图 8 倍放大抽样是浅金底棕字，按原图改）；粉丝收益红包图 96→116rpx；订购/回收图标加粗（`build.mjs` 新增 per-icon `stroke`，这 8 个用 5.6）并放大到 68rpx；`ord-receive`/`rec-done` 改为带页夹的剪贴板 + 对勾，`rec-breach` 改为纯剪贴板，`rec-deliver` 改为带圆点的日历；页面背景加顶部径向暖金 `radial-gradient(120% 50% at 30% 0%, rgba(255,208,132,.42), transparent 78%)` 叠原渐变；悬浮客服按钮尺寸 102rpx、`right:20rpx`、`bottom:336rpx`（原图实测约 339rpx）、底色 `#4E4E49`、文字 `#F5F0E4`，耳机图标改由 `build.mjs` 生成（`mine-fab-headset`，垂直 324）；
  - 说明：差异表第 15 条说原图「立即出售」是耳机状图标，但原图 4 倍放大后确认是相机 + 闪光 + 短线的线性图标，当前 `mine-sell.png` 已是该形状，因此保留相机、未改成耳机。
  - 逐条复核（原图 → 现页已一致）：左上两图标为灰色线性；邀请有礼为金色二维码；行间无分隔线；订购「待收货」与回收「交货完成」为带勾剪贴板；「已违约」为剪贴板；优惠券/银行卡/发票为线性图标；退出登录浅金底灰橄榄字；TabBar 一致。
  - 验证：H5 375×812 无 pageerror；mp-weixin 模拟器 504×1082 复测头部/徽章/补贴卡/双 4 宫格/悬浮按钮均正常；`node tools/check.mjs` ok（routes 44 / files 154 / static refs 78）、`npm test` 32/32。
- 2026-11-22（顶部导航栏）：按要求把 `.top` 改为固定栏 `position:fixed; top:0; left/right:0; z-index:30`，`padding-top: var(--status-bar-height)` 让出状态栏，底色取原图实测 `#FFF6E1`（不透明，滚动手感与遮挡都正常），`.page` 补 `padding-top: calc(var(--status-bar-height) + 184rpx)` 避免内容被压；光晕从「贴顶」改为 `radial-gradient(640rpx 400rpx at 28% 260rpx…)` 落在导航栏下方，保持原图「导航栏平色、下方才起暖光」的层次。
  - 设置/通知：切图改由 `tools/icons/build.mjs` 生成（`mine-gear` 六边齿轮、`mine-bell` 铃铛，`#3E4450`、stroke 6、324px），尺寸 38→48rpx、两图标间距 44rpx、左侧内边距 46rpx；按原图 ink 实测（齿轮 32rpx、铃铛 29rpx、ink 起点 53rpx、ink 间距 59rpx）反算，渲染后 ink 实测 31rpx/30rpx、起点 55rpx。
  - 联系客服：改为原图实测样式——白底 `#FFFEFB`、描边 `#F1E5CB`、`height:74rpx`、左右内边距 20rpx、图标 26rpx、文字 22rpx `#746E64`（原图实测胶囊 159×74rpx、四字宽约 88rpx、文字 ink 高 19rpx）。
  - 验证：H5 `.top` 计算样式 `position:fixed`、背景 `rgb(255,246,225)`、滚动 341px 后 `getBoundingClientRect().top` 仍为 0；mp-weixin 用 `wx.pageScrollTo(420)` 后 `.top__kf` 的 `top` 保持 74.5、胶囊实测 80.3×37（=160.7×74rpx）；check ok、测试 32/32。
