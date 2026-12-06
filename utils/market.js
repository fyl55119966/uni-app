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
