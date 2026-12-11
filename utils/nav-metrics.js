// 状态栏高度：小程序里 CSS 变量 --status-bar-height 不可用，统一用运行时像素。
// 先取系统信息；取不到时用胶囊按钮位置反算（小程序端才有该 API），H5 保持 0。
export function getStatusBarHeight() {
	let height = 0
	try {
		const info = uni.getSystemInfoSync() || {}
		height = Number(info.statusBarHeight) || 0
	} catch (e) {
		height = 0
	}
	if (!height) {
		try {
			const rect = typeof uni.getMenuButtonBoundingClientRect === 'function' ? uni.getMenuButtonBoundingClientRect() : null
			if (rect && Number(rect.top) > 0) height = Math.max(0, Number(rect.top) - 4)
		} catch (e) {
			height = 0
		}
	}
	return height
}

// 顶栏 style：内容行固定 88rpx，状态栏高度用 padding-top 叠加（与 components/nav-bar 同口径）。
// 用字符串绑定，避免对象 style 在部分基础库上丢字段。
export function navBarStyle(statusBarHeight) {
	const status = Number(statusBarHeight) || 0
	return `height:88rpx;padding-top:${status}px;box-sizing:content-box;`
}
