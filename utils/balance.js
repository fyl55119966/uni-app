import { getMine } from '@/api/mine.js'

/**
 * 全局余额读取（唯一入口）
 * 金币定金/尾款、回收保证金、提现等所有需要「可用余额」的地方都调这里，避免多处各写一套。
 */
export async function fetchBalance() {
	try {
		const mine = await getMine()
		const user = (mine && mine.user) || {}
		const value = user.balance !== undefined ? user.balance : (mine && mine.balance)
		return Number(value || 0)
	} catch (e) {
		return 0
	}
}
