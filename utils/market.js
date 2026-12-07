import { SKIP_MARKET_CHECK } from '@/api/config.js'

/**
 * 交易时段判断（与后端一致：周一至周五 09:30~23:30）
 * 用于金币下单/退订这类"只在开市时可提交"的操作
 */
export function isMarketOpen(date) {
	const d = date || new Date()
	const day = d.getDay()
	if (day === 0 || day === 6) return false
	const minutes = d.getHours() * 60 + d.getMinutes()
	return minutes >= 9 * 60 + 30 && minutes < 23 * 60 + 30
}

export function marketClosedText() {
	return '休市期间暂停受理'
}

// 是否正式环境：小程序看 envVersion=release，H5 看 NODE_ENV=production
export function isProductionEnv() {
	// #ifdef MP-WEIXIN
	try {
		const info = uni.getAccountInfoSync()
		const version = info && info.miniProgram && info.miniProgram.envVersion
		return version === 'release'
	} catch (e) {
		return false
	}
	// #endif
	// #ifndef MP-WEIXIN
	return process.env.NODE_ENV === 'production'
	// #endif
}

// 测试环境可全局跳过；正式环境永远不跳过
export function isMarketCheckSkipped() {
	if (isProductionEnv()) return false
	return SKIP_MARKET_CHECK === true
}

// 统一的交易时段判定：正式环境强制校验，测试环境受开关控制
export function isMarketAllowed(date) {
	if (isMarketCheckSkipped()) return true
	return isMarketOpen(date)
}
